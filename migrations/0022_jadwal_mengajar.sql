CREATE TABLE IF NOT EXISTS jadwal_mengajar (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  hari TEXT NOT NULL,
  jam_mulai TEXT NOT NULL,
  jam_selesai TEXT NOT NULL,
  mapel TEXT NOT NULL,
  kelas TEXT NOT NULL,
  keterangan TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_jadwal_user ON jadwal_mengajar(user_id, hari, jam_mulai);
