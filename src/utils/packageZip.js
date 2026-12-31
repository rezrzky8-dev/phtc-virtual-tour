import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { listStoredPanos, savePanoBlobs } from './panoStorage';

/**
 * Ekspor satu file ZIP berisi data/property.json, panos/, dan panos/mobile/.
 */
export async function exportTourPackageZip(rooms, buildingName) {
  const files = {};
  const payload = {
    version: 1,
    buildingName,
    rooms,
  };
  files['data/property.json'] = strToU8(JSON.stringify(payload, null, 2) + '\n');

  const storedPanos = await listStoredPanos();
  const referencedPanos = new Set(rooms.map((r) => r.pano).filter(Boolean));

  for (const rec of storedPanos) {
    // Sertakan foto yang tersimpan di IndexedDB jika dipakai oleh salah satu titik (atau semua draf foto)
    if (!referencedPanos.has(rec.filename) && storedPanos.length > 20) continue;
    if (rec.desktopBlob) {
      files[`panos/${rec.filename}`] = new Uint8Array(await rec.desktopBlob.arrayBuffer());
    }
    if (rec.mobileBlob) {
      files[`panos/mobile/${rec.filename}`] = new Uint8Array(await rec.mobileBlob.arrayBuffer());
    }
  }

  const zipped = zipSync(files, { level: 1 });
  const blob = new Blob([zipped], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'phtc-tour-paket.zip';
  a.click();
  URL.revokeObjectURL(url);

  return {
    panoCount: storedPanos.filter((r) => referencedPanos.has(r.filename)).length,
    totalBytes: zipped.byteLength,
  };
}

/**
 * Impor file ZIP paket (data/property.json + panos/ + panos/mobile/) ke state & IndexedDB.
 */
export async function importTourPackageZip(file) {
  const buffer = await file.arrayBuffer();
  const entries = unzipSync(new Uint8Array(buffer));

  const jsonKey = Object.keys(entries).find(
    (k) => k === 'data/property.json' || k === 'property.json' || k.endsWith('/data/property.json')
  );
  if (!jsonKey) {
    throw new Error('File data/property.json tidak ditemukan di dalam ZIP.');
  }

  const parsed = JSON.parse(strFromU8(entries[jsonKey]));
  if (!Array.isArray(parsed.rooms)) {
    throw new Error('Format property.json tidak valid (field rooms tidak ditemukan).');
  }

  // Kumpulkan file panorama desktop & mobile
  const panoMap = new Map();
  for (const [entryPath, bytes] of Object.entries(entries)) {
    const normalized = entryPath.replace(/\\/g, '/');
    const mobileMatch = normalized.match(/(?:^|\/)panos\/mobile\/([^/]+)$/);
    const desktopMatch = !mobileMatch && normalized.match(/(?:^|\/)panos\/([^/]+)$/);

    if (mobileMatch) {
      const name = mobileMatch[1];
      if (!panoMap.has(name)) panoMap.set(name, {});
      panoMap.get(name).mobileBlob = new Blob([bytes], { type: 'image/jpeg' });
    } else if (desktopMatch) {
      const name = desktopMatch[1];
      if (!panoMap.has(name)) panoMap.set(name, {});
      panoMap.get(name).desktopBlob = new Blob([bytes], { type: 'image/jpeg' });
    }
  }

  let importedPanosCount = 0;
  for (const [filename, blobs] of panoMap.entries()) {
    await savePanoBlobs(filename, {
      desktopBlob: blobs.desktopBlob || blobs.mobileBlob,
      mobileBlob: blobs.mobileBlob || blobs.desktopBlob,
      width: 0,
      height: 0,
    });
    importedPanosCount += 1;
  }

  return {
    rooms: parsed.rooms,
    importedPanosCount,
  };
}
