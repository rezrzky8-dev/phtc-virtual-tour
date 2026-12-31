"""
Data Denah Lantai Atap Dak
Sumber: SD-WK-RS-ARA-02-04-DENAH LANTAI ATAP DAK (3) (2)_2.pdf
Proyek: Bangunan PHTC - Kementerian Kesehatan Republik Indonesia
"""

METADATA = {
    "source_pdf": "SD-WK-RS-ARA-02-04-DENAH LANTAI ATAP DAK (3) (2)_2.pdf",
    "judul_gambar": "DENAH LANTAI DAK",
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
    "jumlah_halaman": 1,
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
}

HALAMAN = [
    {
        "halaman": 1,
        "kode_gambar": "ARA",
        "nomor_gambar": "SD-WK-RSUD-ARA-02-04",
        "judul": "DENAH LANTAI DAK (KESELURUHAN)",
        "skala": "1 : 350",
        "cakupan_as": "As 1–14 / As A–I",
        "area_terbaca": [
            "Dak Atap",
            "Kanopi",
            "Tangga Kebakaran",
            "R. RO",
            "Ruang Ducting",
            "R. Panel",
        ],
        "catatan": "File PDF ini hanya terdiri dari 1 halaman denah keseluruhan tanpa halaman parsial.",
    },
]


def get_page(page_number: int) -> dict | None:
    """Mengambil data halaman berdasarkan nomor halaman (1)."""
    for item in HALAMAN:
        if item["halaman"] == page_number:
            return item
    return None


def print_summary() -> None:
    """Menampilkan ringkasan metadata dan isi Denah Lantai Atap Dak."""
    print(f"Judul   : {METADATA['judul_gambar']}")
    print(f"Sumber  : {METADATA['source_pdf']}")
    print(f"Halaman : {METADATA['jumlah_halaman']}")
    print("-" * 50)
    for p in HALAMAN:
        print(f"Hal. {p['halaman']:2d} | {p['judul']} | Skala {p['skala']} | {p['cakupan_as']}")


if __name__ == "__main__":
    print_summary()
