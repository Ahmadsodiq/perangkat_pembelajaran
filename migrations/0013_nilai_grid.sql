-- 0013: grid nilai + semester ganjil/genap.
-- Input Nilai jadi tabel seperti absensi: kolom Harian 1-8, PR 1-4,
-- Tugas 1-4, Projek 1-2, Portofolio 1-2, Sumatif 1-4, STS, SAS.
-- Satu sel = (siswa, mapel, jenis, urutan, semester, tahun_ajaran).
-- Semester ganjil = Juli-Desember, genap = Januari-Juni.
-- Nilai lama otomatis diberi semester + tahun ajaran dari tanggalnya,
-- jadi tetap ikut dihitung di rekap semester yang sesuai.
-- Jalankan di D1 Console TANPA baris komentar ini (tempel SQL bersihnya saja).
-- Kalau muncul "duplicate column name", kolom itu sudah ada — lanjutkan saja.
ALTER TABLE nilai ADD COLUMN urutan INTEGER;
ALTER TABLE nilai ADD COLUMN semester TEXT;
ALTER TABLE nilai ADD COLUMN tahun_ajaran TEXT;
UPDATE nilai SET semester = CASE WHEN CAST(substr(tanggal,6,2) AS INTEGER) >= 7 THEN 'ganjil' ELSE 'genap' END WHERE semester IS NULL;
UPDATE nilai SET tahun_ajaran = CASE WHEN CAST(substr(tanggal,6,2) AS INTEGER) >= 7 THEN substr(tanggal,1,4) || '/' || (CAST(substr(tanggal,1,4) AS INTEGER) + 1) ELSE (CAST(substr(tanggal,1,4) AS INTEGER) - 1) || '/' || substr(tanggal,1,4) END WHERE tahun_ajaran IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_nilai_grid ON nilai(user_id, siswa_id, mapel, jenis_nilai, urutan, semester, tahun_ajaran) WHERE urutan IS NOT NULL;
