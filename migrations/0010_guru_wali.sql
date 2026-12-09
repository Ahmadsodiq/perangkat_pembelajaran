-- 0010: Administrasi Guru & Wali Kelas (diambil dari Teacher Admin Pro).
-- Data guru lengkap di tabel users; penugasan wali, catatan wali /
-- bimbingan, dan kunjungan rumah di tabel baru. Absensi/nilai/jurnal
-- TIDAK dibawa ke aplikasi ini (tidak ada data siswa/nilai di sini).

ALTER TABLE users ADD COLUMN nip TEXT;
ALTER TABLE users ADD COLUMN mapel TEXT;
ALTER TABLE users ADD COLUMN jabatan TEXT DEFAULT 'Guru Mapel';
ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'Aktif';
ALTER TABLE users ADD COLUMN telepon TEXT;

CREATE TABLE IF NOT EXISTS wali_kelas (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kelas TEXT NOT NULL,
  tahun_ajaran TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, kelas, tahun_ajaran)
);

CREATE TABLE IF NOT EXISTS catatan_wali (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  siswa_nama TEXT NOT NULL,
  kelas TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  kategori TEXT NOT NULL DEFAULT 'Akademik',
  isi TEXT NOT NULL,
  tindak_lanjut TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS kunjungan_rumah (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  siswa_nama TEXT NOT NULL,
  kelas TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  hasil TEXT NOT NULL,
  tindak_lanjut TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_wali_user ON wali_kelas(user_id);
CREATE INDEX IF NOT EXISTS idx_catatan_user ON catatan_wali(user_id, tanggal);
CREATE INDEX IF NOT EXISTS idx_kunjungan_user ON kunjungan_rumah(user_id, tanggal);
