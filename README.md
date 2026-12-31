# Virtual Tour 3D — Bangunan PHTC

Web virtual tour interaktif berbasis React, Vite, Three.js, dan GSAP untuk menampilkan model eksterior 3D, denah lantai 1–3 & atap dak, serta panorama 360° yang dapat dijalankan sebagai situs statis di laptop maupun HP.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi (termasuk untuk GitHub Pages):

```bash
VITE_BASE_PATH=/phtc-virtual-tour/ npm run build
npm run lint
```

---

## Panduan Mode Developer (`?edit`)

Mode developer memungkinkan Anda menambah titik ruangan, memasang foto panorama 360°, mengatur arah pandang, dan mengekspor hasilnya tanpa perlu mengubah kode secara manual.

### 1. Membuka Mode Developer
- Tambahkan **`?edit`** di akhir URL, misalnya:
  - Lokal: `http://localhost:5173/?edit`
  - Online: `https://<username>.github.io/phtc-virtual-tour/?edit`

### 2. Mengelola Titik & Menambah Titik Baru
1. Pilih lantai di bilah bawah (**Lantai 1**, **Lantai 2**, **Lantai 3**, atau **Atap Dak**).
2. Gunakan kotak **Cari** untuk mencari titik, atau centang beberapa titik lalu klik **Hapus (N)** untuk menghapus sekaligus.
3. Klik **Tambah Titik**, lalu klik langsung di denah 3D untuk menaruh titik baru.
4. Untuk menggeser posisi titik yang sudah ada, **seret (drag)** pin titik langsung di denah 3D (menggunakan mouse maupun sentuhan di HP).
5. Ubah **Nama Ruangan** dan pastikan kotak **Tampilkan ke pengunjung (Published)** tercentang agar titik muncul di tampilan umum.

### 3. Memasang Foto Panorama 360°
1. Pilih titik yang ingin diisi fotonya.
2. Pilih atau seret foto 360° (**JPG/PNG/WebP**, rasio equirectangular **2:1**) ke area unggah foto.
   - Jika rasio foto bukan 2:1, sistem akan menampilkan peringatan.
   - Browser otomatis membuat versi desktop (lebar maks. 4096 px) dan versi HP (lebar maks. 2048 px) dengan nama file unik (mis. `L1_ruang-tunggu.jpg`) dan menyimpannya ke **IndexedDB**.
   - Status titik otomatis menjadi **Published**.

### 4. Pratinjau, Arah Pandang & Penanda Pindah Ruangan
1. Klik pin titik di denah untuk langsung **pratinjau panorama 360°** tanpa perlu commit terlebih dahulu.
2. Putar pandangan ke arah awal yang diinginkan, lalu klik **Set Arah Pandang**.
3. Di bagian **Hubungkan ke Ruangan Lain**, pilih ruangan tujuan agar muncul penanda panah pindah ruangan.
4. Jika posisi penanda panah di dalam panorama belum pas, **seret langsung penanda panah tersebut** ke posisi yang sesuai — posisinya tersimpan otomatis.
5. Gunakan tombol **Semua / Pengunjung** di bagian atas panel editor untuk menguji tampilan yang dilihat pengunjung umum.

### 5. Ekspor & Publikasi ke Web Umum
1. Klik tombol **Ekspor Paket** di panel editor untuk mengunduh file **`phtc-tour-paket.zip`** (berisi `data/property.json`, `panos/`, dan `panos/mobile/`).
2. Ekstrak isi file ZIP tersebut ke dalam folder **`public/`** proyek ini (timpa jika diminta).
3. Lakukan `commit` dan `push` ke branch `main` GitHub — GitHub Actions akan otomatis membuild dan memperbarui versi online.
4. Jika ingin melanjutkan pengeditan di perangkat lain, gunakan tombol **Impor ZIP** untuk memuat kembali paket ZIP ke mode developer.
