CREATE TABLE IF NOT EXISTS program_pembelajaran (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  mapel TEXT NOT NULL,
  semester INTEGER NOT NULL DEFAULT 1,
  tahun_ajaran TEXT NOT NULL,
  tp_teks TEXT,
  materi TEXT NOT NULL,
  alokasi_jp INTEGER NOT NULL DEFAULT 2,
  bulan TEXT,
  pertemuan INTEGER,
  keterangan TEXT,
  urutan INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_program_user ON program_pembelajaran(user_id, mapel, semester, tahun_ajaran, urutan);
