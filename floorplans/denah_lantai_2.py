"""
Data Denah Lantai 2 (Keseluruhan & Parsial 1-9)
Sumber: SD-WK-RS-ARA-02-02-DENAH LANTAI 2 R1 (MK) (1)_2.pdf
Proyek: Bangunan PHTC - Kementerian Kesehatan Republik Indonesia
"""

METADATA = {
    "source_pdf": "SD-WK-RS-ARA-02-02-DENAH LANTAI 2 R1 (MK) (1)_2.pdf",
    "judul_gambar": "DENAH LANTAI 2",
    "jenis_dokumen": "SHOP DRAWING (TERKENDALI)",
    "pemberi_tugas": "Kementerian Kesehatan Republik Indonesia - Direktorat Jenderal Pelayanan Kesehatan",
    "kontraktor": "PT. Waskita Karya",
    "nama_bangunan": "BANGUNAN PHTC",
    "personel": {
        "pm_pelaksana": "Ari Prambudi",
        "kasie_teknik": "Evan Agung Pratama",
        "drafter": "R.G.K",
    },
    "manajemen_konstruksi": {
        "perusahaan": "PT. Ciriajasa Cipta Mandiri",
        "team_leader": "Ruly Karnadjaya",
        "ta_arsitektur": "Fennyrian M.",
    },
    "jumlah_halaman": 10,
}

# Dimensi Grid / As Bangunan (dalam mm)
GRID_HORIZONTAL = {
    "1-2": 8000,
    "2-3": 7200,
    "3-4": 7200,
    "4-5": 7200,
    "5-6": 7200,
    "6-7": 7200,
    "7-8": 7200,
    "8-9": 7200,
    "9-10": 7200,
    "10-11": 7200,
    "11-12": 7200,
    "12-13": 7200,
    "13-14": 7200,
    "total_panjang_keseluruhan": 94400,
    "catatan_as_khusus": {
        "10-10'": 3200,
        "12-12'": 3200,
    },
}

GRID_VERTIKAL = {
    "A-B": 7200,
    "B-B'": 3990,
    "B'-C": 4010,
    "C-C'": 3200,
    "C'-D": 4000,
    "D-D'": 3200,
    "D'-E": 4000,
    "E-E'": 1590,
    "E-F": 7200,
    "F-G": 7200,
    "G-H": 7200,
    "H-I": 3350,
    "total_lebar_keseluruhan": 54550,
    "bentang_ringkasan": {
        "A-C'": 18400,
        "B-E": 22400,
        "E-I": 24950,
    },
}

HALAMAN = [
    {
        "halaman": 1,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-02",
        "judul": "DENAH LANTAI 2 (KESELURUHAN)",
        "skala": "1 : 350",
        "cakupan_as": "As 1–14 / As A–I",
        "daftar_parsial": [
            "PARSIAL 01", "PARSIAL 02", "PARSIAL 03",
            "PARSIAL 04", "PARSIAL 05", "PARSIAL 06",
            "PARSIAL 07", "PARSIAL 08", "PARSIAL 09",
        ],
        "catatan": "Keyplan utama pembagian area lantai 2 (zona parsial 01–09).",
    },
    {
        "halaman": 2,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-02-01",
        "judul": "DENAH LANTAI 2 PARSIAL 1",
        "skala": "1 : 100",
        "cakupan_as": "As 1–3 (22400 mm) / As B–E (22400 mm)",
        "ruangan_terbaca": [
            "Tangga Darurat",
            "DBD",
            "Spoel Hoek",
            "Linen Kotor",
            "Janitor",
            "Toilet",
            "Shaft Plambing",
            "Dak Atap",
            "Gutter",
            "Ranap VIP",
            "Ranap KRIS",
            "R. Perawat",
            "R. Dokter",
            "C.U",
            "Nurse Station (NS)",
            "Koridor",
        ],
    },
    {
        "halaman": 3,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-02-02",
        "judul": "DENAH LANTAI 2 PARSIAL 2",
        "skala": "1 : 100",
        "cakupan_as": "As 1–3 (22400 mm) / As A–C' (18400 mm)",
        "ruangan_terbaca": [
            "Ranap VIP",
            "Ranap VVIP",
            "Ranap KRIS",
            "R. Perawat",
            "R. Dokter",
            "C.U",
            "Nurse Station (NS)",
            "Koridor",
            "Toilet kamar (tanpa label)",
        ],
    },
    {
        "halaman": 4,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-02-03",
        "judul": "DENAH LANTAI 2 PARSIAL 3",
        "skala": "1 : 100",
        "cakupan_as": "As 4–7 (21600 mm) / As B–E (22400 mm)",
        "ruangan_terbaca": [
            "Ranap KRIS",
            "Bordes",
            "Void",
            "Koridor",
            "Toilet kamar (tanpa label)",
        ],
    },
    {
        "halaman": 5,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-02-04",
        "judul": "DENAH LANTAI 2 PARSIAL 4",
        "skala": "1 : 100",
        "cakupan_as": "As 4–7 (21600 mm) / As A–C' (18400 mm)",
        "ruangan_terbaca": [
            "Ranap KRIS",
            "Koridor",
            "Toilet kamar (tanpa label)",
        ],
    },
    {
        "halaman": 6,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-02-05",
        "judul": "DENAH LANTAI 2 PARSIAL 5",
        "skala": "1 : 100",
        "cakupan_as": "As 7–10 (21600 mm) / As B–E (22400 mm)",
        "ruangan_terbaca": [
            "Bordes",
            "Void",
            "R. Tindakan",
            "R. Perawat",
            "Ka. Instalasi",
            "R. Dokter & Konsultasi",
            "Toilet",
            "Pantry",
            "R. Obat & Linen",
            "Nurse Station (NS)",
            "DBC",
            "Hall Lift",
            "Shaft",
            "R. Tunggu Keluarga",
            "Koridor",
        ],
    },
    {
        "halaman": 7,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-02-06",
        "judul": "DENAH LANTAI 2 PARSIAL 6",
        "skala": "1 : 100",
        "cakupan_as": "As 7–10 (21600 mm) / As A–C' (18400 mm)",
        "ruangan_terbaca": [
            "R. Tindakan",
            "Ka. Instalasi",
            "R. Dokter & Konsultasi",
            "Pantry",
            "R. Obat & Linen",
            "Nurse Station (NS)",
            "DBC",
            "Hall Lift",
            "R. Tunggu Keluarga",
            "Koridor",
            "Ranap KRIS (Stroke)",
            "Air Lock",
            "R. Isolasi",
            "Mushalla Wanita",
            "Mushalla Pria",
        ],
    },
    {
        "halaman": 8,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-02-07",
        "judul": "DENAH LANTAI 2 PARSIAL 7",
        "skala": "1 : 115",
        "cakupan_as": "As 10–14 (28800 mm) / As A–C' (18400 mm)",
        "ruangan_terbaca": [
            "R. Panel",
            "Tangga",
            "Nurse Station (NS)",
            "R. Petugas",
            "R. Tunggu Keluarga",
            "Void",
            "R. Konsultasi",
            "Rehab Medik",
            "Kanopi",
        ],
    },
    {
        "halaman": 9,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-02-08",
        "judul": "DENAH LANTAI 2 PARSIAL 8",
        "skala": "1 : 115",
        "cakupan_as": "As 10–14 (28800 mm) / As B–E (22400 mm)",
        "ruangan_terbaca": [
            "Toilet Wanita",
            "Toilet Pria",
            "Toilet Difabel",
            "Janitor",
            "R. Panel",
            "Tangga",
            "Nurse Station (NS)",
            "R. Petugas",
            "R. Konsultasi",
            "Rehab Medik",
            "Void",
            "R. Tunggu Keluarga",
            "Klinik 1",
            "Klinik 2",
            "Klinik 3",
            "Klinik 4",
            "Klinik 5",
            "R. Tunggu Klinik",
            "R. Ambil Sample",
            "Toilet",
            "R. Grossing",
            "R. Potong Beku",
        ],
    },
    {
        "halaman": 10,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-02-09",
        "judul": "DENAH LANTAI 2 PARSIAL 9",
        "skala": "1 : 115",
        "cakupan_as": "As 10–14 (28800 mm) / As E–I (24950 mm)",
        "ruangan_terbaca": [
            "Tangga",
            "R. Laktasi",
            "R. AHU Lab Cytotoxic",
            "R. Perbekalan",
            "Airlock 1",
            "Airlock 2",
            "Gowning",
            "Persiapan",
            "Pengambilan Obat",
            "HC Lab Cytotoxic",
            "Toilet Difabel",
            "Spoel Hoek",
            "R. Kemoterapi",
            "Nurse Station (NS)",
            "Ruang Tunggu",
            "R. Linen dan Alat",
            "R. Obat",
            "Ruang Alat",
            "R. Reagen",
            "Open Plan Laboratorium",
            "R. Ambil Sample",
            "Toilet",
            "R. Petugas",
            "R. Grossing",
            "R. Potong Beku",
        ],
    },
]


def get_page(page_number: int) -> dict | None:
    """Mengambil data halaman berdasarkan nomor halaman (1–10)."""
    for item in HALAMAN:
        if item["halaman"] == page_number:
            return item
    return None


def print_summary() -> None:
    """Menampilkan ringkasan metadata dan seluruh halaman Denah Lantai 2."""
    print(f"Judul   : {METADATA['judul_gambar']}")
    print(f"Sumber  : {METADATA['source_pdf']}")
    print(f"Halaman : {METADATA['jumlah_halaman']}")
    print("-" * 50)
    for p in HALAMAN:
        print(f"Hal. {p['halaman']:2d} | {p['judul']} | Skala {p['skala']} | {p['cakupan_as']}")


if __name__ == "__main__":
    print_summary()
