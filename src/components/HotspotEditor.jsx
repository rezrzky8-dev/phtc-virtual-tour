import { Download, Upload, Plus, Trash2, Crosshair, Compass } from 'lucide-react';
import { useRef } from 'react';

export default function HotspotEditor({
  mode,
  activeFloorId,
  rooms,
  selectedRoomId,
  currentPanoView,
  isPlacingHotspot,
  onTogglePlacing,
  onSelectRoom,
  onAddRoom,
  onUpdateRoom,
  onDeleteRoom,
  onDownloadJson,
  onUploadJson,
}) {
  const fileInputRef = useRef(null);
  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) || null;
  const floorRooms = rooms.filter((r) => r.floorId === activeFloorId);

  const handleToggleLink = (targetId) => {
    if (!selectedRoom || targetId === selectedRoom.id) return;
    const links = selectedRoom.links || [];
    const nextLinks = links.includes(targetId)
      ? links.filter((id) => id !== targetId)
      : [...links, targetId];
    onUpdateRoom(selectedRoom.id, { links: nextLinks });
  };

  return (
    <aside className="editor-drawer">
      <div className="editor-title">
        <span>Editor Hotspot (?edit)</span>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            className="btn"
            style={{ minHeight: 34, padding: '0 10px', fontSize: '0.75rem' }}
            onClick={() => fileInputRef.current?.click()}
            title="Muat property.json"
          >
            <Upload size={14} /> Muat
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ minHeight: 34, padding: '0 10px', fontSize: '0.75rem' }}
            onClick={onDownloadJson}
            title="Unduh property.json"
          >
            <Download size={14} /> Unduh
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadJson(file);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <div className="field">
        <label>Pilih / Tambah Ruangan ({activeFloorId})</label>
        <div style={{ display: 'flex', gap: '6px' }}>
          <select
            value={selectedRoomId || ''}
            onChange={(e) => onSelectRoom(e.target.value)}
          >
            <option value="">-- Pilih Ruangan --</option>
            {floorRooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.pano})
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn"
            style={{ minHeight: 40, padding: '0 10px' }}
            onClick={onAddRoom}
            title="Tambah Ruangan Baru"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {mode === 'floor' && (
        <div className="field">
          <button
            type="button"
            className={`btn ${isPlacingHotspot ? 'btn-active' : ''}`}
            style={{ width: '100%' }}
            onClick={onTogglePlacing}
          >
            <Crosshair size={16} />
            {isPlacingHotspot ? 'Klik di Denah 3D untuk Taruh...' : 'Tempatkan / Geser di Denah 3D'}
          </button>
        </div>
      )}

      {selectedRoom && (
        <>
          <div className="field">
            <label>Nama Ruangan</label>
            <input
              type="text"
              value={selectedRoom.name}
              onChange={(e) => onUpdateRoom(selectedRoom.id, { name: e.target.value })}
            />
          </div>

          <div className="field">
            <label>File Foto 360 (di public/panos/)</label>
            <input
              type="text"
              value={selectedRoom.pano}
              placeholder="L1_ruang-tamu.jpg"
              onChange={(e) => onUpdateRoom(selectedRoom.id, { pano: e.target.value })}
            />
          </div>

          <div className="editor-row">
            <div className="field">
              <label>Posisi X (m)</label>
              <input
                type="number"
                step="0.2"
                value={selectedRoom.position[0]}
                onChange={(e) =>
                  onUpdateRoom(selectedRoom.id, {
                    position: [Number(e.target.value), selectedRoom.position[1], selectedRoom.position[2]],
                  })
                }
              />
            </div>
            <div className="field">
              <label>Posisi Z (m)</label>
              <input
                type="number"
                step="0.2"
                value={selectedRoom.position[2]}
                onChange={(e) =>
                  onUpdateRoom(selectedRoom.id, {
                    position: [selectedRoom.position[0], selectedRoom.position[1], Number(e.target.value)],
                  })
                }
              />
            </div>
          </div>

          <div className="field">
            <label>
              Arah Pandang Awal (Yaw: {selectedRoom.initialView?.yaw || 0}°, Pitch:{' '}
              {selectedRoom.initialView?.pitch || 0}°)
            </label>
            {mode === 'panorama' ? (
              <button
                type="button"
                className="btn btn-active"
                style={{ width: '100%' }}
                onClick={() =>
                  onUpdateRoom(selectedRoom.id, {
                    initialView: { yaw: currentPanoView.yaw, pitch: currentPanoView.pitch },
                  })
                }
              >
                <Compass size={16} /> Set Arah Pandang Saat Ini ({currentPanoView.yaw}°, {currentPanoView.pitch}°)
              </button>
            ) : (
              <div className="editor-row">
                <input
                  type="number"
                  value={selectedRoom.initialView?.yaw || 0}
                  onChange={(e) =>
                    onUpdateRoom(selectedRoom.id, {
                      initialView: {
                        yaw: Number(e.target.value),
                        pitch: selectedRoom.initialView?.pitch || 0,
                      },
                    })
                  }
                />
                <input
                  type="number"
                  value={selectedRoom.initialView?.pitch || 0}
                  onChange={(e) =>
                    onUpdateRoom(selectedRoom.id, {
                      initialView: {
                        yaw: selectedRoom.initialView?.yaw || 0,
                        pitch: Number(e.target.value),
                      },
                    })
                  }
                />
              </div>
            )}
          </div>

          <div className="field">
            <label>Hubungkan ke Ruangan Lain</label>
            <div className="link-chips">
              {rooms
                .filter((r) => r.id !== selectedRoom.id)
                .map((other) => {
                  const isLinked = (selectedRoom.links || []).includes(other.id);
                  return (
                    <button
                      key={other.id}
                      type="button"
                      className={`link-chip ${isLinked ? 'linked' : ''}`}
                      onClick={() => handleToggleLink(other.id)}
                    >
                      {isLinked ? '✓ ' : '+ '}
                      {other.name}
                    </button>
                  );
                })}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-danger"
            style={{ width: '100%', marginTop: 6 }}
            onClick={() => onDeleteRoom(selectedRoom.id)}
          >
            <Trash2 size={16} /> Hapus Ruangan
          </button>
        </>
      )}
    </aside>
  );
}
