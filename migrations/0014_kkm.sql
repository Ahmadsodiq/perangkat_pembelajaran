-- 0014: KKM per mata pelajaran (penanda ketuntasan).
-- Guru mengatur KKM tiap mapel di menu Nilai; nilai di bawah KKM
-- ditandai merah di grid, dan rekap menunjukkan Tuntas/Belum Tuntas.
-- Kalau belum diatur, KKM bawaannya 75.
-- Jalankan di D1 Console TANPA baris komentar ini (tempel SQL bersihnya saja).
CREATE TABLE IF NOT EXISTS kkm_mapel (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mapel TEXT NOT NULL,
  kkm INTEGER NOT NULL DEFAULT 75,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, mapel)
);
