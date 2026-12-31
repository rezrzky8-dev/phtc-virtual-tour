const DB_NAME = 'phtc_tour_db_v1';
const DB_VERSION = 1;
const STORE_DRAFT = 'draft';
const STORE_PANOS = 'panos';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DRAFT)) {
        db.createObjectStore(STORE_DRAFT);
      }
      if (!db.objectStoreNames.contains(STORE_PANOS)) {
        db.createObjectStore(STORE_PANOS, { keyPath: 'filename' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDraftRooms(rooms) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFT, 'readwrite');
      tx.objectStore(STORE_DRAFT).put({ rooms, updatedAt: Date.now() }, 'rooms');
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Gagal menyimpan draf ke IndexedDB:', err);
    return false;
  }
}

export async function loadDraftRooms() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFT, 'readonly');
      const req = tx.objectStore(STORE_DRAFT).get('rooms');
      req.onsuccess = () => resolve(req.result?.rooms || null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Gagal membaca draf dari IndexedDB:', err);
    return null;
  }
}

export async function savePanoBlobs(filename, { desktopBlob, mobileBlob, width, height }) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PANOS, 'readwrite');
    tx.objectStore(STORE_PANOS).put({
      filename,
      desktopBlob,
      mobileBlob,
      width,
      height,
      updatedAt: Date.now(),
    });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPanoRecord(filename) {
  if (!filename) return null;
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PANOS, 'readonly');
      const req = tx.objectStore(STORE_PANOS).get(filename);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function getPanoBlobUrl(filename, preferMobile = false) {
  const rec = await getPanoRecord(filename);
  if (!rec) return null;
  const blob = preferMobile ? rec.mobileBlob || rec.desktopBlob : rec.desktopBlob || rec.mobileBlob;
  if (!blob) return null;
  return URL.createObjectURL(blob);
}

export async function listStoredPanos() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PANOS, 'readonly');
      const req = tx.objectStore(STORE_PANOS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export function slugifyRoomName(name) {
  const cleaned = String(name || 'ruangan')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'ruangan';
}

export function makeUniquePanoFilename(floorId, roomName, existingRooms = [], currentRoomId = null) {
  const prefix = String(floorId || 'L1').toUpperCase();
  const slug = slugifyRoomName(roomName);
  const used = new Set(
    existingRooms
      .filter((r) => r.id !== currentRoomId && r.pano)
      .map((r) => r.pano.toLowerCase())
  );

  let candidate = `${prefix}_${slug}.jpg`;
  let counter = 2;
  while (used.has(candidate.toLowerCase())) {
    candidate = `${prefix}_${slug}-${counter}.jpg`;
    counter += 1;
  }
  return candidate;
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function resizeToJpegBlob(img, maxWidth, quality = 0.9) {
  const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, targetW, targetH);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Gagal mengompresi gambar panorama.'));
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Validasi rasio equirectangular 2:1 dan buat versi desktop (maks 4096px) + mobile (maks 2048px).
 */
export async function processPanoImage(file) {
  const img = await loadImageFromFile(file);
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  const ratio = height > 0 ? width / height : 0;
  const isValidRatio = Math.abs(ratio - 2) <= 0.08;

  const [desktopBlob, mobileBlob] = await Promise.all([
    resizeToJpegBlob(img, 4096, 0.9),
    resizeToJpegBlob(img, 2048, 0.85),
  ]);

  return {
    desktopBlob,
    mobileBlob,
    width,
    height,
    ratio,
    isValidRatio,
  };
}
