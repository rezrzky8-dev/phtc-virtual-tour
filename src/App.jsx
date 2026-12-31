import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Building2,
  Layers,
  ArrowLeft,
  Smartphone,
  Eye,
  Pencil,
} from 'lucide-react';
import { TOUR_CONFIG } from './config/tourConfig';
import { assetUrl } from './utils/gltfLoader';
import { loadDraftRooms, saveDraftRooms } from './utils/panoStorage';
import { exportTourPackageZip, importTourPackageZip } from './utils/packageZip';
import Scene3D from './components/Scene3D';
import PanoramaViewer from './components/PanoramaViewer';
import HotspotEditor from './components/HotspotEditor';

export default function App() {
  const isEditMode = new URLSearchParams(window.location.search).has('edit');

  // Flow: 'exterior' -> 'exploded' -> 'floor' -> 'panorama'
  const [mode, setMode] = useState('exterior');
  const [activeFloorId, setActiveFloorId] = useState('L1');
  const [rooms, setRooms] = useState([]);
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [selectedEditRoomId, setSelectedEditRoomId] = useState(null);
  const [isPlacingHotspot, setIsPlacingHotspot] = useState(false);
  const [previewAsVisitor, setPreviewAsVisitor] = useState(false);
  const [currentPanoView, setCurrentPanoView] = useState({ yaw: 0, pitch: 0 });
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [loading, setLoading] = useState({ active: false, message: '' });

  const veilRef = useRef(null);

  const DRAFT_KEY = 'phtc_tour_rooms_draft_v1';

  useEffect(() => {
    let cancelled = false;
    async function initRooms() {
      if (isEditMode) {
        const idbRooms = await loadDraftRooms();
        if (!cancelled && Array.isArray(idbRooms) && idbRooms.length > 0) {
          setRooms(idbRooms);
          setSelectedEditRoomId(idbRooms[0].id);
          return;
        }
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (!cancelled && Array.isArray(parsed) && parsed.length > 0) {
              setRooms(parsed);
              setSelectedEditRoomId(parsed[0].id);
              return;
            }
          } catch {
            // fallback to fetch
          }
        }
      }

      try {
        const res = await fetch(assetUrl('/data/property.json'));
        const data = await res.json();
        if (!cancelled && Array.isArray(data.rooms)) {
          setRooms(data.rooms);
          if (data.rooms[0]) setSelectedEditRoomId(data.rooms[0].id);
        }
      } catch (err) {
        console.error('Gagal memuat property.json:', err);
      }
    }

    initRooms();
    return () => {
      cancelled = true;
    };
  }, [isEditMode]);

  useEffect(() => {
    if (isEditMode && rooms.length > 0) {
      saveDraftRooms(rooms);
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(rooms));
      } catch {
        // IndexedDB adalah penyimpanan utama; abaikan jika localStorage penuh
      }
    }
  }, [isEditMode, rooms]);

  const crossfadeTransition = (callback) => {
    const veil = veilRef.current;
    if (!veil) {
      callback();
      return;
    }
    gsap.to(veil, {
      opacity: 1,
      duration: 0.28,
      ease: 'power2.in',
      onComplete: () => {
        callback();
        gsap.to(veil, { opacity: 0, duration: 0.38, ease: 'power2.out' });
      },
    });
  };

  const handleSelectFloor = (floorId) => {
    setActiveFloorId(floorId);
    setMode('floor');
  };

  const handleEnterRoom = (roomId) => {
    if (isEditMode && isPlacingHotspot) return;
    if (isEditMode) setSelectedEditRoomId(roomId);
    crossfadeTransition(() => {
      setActiveRoomId(roomId);
      setMode('panorama');
    });
  };

  const handleBackToFloor = () => {
    crossfadeTransition(() => {
      setGyroEnabled(false);
      setMode('floor');
    });
  };

  const handleToggleGyro = async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
      return;
    }
    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function'
    ) {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res === 'granted') {
          setGyroEnabled(true);
        } else {
          alert('Izin sensor giroskop ditolak.');
        }
      } catch (err) {
        console.warn('Gyro permission error:', err);
      }
    } else if ('DeviceOrientationEvent' in window) {
      setGyroEnabled(true);
    } else {
      alert('Perangkat ini tidak mendukung sensor giroskop.');
    }
  };

  // Editor handlers: klik di denah saat mode Tambah Titik SELALU membuat titik baru
  const handlePlaceHotspot = (pos) => {
    const newId = `${activeFloorId.toLowerCase()}-room-${Date.now()}`;
    const floorCount = rooms.filter((r) => r.floorId === activeFloorId).length + 1;
    const newRoom = {
      id: newId,
      floorId: activeFloorId,
      name: `Ruang ${activeFloorId} #${floorCount}`,
      subtitle: '',
      position: pos,
      pano: 'L1_main-lobby.jpg',
      published: false,
      initialView: { yaw: 0, pitch: 0 },
      links: [],
    };
    setRooms((prev) => [...prev, newRoom]);
    setSelectedEditRoomId(newId);
    setIsPlacingHotspot(false);
  };

  const handleAddRoom = () => {
    if (mode !== 'floor') {
      setMode('floor');
    }
    setIsPlacingHotspot((prev) => !prev);
  };

  const handleMoveRoomPosition = (id, pos) => {
    setRooms((prev) => prev.map((r) => (r.id === id ? { ...r, position: pos } : r)));
  };

  const handleUpdateLinkAngle = (roomId, targetId, angle) => {
    setRooms((prev) =>
      prev.map((r) =>
        r.id === roomId
          ? {
              ...r,
              linkAngles: {
                ...(r.linkAngles || {}),
                [targetId]: angle,
              },
            }
          : r
      )
    );
  };

  const handleExportPackage = async () => {
    setLoading({ active: true, message: 'Menyiapkan paket ZIP...' });
    try {
      const info = await exportTourPackageZip(rooms, TOUR_CONFIG.projectTitle);
      alert(
        `Paket berhasil diekspor (phtc-tour-paket.zip) berisi property.json dan ${info.panoCount} foto panorama.\nEkstrak isi ZIP ke folder public/ lalu commit.`
      );
    } catch (err) {
      alert(`Gagal mengekspor paket: ${err.message}`);
    } finally {
      setLoading({ active: false, message: '' });
    }
  };

  const handleImportPackage = async (file) => {
    setLoading({ active: true, message: 'Mengimpor paket ZIP...' });
    try {
      const res = await importTourPackageZip(file);
      setRooms(res.rooms);
      setSelectedEditRoomId(res.rooms[0]?.id || null);
      alert(`Berhasil mengimpor ${res.rooms.length} titik dan ${res.importedPanosCount} foto panorama ke IndexedDB.`);
    } catch (err) {
      alert(`Gagal mengimpor paket ZIP: ${err.message}`);
    } finally {
      setLoading({ active: false, message: '' });
    }
  };

  const handleUpdateRoom = (id, patch) => {
    setRooms((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleDeleteRoom = (id) => {
    setRooms((prev) =>
      prev
        .filter((r) => r.id !== id)
        .map((r) => ({ ...r, links: (r.links || []).filter((l) => l !== id) }))
    );
    setSelectedEditRoomId((cur) => (cur === id ? null : cur));
  };

  const handleBulkDeleteRooms = (ids) => {
    const idSet = new Set(ids);
    setRooms((prev) =>
      prev
        .filter((r) => !idSet.has(r.id))
        .map((r) => ({ ...r, links: (r.links || []).filter((l) => !idSet.has(l)) }))
    );
    setSelectedEditRoomId((cur) => (idSet.has(cur) ? null : cur));
  };

  const handleDownloadJson = () => {
    const payload = {
      version: 1,
      buildingName: TOUR_CONFIG.projectTitle,
      rooms,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'property.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadJson = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (Array.isArray(parsed.rooms)) {
          setRooms(parsed.rooms);
          setSelectedEditRoomId(parsed.rooms[0]?.id || null);
        }
      } catch {
        alert('File JSON tidak valid.');
      }
    };
    reader.readAsText(file);
  };

  const showOnlyPublished = !isEditMode || previewAsVisitor;
  const visibleRooms = showOnlyPublished ? rooms.filter((r) => r.published === true) : rooms;
  const activeRoom = visibleRooms.find((r) => r.id === activeRoomId) || rooms.find((r) => r.id === activeRoomId) || null;
  const activeFloorRooms = visibleRooms.filter((r) => r.floorId === activeFloorId);

  return (
    <div className="app-shell">
      {/* 3D Scene or Panorama */}
      {mode !== 'panorama' ? (
        <Scene3D
          mode={mode}
          activeFloorId={activeFloorId}
          rooms={visibleRooms}
          selectedRoomId={selectedEditRoomId}
          isEditMode={isEditMode}
          isPlacingHotspot={isPlacingHotspot}
          onSelectFloor={handleSelectFloor}
          onSelectRoom={handleEnterRoom}
          onPlaceHotspot={handlePlaceHotspot}
          onMoveRoomPosition={handleMoveRoomPosition}
          onLoadingChange={(active, message = '') => setLoading({ active, message })}
        />
      ) : (
        <PanoramaViewer
          room={activeRoom}
          allRooms={visibleRooms}
          gyroEnabled={gyroEnabled}
          isEditMode={isEditMode}
          onNavigateRoom={handleEnterRoom}
          onUpdateLinkAngle={handleUpdateLinkAngle}
          onViewChange={setCurrentPanoView}
          onLoadingChange={(active, message = '') => setLoading({ active, message })}
        />
      )}

      {/* Top HUD */}
      <header className="hud-top">
        <div className="hud-card">
          <h1 className="brand-title">
            {mode === 'panorama' && activeRoom ? activeRoom.name : TOUR_CONFIG.projectTitle}
          </h1>
          <p className="brand-sub">
            {mode === 'panorama' && activeRoom
              ? `${activeFloorId} • ${activeRoom.subtitle || 'Panorama 360°'}`
              : TOUR_CONFIG.projectSubtitle}
          </p>
        </div>

        <div className="hud-actions">
          {mode === 'panorama' ? (
            <>
              <button
                type="button"
                className={`btn ${gyroEnabled ? 'btn-active' : ''}`}
                onClick={handleToggleGyro}
                title="Mode Giroskop (HP)"
              >
                <Smartphone size={18} />
                <span className="btn-label-hide-sm">
                  {gyroEnabled ? 'Giroskop Aktif' : 'Giroskop'}
                </span>
              </button>
              <button type="button" className="btn btn-primary" onClick={handleBackToFloor}>
                <ArrowLeft size={18} />
                <span>Kembali ke Lantai</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`btn ${mode === 'exterior' ? 'btn-active' : ''}`}
                onClick={() => setMode('exterior')}
              >
                <Building2 size={18} />
                <span className="btn-label-hide-sm">Eksterior</span>
              </button>
              <button
                type="button"
                className={`btn ${mode === 'exploded' ? 'btn-active' : ''}`}
                onClick={() => setMode('exploded')}
              >
                <Layers size={18} />
                <span className="btn-label-hide-sm">Pisah Lantai</span>
              </button>
              {isEditMode && (
                <span className="btn btn-active" style={{ cursor: 'default' }}>
                  <Pencil size={16} /> Edit
                </span>
              )}
            </>
          )}
        </div>
      </header>

      {/* Editor Drawer (?edit) */}
      {isEditMode && (
        <HotspotEditor
          mode={mode}
          activeFloorId={activeFloorId}
          rooms={rooms}
          selectedRoomId={selectedEditRoomId}
          currentPanoView={currentPanoView}
          isPlacingHotspot={isPlacingHotspot}
          previewAsVisitor={previewAsVisitor}
          onTogglePreviewVisitor={() => setPreviewAsVisitor((v) => !v)}
          onTogglePlacing={() => setIsPlacingHotspot((v) => !v)}
          onSelectRoom={(id) => {
            setSelectedEditRoomId(id);
            if (mode === 'panorama' && id) setActiveRoomId(id);
          }}
          onAddRoom={handleAddRoom}
          onUpdateRoom={handleUpdateRoom}
          onDeleteRoom={handleDeleteRoom}
          onBulkDeleteRooms={handleBulkDeleteRooms}
          onDownloadJson={handleDownloadJson}
          onUploadJson={handleUploadJson}
          onExportPackage={handleExportPackage}
          onImportPackage={handleImportPackage}
        />
      )}

      {/* Bottom Floor / Room Switcher */}
      <footer className="hud-bottom">
        {mode === 'exterior' && (
          <div className="hint-banner">
            Geser untuk memutar • Cubit / Scroll untuk zoom • Pilih <strong>Pisah Lantai</strong> atau langsung pilih lantai di bawah
          </div>
        )}

        {mode === 'panorama' ? (
          <div className="pill-bar">
            {activeFloorRooms.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`pill-btn ${r.id === activeRoomId ? 'active' : ''}`}
                onClick={() => handleEnterRoom(r.id)}
              >
                <Eye size={15} />
                {r.name}
              </button>
            ))}
          </div>
        ) : (
          <div className="pill-bar">
            {TOUR_CONFIG.floors.map((f) => (
              <button
                key={f.id}
                type="button"
                disabled={!f.hasModel}
                className={`pill-btn ${mode === 'floor' && activeFloorId === f.id ? 'active' : ''}`}
                onClick={() => handleSelectFloor(f.id)}
              >
                <span>{f.label}</span>
                {!f.hasModel && <span className="badge-soon">Tahap 2</span>}
              </button>
            ))}
          </div>
        )}
      </footer>

      {/* Crossfade veil & Loading indicator */}
      <div ref={veilRef} className="transition-veil" />
      {loading.active && (
        <div className="loading-overlay">
          <div className="spinner" />
          <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{loading.message || 'Memuat...'}</div>
        </div>
      )}
    </div>
  );
}
