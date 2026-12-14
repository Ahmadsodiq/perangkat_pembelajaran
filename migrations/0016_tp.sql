-- 0016: Tujuan Pembelajaran (TP) dan ketercapaiannya, untuk menu
-- Rapor tab Input TP dan Ekspor Nilai Rapor (format impor e-Rapor).
-- Kode TP dibuat dari tingkat+semester+nomor, misalnya TP.111.
-- Ketercapaian per siswa per TP berisi T atau R.
-- Jalankan di D1 Console TANPA baris komentar ini (tempel SQL bersihnya saja).
CREATE TABLE IF NOT EXISTS tp (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mapel TEXT NOT NULL,
  tingkat INTEGER NOT NULL DEFAULT 1,
  fase TEXT NOT NULL DEFAULT 'A',
  semester INTEGER NOT NULL DEFAULT 1,
  nomor INTEGER NOT NULL DEFAULT 1,
  teks TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, mapel, tingkat, semester, nomor)
);
CREATE INDEX IF NOT EXISTS idx_tp_user ON tp(user_id, mapel, tingkat, semester, nomor);
CREATE TABLE IF NOT EXISTS tp_ketercapaian (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  siswa_id TEXT NOT NULL REFERENCES siswa(id) ON DELETE CASCADE,
  tp_id TEXT NOT NULL REFERENCES tp(id) ON DELETE CASCADE,
  kelas TEXT NOT NULL,
  tahun_ajaran TEXT NOT NULL,
  nilai TEXT NOT NULL DEFAULT 'T',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, siswa_id, tp_id, tahun_ajaran)
);
CREATE INDEX IF NOT EXISTS idx_tp_ket_user ON tp_ketercapaian(user_id, kelas, tahun_ajaran);
