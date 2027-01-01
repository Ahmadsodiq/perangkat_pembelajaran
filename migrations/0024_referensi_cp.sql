CREATE TABLE IF NOT EXISTS referensi_cp (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  judul TEXT NOT NULL,
  isi TEXT NOT NULL,
  aktif INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_referensi_cp_user ON referensi_cp(user_id, aktif);
