import {
  Download,
  Upload,
  Plus,
  Trash2,
  Compass,
  Eye,
  Search,
  ImagePlus,
  Package,
  FolderUp,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  makeUniquePanoFilename,
  processPanoImage,
  savePanoBlobs,
} from '../utils/panoStorage';

export default function HotspotEditor({
  mode,
  activeFloorId,
  rooms,
  selectedRoomId,
  currentPanoView,
  isPlacingHotspot,
  previewAsVisitor,
  onTogglePreviewVisitor,
  onTogglePlacing,
  onSelectRoom,
  onAddRoom,
  onUpdateRoom,
  onDeleteRoom,
  onBulkDeleteRooms,
  onDownloadJson,
  onUploadJson,
  onExportPackage,
  onImportPackage,
}) {
  const jsonInputRef = useRef(null);
  const zipInputRef = useRef(null);
  const panoInputRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [checkedIds, setCheckedIds] = useState([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [panoStatus, setPanoStatus] = useState({ busy: false, warning: '', info: '' });

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) || null;
  const floorRooms = useMemo(
    () => rooms.filter((r) => r.floorId === activeFloorId),
    [rooms, activeFloorId]
  );

  const filteredFloorRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return floorRooms;
    return floorRooms.filter(
      (r) =>
        (r.name || '').toLowerCase().includes(q) ||
        (r.id || '').toLowerCase().includes(q)
    );
  }, [floorRooms, searchQuery]);

  const checkedInFloor = useMemo(() => {
    const floorIdSet = new Set(floorRooms.map((r) => r.id));
    return checkedIds.filter((id) => floorIdSet.has(id));
  }, [checkedIds, floorRooms]);

  const handleToggleCheck = (id) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredFloorRooms.map((r) => r.id);
    const allChecked =
      filteredIds.length > 0 && filteredIds.every((id) => checkedIds.includes(id));
    if (allChecked) {
      setCheckedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleBulkDelete = () => {
    if (checkedInFloor.length === 0) return;
    if (!window.confirm(`Hapus ${checkedInFloor.length} titik terpilih di ${activeFloorId}?`)) {
      return;
    }
    onBulkDeleteRooms(checkedInFloor);
    setCheckedIds((prev) => prev.filter((id) => !checkedInFloor.includes(id)));
  };

  const handleToggleLink = (targetId) => {
    if (!selectedRoom || targetId === selectedRoom.id) return;
    const links = selectedRoom.links || [];
    const nextLinks = links.includes(targetId)
      ? links.filter((id) => id !== targetId)
      : [...links, targetId];
    onUpdateRoom(selectedRoom.id, { links: nextLinks });
  };

  const handlePanoFile = async (file) => {
    if (!selectedRoom || !file) return;
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      setPanoStatus({
        busy: false,
        warning: 'Format harus JPG, PNG, atau WebP.',
        info: '',
      });
      return;
    }

    setPanoStatus({ busy: true, warning: '', info: 'Memproses & mengecilkan foto 360°...' });
    try {
      const processed = await processPanoImage(file);
      const filename = makeUniquePanoFilename(
        selectedRoom.floorId,
        selectedRoom.name,
        rooms,
        selectedRoom.id
      );

      await savePanoBlobs(filename, {
        desktopBlob: processed.desktopBlob,
        mobileBlob: processed.mobileBlob,
        width: processed.width,
        height: processed.height,
      });

      onUpdateRoom(selectedRoom.id, {
        pano: filename,
        published: true,
      });

      const warning = processed.isValidRatio
        ? ''
        : `Peringatan: Rasio gambar ${processed.width}×${processed.height} (${processed.ratio.toFixed(2)}:1) bukan 2:1 equirectangular. Hasil panorama bisa terdistorsi.`;

      const dKb = Math.round(processed.desktopBlob.size / 1024);
      const mKb = Math.round(processed.mobileBlob.size / 1024);
      setPanoStatus({
        busy: false,
        warning,
        info: `Tersimpan di IndexedDB: ${filename} (Desktop ${dKb} KB, HP ${mKb} KB)`,
      });
    } catch (err) {
      setPanoStatus({
        busy: false,
        warning: `Gagal memproses foto: ${err.message}`,
        info: '',
      });
    }
  };

  const publishedCount = floorRooms.filter((r) => r.published).length;

  return (
    <aside className="editor-drawer">
      <div className="editor-title">
        <span>Editor (?edit)</span>
        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className={`btn ${previewAsVisitor ? 'btn-active' : ''}`}
            style={{ minHeight: 32, padding: '0 8px', fontSize: '0.72rem' }}
            onClick={onTogglePreviewVisitor}
            title="Pratinjau tampilan pengunjung (hanya titik Published)"
          >
            <Eye size={13} /> {previewAsVisitor ? 'Pengunjung' : 'Semua'}
          </button>
          <button
            type="button"
            className="btn"
            style={{ minHeight: 32, padding: '0 8px', fontSize: '0.72rem' }}
            onClick={() => zipInputRef.current?.click()}
            title="Impor Paket ZIP (data + panos)"
          >
            <FolderUp size={13} /> Impor ZIP
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ minHeight: 32, padding: '0 8px', fontSize: '0.72rem' }}
            onClick={onExportPackage}
            title="Ekspor Paket ZIP (data/property.json + panos/)"
          >
            <Package size={13} /> Ekspor Paket
          </button>
          <input
            ref={zipInputRef}
            type="file"
            accept=".zip,application/zip"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportPackage(file);
              e.target.value = '';
            }}
          />
          <input
            ref={jsonInputRef}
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

      {/* JSON Quick Actions */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        <button
          type="button"
          className="btn"
          style={{ flex: 1, minHeight: 30, padding: '0 8px', fontSize: '0.7rem' }}
          onClick={() => jsonInputRef.current?.click()}
        >
          <Upload size={12} /> Muat JSON
        </button>
        <button
          type="button"
          className="btn"
          style={{ flex: 1, minHeight: 30, padding: '0 8px', fontSize: '0.7rem' }}
          onClick={onDownloadJson}
        >
          <Download size={12} /> Unduh JSON
        </button>
      </div>

      {/* Searchable Room List per Floor */}
      <div className="field">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 4,
          }}
        >
          <label style={{ margin: 0 }}>
            Titik {activeFloorId} ({publishedCount}/{floorRooms.length} publik)
          </label>
          <button
            type="button"
            className={`btn ${isPlacingHotspot ? 'btn-active' : 'btn-primary'}`}
            style={{ minHeight: 30, padding: '0 10px', fontSize: '0.74rem' }}
            onClick={mode === 'floor' ? onTogglePlacing : onAddRoom}
          >
            <Plus size={14} /> {isPlacingHotspot ? 'Klik Denah...' : 'Tambah Titik'}
          </button>
        </div>

        {mode === 'floor' && (
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 6 }}>
            {isPlacingHotspot
              ? 'Klik di denah 3D untuk menaruh titik baru.'
              : 'Tip: Seret titik langsung di denah (mouse/sentuh) untuk menggeser.'}
          </div>
        )}

        <div style={{ position: 'relative' }}>
          <Search
            size={14}
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            value={searchQuery}
            placeholder={`Cari di ${floorRooms.length} titik ${activeFloorId}...`}
            style={{ paddingLeft: 30, minHeight: 36, fontSize: '0.8rem' }}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 6,
            gap: 6,
          }}
        >
          <button
            type="button"
            className="btn"
            style={{ minHeight: 28, padding: '0 8px', fontSize: '0.7rem' }}
            onClick={handleSelectAllFiltered}
          >
            {filteredFloorRooms.length > 0 &&
            filteredFloorRooms.every((r) => checkedIds.includes(r.id))
              ? 'Batal Pilih'
              : `Pilih Semua (${filteredFloorRooms.length})`}
          </button>
          {checkedInFloor.length > 0 && (
            <button
              type="button"
              className="btn btn-danger"
              style={{ minHeight: 28, padding: '0 8px', fontSize: '0.7rem' }}
              onClick={handleBulkDelete}
            >
              <Trash2 size={12} /> Hapus ({checkedInFloor.length})
            </button>
          )}
        </div>

        <div className="room-list">
          {filteredFloorRooms.length === 0 ? (
            <div
              style={{
                padding: 10,
                fontSize: '0.76rem',
                color: 'var(--text-muted)',
                textAlign: 'center',
              }}
            >
              Tidak ada titik yang cocok.
            </div>
          ) : (
            filteredFloorRooms.map((r) => (
              <div
                key={r.id}
                className={`room-list-item ${selectedRoomId === r.id ? 'active' : ''}`}
                onClick={() => {
                  setPanoStatus({ busy: false, warning: '', info: '' });
                  onSelectRoom(r.id);
                }}
              >
                <input
                  type="checkbox"
                  checked={checkedIds.includes(r.id)}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => handleToggleCheck(r.id)}
                />
                <span className="room-list-name" title={r.name}>
                  {r.name}
                </span>
                <span className={r.published ? 'badge-pub' : 'badge-draft'}>
                  {r.published ? 'Publik' : 'Draf'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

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
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                cursor: 'pointer',
                color: 'var(--text)',
                fontSize: '0.8rem',
              }}
            >
              <input
                type="checkbox"
                checked={Boolean(selectedRoom.published)}
                style={{ width: 16, height: 16, minHeight: 16, margin: 0 }}
                onChange={(e) =>
                  onUpdateRoom(selectedRoom.id, { published: e.target.checked })
                }
              />
              Tampilkan ke pengunjung (Published)
            </label>
          </div>

          {/* 360 Photo Upload / Dropzone */}
          <div className="field">
            <label>Foto 360° (Equirectangular 2:1, JPG/PNG/WebP)</label>
            <div
              className={`dropzone-360 ${isDragOver ? 'dragover' : ''}`}
              onClick={() => !panoStatus.busy && panoInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handlePanoFile(file);
              }}
            >
              <ImagePlus size={18} style={{ marginBottom: 4, color: 'var(--accent)' }} />
              <div>
                {panoStatus.busy
                  ? panoStatus.info
                  : 'Pilih atau seret foto 360° ke sini (otomatis resize Desktop & HP)'}
              </div>
              <input
                ref={panoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePanoFile(file);
                  e.target.value = '';
                }}
              />
            </div>
            {panoStatus.warning && <div className="warn-box">{panoStatus.warning}</div>}
            {!panoStatus.busy && panoStatus.info && (
              <div style={{ marginTop: 4, fontSize: '0.7rem', color: '#6ee7b7' }}>
                {panoStatus.info}
              </div>
            )}
          </div>

          <div className="field">
            <label>Nama File Foto (di public/panos/)</label>
            <input
              type="text"
              value={selectedRoom.pano}
              placeholder="L1_ruang-tunggu.jpg"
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
              <>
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
                  <Compass size={16} /> Set Arah Pandang ({currentPanoView.yaw}°, {currentPanoView.pitch}°)
                </button>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Tip: Seret penanda pindah ruangan di dalam panorama untuk menggeser posisinya secara manual.
                </div>
              </>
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
            onClick={() => {
              if (window.confirm(`Hapus titik "${selectedRoom.name}"?`)) {
                onDeleteRoom(selectedRoom.id);
              }
            }}
          >
            <Trash2 size={16} /> Hapus Ruangan
          </button>
        </>
      )}
    </aside>
  );
}
