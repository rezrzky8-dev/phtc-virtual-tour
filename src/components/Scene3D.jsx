import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { TOUR_CONFIG } from '../config/tourConfig';
import { applyModelTransform, loadGlb } from '../utils/gltfLoader';

export default function Scene3D({
  mode, // 'exterior' | 'exploded' | 'floor'
  activeFloorId,
  rooms,
  selectedRoomId,
  isEditMode,
  isPlacingHotspot,
  onSelectFloor,
  onSelectRoom,
  onPlaceHotspot,
  onMoveRoomPosition,
  onLoadingChange,
}) {
  const containerRef = useRef(null);
  const [projectedPins, setProjectedPins] = useState([]);
  const [floorPins, setFloorPins] = useState([]);

  const stateRef = useRef({ mode, activeFloorId, rooms, isEditMode, isPlacingHotspot });
  stateRef.current = { mode, activeFloorId, rooms, isEditMode, isPlacingHotspot };

  const callbacksRef = useRef({
    onSelectFloor,
    onSelectRoom,
    onPlaceHotspot,
    onMoveRoomPosition,
    onLoadingChange,
  });
  callbacksRef.current = {
    onSelectFloor,
    onSelectRoom,
    onPlaceHotspot,
    onMoveRoomPosition,
    onLoadingChange,
  };

  const dragPinRef = useRef(null);

  const threeRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1120');
    scene.fog = new THREE.FogExp2('#0b1120', 0.0045);

    const getAspectAdjustedPos = (pos, target, aspect) => {
      if (aspect >= 1) return pos;
      const scale = Math.min(1.8, 1 / Math.max(aspect, 0.55));
      return [
        target[0] + (pos[0] - target[0]) * scale,
        target[1] + (pos[1] - target[1]) * scale,
        target[2] + (pos[2] - target[2]) * scale,
      ];
    };

    const initAspect = container.clientWidth / Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(48, initAspect, 0.1, 500);
    camera.position.set(
      ...getAspectAdjustedPos(
        TOUR_CONFIG.camera.exteriorPosition,
        TOUR_CONFIG.camera.exteriorTarget,
        initAspect
      )
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 6;
    controls.maxDistance = 340;
    controls.target.set(...TOUR_CONFIG.camera.exteriorTarget);
    controls.update();

    // Lighting
    const hemi = new THREE.HemisphereLight('#e0f2fe', '#1e293b', 0.9);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight('#ffffff', 1.35);
    dirLight.position.set(55, 75, 45);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 200;
    const d = 65;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight('#bae6fd', 0.45);
    fillLight.position.set(-24, 18, -20);
    scene.add(fillLight);

    // Subtle ground grid
    const grid = new THREE.GridHelper(90, 45, '#1e293b', '#172033');
    grid.position.y = -0.52;
    scene.add(grid);

    const exteriorGroup = new THREE.Group();
    scene.add(exteriorGroup);

    const floorsGroup = new THREE.Group();
    const [sx, sy, sz] = TOUR_CONFIG.floorsSharedOffset || [0, 0, 0];
    floorsGroup.position.set(sx, sy, sz);
    scene.add(floorsGroup);

    const floorMap = new Map();

    // Load exterior + floor GLBs
    let disposed = false;
    async function initModels() {
      callbacksRef.current.onLoadingChange?.(true, 'Memuat model 3D bangunan...');
      try {
        const extModel = await loadGlb(TOUR_CONFIG.exteriorModel.url);
        if (disposed) return;
        applyModelTransform(extModel, TOUR_CONFIG.exteriorModel);
        extModel.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        exteriorGroup.add(extModel);
      } catch (err) {
        console.warn('Gagal memuat model eksterior:', err);
      }

      for (const floorCfg of TOUR_CONFIG.floors) {
        const fGroup = new THREE.Group();
        // Elevasi (0, 4.2, 8.4, 13.6) sudah tertanam di dalam GLB, jadi posisi Y tetap 0
        fGroup.position.y = 0;
        fGroup.userData = { floorId: floorCfg.id, baseElevation: floorCfg.elevation };

        if (floorCfg.hasModel) {
          try {
            const flrModel = await loadGlb(floorCfg.glbUrl);
            if (disposed) return;
            flrModel.traverse((child) => {
              if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
              }
            });
            fGroup.add(flrModel);
          } catch (err) {
            console.warn(`Gagal memuat ${floorCfg.glbUrl}:`, err);
          }
        }

        floorsGroup.add(fGroup);
        floorMap.set(floorCfg.id, fGroup);
      }

      callbacksRef.current.onLoadingChange?.(false);
    }

    initModels();

    // Raycaster for ?edit mode click-to-place hotspot
    const raycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };

    const raycastFloorPoint = (clientX, clientY, floorId) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const targetGroup = floorMap.get(floorId);
      const floorCfg = TOUR_CONFIG.floors.find((f) => f.id === floorId);
      const floorElev = floorCfg ? floorCfg.elevation : 0;
      const [ox, , oz] = TOUR_CONFIG.floorsSharedOffset || [0, 0, 0];

      if (targetGroup) {
        const hits = raycaster.intersectObjects(targetGroup.children, true);
        if (hits.length > 0) {
          const pt = hits[0].point;
          return [
            Number((pt.x - ox).toFixed(2)),
            Number((floorElev + TOUR_CONFIG.panorama.hotspotHeight).toFixed(2)),
            Number((pt.z - oz).toFixed(2)),
          ];
        }
      }

      // Fallback: intersect horizontal plane at floor elevation
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -floorElev);
      const hitPt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(plane, hitPt)) {
        return [
          Number((hitPt.x - ox).toFixed(2)),
          Number((floorElev + TOUR_CONFIG.panorama.hotspotHeight).toFixed(2)),
          Number((hitPt.z - oz).toFixed(2)),
        ];
      }
      return null;
    };

    const onPointerUp = (e) => {
      const { mode: curMode, activeFloorId: curFloor, isEditMode: editing, isPlacingHotspot: placing } =
        stateRef.current;
      if (!editing || !placing || curMode !== 'floor') return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Ignore orbit drag

      const pos = raycastFloorPoint(e.clientX, e.clientY, curFloor);
      if (pos) {
        callbacksRef.current.onPlaceHotspot?.(pos);
      }
    };

    // Pin drag handlers (mouse & touch) in ?edit mode
    const onWindowPointerMove = (e) => {
      const drag = dragPinRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (!drag.active && dist > 6) {
        drag.active = true;
        controls.enabled = false;
      }
      if (drag.active) {
        const pos = raycastFloorPoint(e.clientX, e.clientY, stateRef.current.activeFloorId);
        if (pos) {
          callbacksRef.current.onMoveRoomPosition?.(drag.roomId, pos);
        }
      }
    };

    const onWindowPointerUp = (e) => {
      const drag = dragPinRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      dragPinRef.current = null;
      controls.enabled = true;
      if (!drag.active) {
        callbacksRef.current.onSelectRoom?.(drag.roomId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);

    // Resize handler
    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Animation loop + 3D -> 2D pin projection
    let rafId = 0;
    const tempVec = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);

      const w = container.clientWidth;
      const h = container.clientHeight;
      const { mode: curMode, activeFloorId: curFloor, rooms: curRooms } = stateRef.current;
      const [ox, oy, oz] = TOUR_CONFIG.floorsSharedOffset || [0, 0, 0];

      if (curMode === 'floor') {
        const activeGroup = floorMap.get(curFloor);
        const extraY = activeGroup ? activeGroup.position.y : 0;
        const nextPins = curRooms
          .filter((r) => r.floorId === curFloor)
          .map((room) => {
            tempVec.set(
              room.position[0] + ox,
              room.position[1] + oy + extraY,
              room.position[2] + oz
            );
            tempVec.project(camera);
            const visible = tempVec.z < 1;
            return {
              id: room.id,
              name: room.name,
              published: Boolean(room.published),
              x: (tempVec.x * 0.5 + 0.5) * w,
              y: (-tempVec.y * 0.5 + 0.5) * h,
              visible,
            };
          });
        setProjectedPins(nextPins);
        setFloorPins([]);
      } else if (curMode === 'exploded') {
        const nextFloorPins = TOUR_CONFIG.floors.map((f) => {
          const grp = floorMap.get(f.id);
          const extraY = grp ? grp.position.y : 0;
          tempVec.set(48, f.elevation + extraY + 1.2, 0);
          tempVec.project(camera);
          return {
            id: f.id,
            label: f.label,
            hasModel: f.hasModel,
            x: (tempVec.x * 0.5 + 0.5) * w,
            y: (-tempVec.y * 0.5 + 0.5) * h,
            visible: tempVec.z < 1,
          };
        });
        setFloorPins(nextFloorPins);
        setProjectedPins([]);
      } else {
        setProjectedPins([]);
        setFloorPins([]);
      }
    };
    animate();

    threeRef.current = {
      scene,
      camera,
      controls,
      exteriorGroup,
      floorsGroup,
      floorMap,
      getAspectAdjustedPos,
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Handle mode / activeFloorId transitions with GSAP
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const { camera, controls, exteriorGroup, floorsGroup, floorMap, getAspectAdjustedPos } = ctx;

    const animCamera = (pos, target) => {
      const adjusted = getAspectAdjustedPos(pos, target, camera.aspect || 1);
      gsap.to(camera.position, {
        x: adjusted[0],
        y: adjusted[1],
        z: adjusted[2],
        duration: 0.9,
        ease: 'power3.inOut',
      });
      gsap.to(controls.target, {
        x: target[0],
        y: target[1],
        z: target[2],
        duration: 0.9,
        ease: 'power3.inOut',
        onUpdate: () => controls.update(),
      });
    };

    if (mode === 'exterior') {
      exteriorGroup.visible = true;
      floorsGroup.visible = false;
      animCamera(TOUR_CONFIG.camera.exteriorPosition, TOUR_CONFIG.camera.exteriorTarget);
    } else if (mode === 'exploded') {
      exteriorGroup.visible = false;
      floorsGroup.visible = true;
      TOUR_CONFIG.floors.forEach((f, idx) => {
        const grp = floorMap.get(f.id);
        if (!grp) return;
        grp.visible = true;
        gsap.to(grp.position, {
          y: idx * TOUR_CONFIG.explode.verticalGap,
          duration: 0.85,
          ease: 'power3.out',
        });
      });
      animCamera(TOUR_CONFIG.camera.explodedPosition, TOUR_CONFIG.camera.explodedTarget);
    } else if (mode === 'floor') {
      exteriorGroup.visible = false;
      floorsGroup.visible = true;
      const selectedCfg = TOUR_CONFIG.floors.find((f) => f.id === activeFloorId);
      const focusY = selectedCfg ? selectedCfg.elevation : 0;

      TOUR_CONFIG.floors.forEach((f) => {
        const grp = floorMap.get(f.id);
        if (!grp) return;
        grp.visible = f.id === activeFloorId;
        gsap.to(grp.position, {
          y: 0,
          duration: 0.7,
          ease: 'power2.out',
        });
      });

      const [ox, oy, oz] = TOUR_CONFIG.camera.floorInspectOffset;
      animCamera([ox, focusY + oy, oz], [0, focusY, 0]);
    }
  }, [mode, activeFloorId]);

  return (
    <>
      <div
        ref={containerRef}
        className="canvas-layer"
        style={{ cursor: isEditMode && isPlacingHotspot && mode === 'floor' ? 'crosshair' : 'grab' }}
      />

      {/* Projected 3D pins */}
      <div className="hotspot-layer">
        {mode === 'floor' &&
          projectedPins.map(
            (pin, idx) =>
              pin.visible && (
                <button
                  key={pin.id}
                  type="button"
                  className={`hotspot-pin ${selectedRoomId === pin.id ? 'selected' : ''} ${!pin.published ? 'unpublished' : ''}`}
                  style={{
                    left: `${pin.x}px`,
                    top: `${pin.y}px`,
                    cursor: isEditMode && !isPlacingHotspot ? 'grab' : 'pointer',
                    touchAction: isEditMode ? 'none' : 'auto',
                  }}
                  onPointerDown={(e) => {
                    if (isEditMode && !isPlacingHotspot) {
                      e.stopPropagation();
                      dragPinRef.current = {
                        roomId: pin.id,
                        pointerId: e.pointerId,
                        startX: e.clientX,
                        startY: e.clientY,
                        active: false,
                      };
                    }
                  }}
                  onClick={() => {
                    if (!isEditMode || isPlacingHotspot) {
                      onSelectRoom(pin.id);
                    }
                  }}
                >
                  <span className="hotspot-dot">{idx + 1}</span>
                  <span>{pin.name}</span>
                </button>
              )
          )}

        {mode === 'exploded' &&
          floorPins.map(
            (fp) =>
              fp.visible && (
                <button
                  key={fp.id}
                  type="button"
                  className={`floor-pin ${fp.hasModel ? 'ready' : ''}`}
                  style={{ left: `${fp.x}px`, top: `${fp.y}px` }}
                  onClick={() => fp.hasModel && onSelectFloor(fp.id)}
                  title={fp.hasModel ? `Buka ${fp.label}` : 'Akan hadir di Tahap 2'}
                >
                  <span>{fp.label}</span>
                  {!fp.hasModel && <span className="badge-soon">Tahap 2</span>}
                </button>
              )
          )}
      </div>
    </>
  );
}
