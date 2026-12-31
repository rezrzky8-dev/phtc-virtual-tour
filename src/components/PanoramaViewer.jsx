import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { Navigation } from 'lucide-react';
import { TOUR_CONFIG } from '../config/tourConfig';
import { assetUrl } from '../utils/gltfLoader';

export default function PanoramaViewer({
  room,
  allRooms,
  gyroEnabled,
  onNavigateRoom,
  onViewChange,
  onLoadingChange,
}) {
  const containerRef = useRef(null);
  const [navPins, setNavPins] = useState([]);

  const viewRef = useRef({
    yaw: room?.initialView?.yaw || 0,
    pitch: room?.initialView?.pitch || 0,
    fov: TOUR_CONFIG.panorama.defaultFov,
  });

  const gyroRef = useRef({
    enabled: gyroEnabled,
    baseAlpha: null,
    deltaYaw: 0,
    deltaPitch: 0,
  });
  gyroRef.current.enabled = gyroEnabled;

  const callbacksRef = useRef({ onNavigateRoom, onViewChange, onLoadingChange });
  callbacksRef.current = { onNavigateRoom, onViewChange, onLoadingChange };

  const roomRef = useRef({ room, allRooms });
  roomRef.current = { room, allRooms };

  const engineRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1120');
    const camera = new THREE.PerspectiveCamera(
      TOUR_CONFIG.panorama.defaultFov,
      container.clientWidth / container.clientHeight,
      0.1,
      1100
    );
    camera.position.set(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const geo = new THREE.SphereGeometry(500, 64, 40);
    geo.scale(-1, 1, 1);

    const matA = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const matB = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const sphereA = new THREE.Mesh(geo, matA);
    const sphereB = new THREE.Mesh(geo, matB);
    sphereA.renderOrder = 1;
    sphereB.renderOrder = 2;
    scene.add(sphereA, sphereB);

    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('');
    engineRef.current = {
      scene,
      camera,
      renderer,
      sphereA,
      sphereB,
      matA,
      matB,
      activeSlot: 'A',
      textureLoader,
    };

    // Pointer / Touch drag & pinch-zoom controls
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let pinchDist = 0;
    const activePointers = new Map();

    const getPinchDist = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onPointerDown = (e) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      } else if (activePointers.size === 2) {
        isDragging = false;
        pinchDist = getPinchDist();
      }
    };

    const onPointerMove = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2) {
        const newDist = getPinchDist();
        if (pinchDist > 0) {
          const delta = pinchDist - newDist;
          viewRef.current.fov = THREE.MathUtils.clamp(
            viewRef.current.fov + delta * 0.12,
            TOUR_CONFIG.panorama.minFov,
            TOUR_CONFIG.panorama.maxFov
          );
          camera.fov = viewRef.current.fov;
          camera.updateProjectionMatrix();
        }
        pinchDist = newDist;
        return;
      }

      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      const sensitivity = 0.16 * (viewRef.current.fov / 75);
      viewRef.current.yaw -= dx * sensitivity;
      viewRef.current.pitch = THREE.MathUtils.clamp(viewRef.current.pitch + dy * sensitivity, -80, 80);

      callbacksRef.current.onViewChange?.({
        yaw: Math.round(viewRef.current.yaw),
        pitch: Math.round(viewRef.current.pitch),
      });
    };

    const onPointerUp = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinchDist = 0;
      if (activePointers.size === 0) isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      viewRef.current.fov = THREE.MathUtils.clamp(
        viewRef.current.fov + e.deltaY * 0.04,
        TOUR_CONFIG.panorama.minFov,
        TOUR_CONFIG.panorama.maxFov
      );
      camera.fov = viewRef.current.fov;
      camera.updateProjectionMatrix();
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Animation loop
    let rafId = 0;
    const lookTarget = new THREE.Vector3();
    const projVec = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);

      const effYaw = viewRef.current.yaw + (gyroRef.current.enabled ? gyroRef.current.deltaYaw : 0);
      const effPitch = THREE.MathUtils.clamp(
        viewRef.current.pitch + (gyroRef.current.enabled ? gyroRef.current.deltaPitch : 0),
        -85,
        85
      );

      const phi = THREE.MathUtils.degToRad(90 - effPitch);
      const theta = THREE.MathUtils.degToRad(effYaw);

      lookTarget.set(
        500 * Math.sin(phi) * Math.sin(theta),
        500 * Math.cos(phi),
        -500 * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(lookTarget);
      renderer.render(scene, camera);

      // Project linked room hotspots onto screen
      const { room: curRoom, allRooms: roomsList } = roomRef.current;
      if (curRoom && curRoom.links?.length) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const pins = curRoom.links
          .map((targetId) => roomsList.find((r) => r.id === targetId))
          .filter(Boolean)
          .map((target) => {
            const dx = target.position[0] - curRoom.position[0];
            const dz = target.position[2] - curRoom.position[2];
            const angle = Math.atan2(dx, -dz);
            const dist = 120;
            projVec.set(Math.sin(angle) * dist, -12, -Math.cos(angle) * dist);
            projVec.project(camera);
            return {
              id: target.id,
              name: target.name,
              x: (projVec.x * 0.5 + 0.5) * w,
              y: (-projVec.y * 0.5 + 0.5) * h,
              visible: projVec.z < 1,
            };
          });
        setNavPins(pins);
      } else {
        setNavPins([]);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      geo.dispose();
      matA.dispose();
      matB.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, []);

  // DeviceOrientation listener for Gyroscope mode
  useEffect(() => {
    if (!gyroEnabled) {
      gyroRef.current.baseAlpha = null;
      gyroRef.current.deltaYaw = 0;
      gyroRef.current.deltaPitch = 0;
      return;
    }

    const onOrientation = (e) => {
      if (e.alpha == null || e.beta == null) return;
      if (gyroRef.current.baseAlpha === null) {
        gyroRef.current.baseAlpha = e.alpha;
      }
      let dAlpha = e.alpha - gyroRef.current.baseAlpha;
      if (dAlpha > 180) dAlpha -= 360;
      if (dAlpha < -180) dAlpha += 360;
      gyroRef.current.deltaYaw = -dAlpha;
      gyroRef.current.deltaPitch = THREE.MathUtils.clamp((e.beta - 75) * 0.65, -45, 45);
    };

    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [gyroEnabled]);

  // Load panorama texture on room change with GSAP zoom + crossfade
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !room) return;

    let cancelled = false;
    const isMobile = window.innerWidth <= TOUR_CONFIG.panorama.mobileBreakpointPx;
    const primaryUrl = assetUrl(
      (isMobile ? TOUR_CONFIG.panorama.mobileBasePath : TOUR_CONFIG.panorama.desktopBasePath) +
        room.pano
    );
    const fallbackUrl = assetUrl(TOUR_CONFIG.panorama.desktopBasePath + room.pano);

    callbacksRef.current.onLoadingChange?.(true, `Memuat panorama ${room.name}...`);

    const applyTexture = (tex) => {
      if (cancelled) return;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;

      // Reset view to room's initialView
      viewRef.current.yaw = room.initialView?.yaw || 0;
      viewRef.current.pitch = room.initialView?.pitch || 0;
      callbacksRef.current.onViewChange?.({
        yaw: Math.round(viewRef.current.yaw),
        pitch: Math.round(viewRef.current.pitch),
      });

      const incomingMat = eng.activeSlot === 'A' ? eng.matB : eng.matA;
      const outgoingMat = eng.activeSlot === 'A' ? eng.matA : eng.matB;
      const incomingMesh = eng.activeSlot === 'A' ? eng.sphereB : eng.sphereA;
      const outgoingMesh = eng.activeSlot === 'A' ? eng.sphereA : eng.sphereB;

      if (incomingMat.map) incomingMat.map.dispose();
      incomingMat.map = tex;
      incomingMat.needsUpdate = true;
      incomingMat.opacity = 0;
      incomingMesh.renderOrder = 2;
      outgoingMesh.renderOrder = 1;

      eng.activeSlot = eng.activeSlot === 'A' ? 'B' : 'A';

      // Smooth GSAP zoom-in + crossfade
      eng.camera.fov = TOUR_CONFIG.panorama.defaultFov + 10;
      eng.camera.updateProjectionMatrix();
      gsap.to(eng.camera, {
        fov: TOUR_CONFIG.panorama.defaultFov,
        duration: 0.85,
        ease: 'power2.out',
        onUpdate: () => eng.camera.updateProjectionMatrix(),
      });
      gsap.to(incomingMat, { opacity: 1, duration: 0.65, ease: 'power2.out' });
      gsap.to(outgoingMat, { opacity: 0, duration: 0.65, ease: 'power2.out' });

      callbacksRef.current.onLoadingChange?.(false);
    };

    const loadTextureViaFetch = async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      return new Promise((resolve, reject) => {
        eng.textureLoader.load(
          objUrl,
          (tex) => {
            URL.revokeObjectURL(objUrl);
            resolve(tex);
          },
          undefined,
          (err) => {
            URL.revokeObjectURL(objUrl);
            reject(err);
          }
        );
      });
    };

    (async () => {
      try {
        const tex = await loadTextureViaFetch(primaryUrl);
        applyTexture(tex);
      } catch {
        if (primaryUrl !== fallbackUrl) {
          try {
            const tex = await loadTextureViaFetch(fallbackUrl);
            applyTexture(tex);
            return;
          } catch {
            // ignore
          }
        }
        callbacksRef.current.onLoadingChange?.(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [room]);

  return (
    <>
      <div ref={containerRef} className="canvas-layer" style={{ cursor: 'grab' }} />
      <div className="hotspot-layer">
        {navPins.map(
          (pin) =>
            pin.visible && (
              <button
                key={pin.id}
                type="button"
                className="hotspot-pin"
                style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                onClick={() => onNavigateRoom(pin.id)}
              >
                <span className="hotspot-dot">
                  <Navigation size={14} />
                </span>
                <span>{pin.name}</span>
              </button>
            )
        )}
      </div>
    </>
  );
}
