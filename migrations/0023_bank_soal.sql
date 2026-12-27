CREATE TABLE IF NOT EXISTS bank_soal (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  mapel TEXT NOT NULL,
  semester INTEGER NOT NULL DEFAULT 1,
  tp_teks TEXT,
  jenis_soal TEXT NOT NULL DEFAULT 'pilihan_ganda',
  pertanyaan TEXT NOT NULL,
  pilihan_a TEXT,
  pilihan_b TEXT,
  pilihan_c TEXT,
  kunci TEXT,
  pembahasan TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_bank_soal_user ON bank_soal(user_id, mapel, semester);
