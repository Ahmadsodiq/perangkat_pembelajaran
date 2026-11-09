PRAGMA foreign_keys = ON;

-- =========================================================
-- Sprint 3.3 - Referensi Buku Wasis Basa Kelas 1
-- Menyimpan metadata/pemetaan saja, bukan isi penuh buku.
-- =========================================================

CREATE TABLE IF NOT EXISTS buku_referensi (
  id TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  subjudul TEXT,
  mata_pelajaran TEXT NOT NULL,
  jenis TEXT NOT NULL DEFAULT 'buku_paket'
    CHECK (jenis IN ('buku_paket','buku_guru','buku_pendamping','referensi_lain')),
  provinsi TEXT,
  kabupaten_kota TEXT,
  jenjang TEXT NOT NULL,
  kelas INTEGER NOT NULL CHECK (kelas BETWEEN 1 AND 12),
  fase TEXT,
  kurikulum TEXT,
  penerbit TEXT,
  penulis TEXT,
  isbn TEXT UNIQUE,
  tahun_terbit INTEGER,
  jumlah_halaman INTEGER CHECK (jumlah_halaman IS NULL OR jumlah_halaman > 0),
  sumber_metadata TEXT,
  sumber_url TEXT,
  keterangan TEXT,
  aktif INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_buku_mapel_kelas
ON buku_referensi(mata_pelajaran, kelas, aktif);

CREATE INDEX IF NOT EXISTS idx_buku_wilayah
ON buku_referensi(provinsi, kabupaten_kota, kelas, aktif);

CREATE TABLE IF NOT EXISTS materi_buku (
  id TEXT PRIMARY KEY,
  buku_id TEXT NOT NULL,
  semester INTEGER NOT NULL CHECK (semester IN (1,2)),
  urutan INTEGER NOT NULL CHECK (urutan > 0),
  wulangan TEXT NOT NULL,
  judul_materi TEXT NOT NULL,
  submateri TEXT,
  halaman_mulai INTEGER CHECK (halaman_mulai IS NULL OR halaman_mulai > 0),
  halaman_selesai INTEGER CHECK (halaman_selesai IS NULL OR halaman_selesai > 0),
  elemen TEXT,
  kata_kunci TEXT,
  catatan_guru TEXT,
  aktif INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (buku_id) REFERENCES buku_referensi(id) ON DELETE CASCADE,
  UNIQUE (buku_id, semester, urutan),
  CHECK (
    halaman_mulai IS NULL OR halaman_selesai IS NULL OR halaman_selesai >= halaman_mulai
  )
);

CREATE INDEX IF NOT EXISTS idx_materi_buku_semester
ON materi_buku(buku_id, semester, urutan);

CREATE INDEX IF NOT EXISTS idx_materi_buku_elemen
ON materi_buku(elemen, aktif);

CREATE TABLE IF NOT EXISTS materi_buku_cp (
  materi_buku_id TEXT NOT NULL,
  cp_mulok_id TEXT NOT NULL,
  prioritas INTEGER NOT NULL DEFAULT 1 CHECK (prioritas > 0),
  catatan TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (materi_buku_id, cp_mulok_id),
  FOREIGN KEY (materi_buku_id) REFERENCES materi_buku(id) ON DELETE CASCADE,
  FOREIGN KEY (cp_mulok_id) REFERENCES cp_muatan_lokal(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_materi_cp_cp
ON materi_buku_cp(cp_mulok_id, prioritas);

CREATE TABLE IF NOT EXISTS tujuan_materi_buku (
  id TEXT PRIMARY KEY,
  materi_buku_id TEXT NOT NULL,
  urutan INTEGER NOT NULL DEFAULT 1 CHECK (urutan > 0),
  tujuan TEXT NOT NULL,
  sumber TEXT NOT NULL DEFAULT 'pemetaan_guru',
  aktif INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (materi_buku_id) REFERENCES materi_buku(id) ON DELETE CASCADE,
  UNIQUE (materi_buku_id, urutan)
);

CREATE INDEX IF NOT EXISTS idx_tp_materi
ON tujuan_materi_buku(materi_buku_id, urutan, aktif);

CREATE TABLE IF NOT EXISTS kegiatan_buku (
  id TEXT PRIMARY KEY,
  materi_buku_id TEXT NOT NULL,
  jenis TEXT NOT NULL CHECK (
    jenis IN (
      'materi',
      'gladhen',
      'kagiyatan',
      'asesmen_formatif',
      'sumatif_wulangan',
      'sumatif_semester'
    )
  ),
  judul TEXT,
  halaman INTEGER CHECK (halaman IS NULL OR halaman > 0),
  keterangan TEXT,
  aktif INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (materi_buku_id) REFERENCES materi_buku(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_kegiatan_materi
ON kegiatan_buku(materi_buku_id, jenis, aktif);

-- =========================================================
-- Seed metadata Wasis Basa SD/MI Jilid 1
-- =========================================================

INSERT OR REPLACE INTO buku_referensi (
  id, judul, subjudul, mata_pelajaran, jenis,
  provinsi, kabupaten_kota, jenjang, kelas, fase, kurikulum,
  penerbit, penulis, isbn, tahun_terbit, jumlah_halaman,
  sumber_metadata, sumber_url, keterangan, aktif
) VALUES (
  'buku-wasis-basa-1',
  'Wasis Basa',
  'Muatan Lokal Jawa Timur SD/MI Jilid 1',
  'Bahasa Jawa',
  'buku_paket',
  'Jawa Timur',
  NULL,
  'SD/MI',
  1,
  'A',
  'Kurikulum Merdeka',
  'Penerbit Erlangga',
  'Tresno Sukendro, dkk.',
  '9786231800695',
  2023,
  128,
  'Metadata katalog/penjualan buku',
  NULL,
  'Referensi utama Bahasa Jawa Kelas 1. Database hanya menyimpan metadata, pemetaan materi, halaman, elemen, dan relasi CP; bukan salinan isi buku.',
  1
);

-- Tidak melakukan seed wulangan/materi karena daftar isi aktual belum diberikan.
-- Isi materi_buku setelah daftar isi buku Wasis Basa milik sekolah dipetakan.
