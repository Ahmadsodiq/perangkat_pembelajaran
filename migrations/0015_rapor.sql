-- 0015: pengaturan katrol nilai rapor.
-- Bobot Nilai Harian : Nilai SAS dan batas Nilai MIN - Nilai MAX
-- ditulis manual oleh guru di menu Rapor, lalu disimpan di sini
-- supaya tidak perlu menulis ulang setiap membuka menu Rapor.
-- Bawaannya: bobot 60:40, MIN 75, MAX 95.
-- Jalankan di D1 Console TANPA baris komentar ini (tempel SQL bersihnya saja).
CREATE TABLE IF NOT EXISTS rapor_pengaturan (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  bobot_harian INTEGER NOT NULL DEFAULT 60,
  bobot_sas INTEGER NOT NULL DEFAULT 40,
  nilai_min INTEGER NOT NULL DEFAULT 75,
  nilai_max INTEGER NOT NULL DEFAULT 95,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
