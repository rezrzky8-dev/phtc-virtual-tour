/**
 * KONFIGURASI UTAMA VIRTUAL TOUR 3D
 * Elevasi lantai (0, 4.2, 8.4, 13.6) sudah tertanam di dalam model GLB.
 * Jangan skala atau pusatkan tiap lantai sendiri-sendiri; gunakan satu sharedOffset untuk semua lantai.
 */
export const TOUR_CONFIG = {
  projectTitle: 'Virtual Tour 3D — Bangunan PHTC',
  projectSubtitle: 'Model Denah Lantai 1–3 & Atap Dak (Elevasi 0 / 4.2 / 8.4 / 13.6 m)',

  // Model eksterior utama (hasil konversi & optimasi dari 3D_Exterior_Web.ifc dengan warna asli Revit)
  exteriorModel: {
    url: '/model.glb',
    scale: 1,
    rotationDeg: [0, 0, 0],
    offset: [-20.7, 0, 28.4],
  },

  // Satu offset bersama untuk memusatkan seluruh lantai & hotspot ke titik (0, y, 0)
  // Tanpa mengubah skala atau menggeser tiap lantai sendiri-sendiri
  floorsSharedOffset: [-48.0, 0, 27.5],

  // Jarak tambahan antar lantai saat mode Pisah Lantai vertikal
  explode: {
    verticalGap: 10.0,
  },

  // Daftar lantai (elevasi sudah tertanam di GLB: 0, 4.2, 8.4, 13.6)
  floors: [
    {
      id: 'L1',
      label: 'Lantai 1',
      shortLabel: 'L1',
      description: 'Elevasi +0.00 m',
      elevation: 0.0,
      glbUrl: '/floors/lantai_1.glb',
      scale: 1,
      rotationDeg: [0, 0, 0],
      offset: [0, 0, 0],
      hasModel: true,
    },
    {
      id: 'L2',
      label: 'Lantai 2',
      shortLabel: 'L2',
      description: 'Elevasi +4.20 m',
      elevation: 4.2,
      glbUrl: '/floors/lantai_2.glb',
      scale: 1,
      rotationDeg: [0, 0, 0],
      offset: [0, 0, 0],
      hasModel: true,
    },
    {
      id: 'L3',
      label: 'Lantai 3',
      shortLabel: 'L3',
      description: 'Elevasi +8.40 m',
      elevation: 8.4,
      glbUrl: '/floors/lantai_3.glb',
      scale: 1,
      rotationDeg: [0, 0, 0],
      offset: [0, 0, 0],
      hasModel: true,
    },
    {
      id: 'ROOF',
      label: 'Atap Dak',
      shortLabel: 'Dak',
      description: 'Elevasi +13.60 m',
      elevation: 13.6,
      glbUrl: '/floors/atap_dak.glb',
      scale: 1,
      rotationDeg: [0, 0, 0],
      offset: [0, 0, 0],
      hasModel: true,
      optional: true,
    },
  ],

  // Pengaturan foto 360 equirectangular (rasio 2:1)
  panorama: {
    desktopBasePath: '/panos/',
    mobileBasePath: '/panos/mobile/',
    mobileBreakpointPx: 768,
    defaultFov: 75,
    minFov: 38,
    maxFov: 100,
    hotspotHeight: 1.6,
  },

  // Pengaturan kamera
  camera: {
    exteriorPosition: [78, 48, 84],
    exteriorTarget: [0, 6, 0],
    explodedPosition: [92, 62, 98],
    explodedTarget: [0, 22, 0],
    floorInspectOffset: [0, 88, 12],
  },
};
