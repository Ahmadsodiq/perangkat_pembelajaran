-- 0012: hari libur untuk grid absensi bulanan.
-- Guru menandai tanggal libur (klik kepala kolom tanggal, atau tombol
-- "Tandai Minggu Libur"). Tanggal libur tidak bisa diisi absen dan
-- tidak ikut dihitung di rekap absensi.
-- Jalankan di D1 Console TANPA baris komentar ini (tempel SQL bersihnya saja).
CREATE TABLE IF NOT EXISTS hari_libur (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  keterangan TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, tanggal)
);
CREATE INDEX IF NOT EXISTS idx_hari_libur_user ON hari_libur(user_id, tanggal);
