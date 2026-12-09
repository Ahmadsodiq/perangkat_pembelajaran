-- 0008: indeks untuk pemeriksaan kuota AI per menit (baru di index.ts perbaikan).
-- Tanpa indeks ini, hitung COUNT per menit di ai_usage akan memindai seluruh tabel.
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_created
ON ai_usage(user_id, created_at);
