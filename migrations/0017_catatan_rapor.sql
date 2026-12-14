-- 0017: catatan rapor per siswa (tab Catatan Siswa di menu Rapor).
-- Catatan bisa dibuatkan AI (Groq) dari ringkasan nilai dan
-- kehadiran, lalu diubah guru sebelum disimpan di sini.
-- Jalankan di D1 Console TANPA baris komentar ini (tempel SQL bersihnya saja).
CREATE TABLE IF NOT EXISTS catatan_rapor (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  siswa_id TEXT NOT NULL REFERENCES siswa(id) ON DELETE CASCADE,
  kelas TEXT NOT NULL,
  semester TEXT NOT NULL,
  tahun_ajaran TEXT NOT NULL,
  catatan TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, siswa_id, semester, tahun_ajaran)
);
CREATE INDEX IF NOT EXISTS idx_catatan_rapor_user ON catatan_rapor(user_id, kelas, semester, tahun_ajaran);
