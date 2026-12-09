-- 0009: kolom untuk reset password oleh super admin.
-- password_changed_at = waktu (detik epoch) terakhir password diubah.
-- Token yang dibuat SEBELUM waktu ini langsung ditolak di auth(),
-- jadi setelah admin mereset password, sesi lama guru itu mati.
-- Nilai 0 = tidak pernah direset, token lama tetap berlaku.
ALTER TABLE users ADD COLUMN password_changed_at INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
