-- 0011: Akademik — Data Siswa, Absensi, Nilai, Jurnal Mengajar.
-- Lanjutan dari Teacher Admin Pro. Nilai direkap per siswa per mapel
-- (rata-rata tiap jenis + rata-rata akhir) supaya bisa langsung
-- disalin untuk rapor.
-- Data siswa/nilai/absen/jurnal adalah milik guru yang login (user_id);
-- guru lain tidak bisa melihatnya.

CREATE TABLE IF NOT EXISTS siswa (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nis TEXT NOT NULL,
  nama TEXT NOT NULL,
  jk TEXT NOT NULL DEFAULT 'L',
  kelas TEXT NOT NULL,
  tahun_ajaran TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, nis, tahun_ajaran)
);

CREATE TABLE IF NOT EXISTS absensi (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  siswa_id TEXT NOT NULL REFERENCES siswa(id) ON DELETE CASCADE,
  siswa_nama TEXT NOT NULL,
  kelas TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  bulan INTEGER NOT NULL,
  status TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, siswa_id, tanggal)
);

CREATE TABLE IF NOT EXISTS nilai (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  siswa_id TEXT NOT NULL REFERENCES siswa(id) ON DELETE CASCADE,
  siswa_nama TEXT NOT NULL,
  kelas TEXT NOT NULL,
  mapel TEXT NOT NULL,
  jenis_nilai TEXT NOT NULL,
  skor INTEGER NOT NULL,
  tanggal TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS jurnal (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  kelas TEXT NOT NULL,
  materi TEXT NOT NULL,
  tujuan TEXT,
  kegiatan TEXT,
  catatan TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_siswa_user ON siswa(user_id, kelas);
CREATE INDEX IF NOT EXISTS idx_absensi_user ON absensi(user_id, kelas, tanggal);
CREATE INDEX IF NOT EXISTS idx_nilai_user ON nilai(user_id, kelas, mapel);
CREATE INDEX IF NOT EXISTS idx_jurnal_user ON jurnal(user_id, tanggal);
