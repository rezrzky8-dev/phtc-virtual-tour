/**
 * KONFIGURASI UTAMA VIRTUAL TOUR 3D
 * Ubah file ini untuk menyesuaikan skala, orientasi, titik origin, dan elevasi model Revit/Blender Anda.
 */
export const TOUR_CONFIG = {
  projectTitle: 'Virtual Tour 3D — Bangunan PHTC',
  projectSubtitle: 'Mode Uji Coba Lengkap (Lantai 1–3 & Atap Dak dengan Data Contoh)',

  // Model eksterior utama (hasil ekspor Revit -> Blender -> gltf-transform)
  exteriorModel: {
    url: '/model.glb',
    scale: 1,              // Jika model masih dalam mm, ubah ke 0.001; jika cm, ubah ke 0.01
    rotationDeg: [0, 0, 0], // [X, Y, Z] dalam derajat (putar Y untuk menyamakan arah Utara)
    offset: [0, 0, 0],      // [X, Y, Z] geser titik origin agar sejajar dengan denah lantai
  },

  // Pengaturan mode lantai terpisah vertikal
  explode: {
    verticalGap: 14.0, // Jarak tambahan antar lantai (meter) saat mode terpisah vertikal
  },

  // Daftar lantai (semua aktif dengan model contoh skala 94.40m x 54.55m; ganti file GLB di public/floors/ saat model asli siap)
  floors: [
    {
      id: 'L1',
      label: 'Lantai 1',
      shortLabel: 'L1',
      description: 'IGD, Radiologi, Cathlab, Main Lobby, Farmasi & Klinik',
      elevation: 0.0,
      glbUrl: '/floors/floor_1.glb',
      scale: 1,
      rotationDeg: [0, 0, 0],
      offset: [0, 0, 0],
      placeholderSize: [94.4, 0.25, 54.55],
      hasModel: true,
    },
    {
      id: 'L2',
      label: 'Lantai 2',
      shortLabel: 'L2',
      description: 'Rawat Inap (VIP / KRIS) & Nurse Station',
      elevation: 4.5,
      glbUrl: '/floors/floor_2.glb',
      scale: 1,
      rotationDeg: [0, 0, 0],
      offset: [0, 0, 0],
      placeholderSize: [94.4, 0.25, 54.55],
      hasModel: true,
    },
    {
      id: 'L3',
      label: 'Lantai 3',
      shortLabel: 'L3',
      description: 'Area Operasi (OK / Post Op / Koridor Steril)',
      elevation: 9.0,
      glbUrl: '/floors/floor_3.glb',
      scale: 1,
      rotationDeg: [0, 0, 0],
      offset: [0, 0, 0],
      placeholderSize: [94.4, 0.25, 54.55],
      hasModel: true,
    },
    {
      id: 'ROOF',
      label: 'Atap Dak',
      shortLabel: 'Dak',
      description: 'Dak Atap, R. RO, Ruang Ducting & R. Panel',
      elevation: 13.5,
      glbUrl: '/floors/floor_roof.glb',
      scale: 1,
      rotationDeg: [0, 0, 0],
      offset: [0, 0, 0],
      placeholderSize: [95.0, 0.3, 55.15],
      hasModel: true,
      optional: true,
    },
  ],

  // Pengaturan foto 360 equirectangular (rasio 2:1)
  panorama: {
    desktopBasePath: '/panos/',
    mobileBasePath: '/panos/mobile/', // Versi lebih kecil & ringan untuk layar HP
    mobileBreakpointPx: 768,
    defaultFov: 75,
    minFov: 38,
    maxFov: 100,
    hotspotHeight: 1.6, // Tinggi mata kamera (meter) dari lantai saat di mode 3D
  },

  // Pengaturan kamera awal (disesuaikan dengan bentang 94.40 m x 54.55 m)
  camera: {
    exteriorPosition: [78, 48, 84],
    exteriorTarget: [0, 6, 0],
    explodedPosition: [92, 62, 98],
    explodedTarget: [0, 22, 0],
    floorInspectOffset: [46, 54, 62],
  },
};
