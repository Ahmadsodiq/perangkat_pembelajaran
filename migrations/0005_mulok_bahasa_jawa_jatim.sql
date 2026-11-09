PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS muatan_lokal (
 id TEXT PRIMARY KEY,nama TEXT NOT NULL,provinsi TEXT NOT NULL,kabupaten_kota TEXT,bahasa TEXT NOT NULL,jenjang TEXT NOT NULL,fase TEXT NOT NULL,kelas INTEGER NOT NULL,alokasi_menit_minggu INTEGER,regulasi TEXT,sumber_url TEXT,versi TEXT,aktif INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_mulok_region ON muatan_lokal(provinsi,kabupaten_kota,fase,kelas,aktif);
CREATE TABLE IF NOT EXISTS cp_muatan_lokal (
 id TEXT PRIMARY KEY,muatan_lokal_id TEXT NOT NULL,elemen TEXT NOT NULL,capaian TEXT NOT NULL,sumber TEXT,sumber_url TEXT,versi TEXT,aktif INTEGER NOT NULL DEFAULT 1,FOREIGN KEY(muatan_lokal_id) REFERENCES muatan_lokal(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_cp_mulok ON cp_muatan_lokal(muatan_lokal_id,aktif);

-- Profil generik Jawa Timur. CP berikut bersumber dari dokumen CP Bahasa Daerah Jatim 2022.
INSERT OR REPLACE INTO muatan_lokal VALUES('mulok-jatim-bj-fa','Bahasa Jawa','Jawa Timur',NULL,'Bahasa Jawa','SD/MI','A',1,NULL,'CP Bahasa Daerah Provinsi Jawa Timur (2022)','https://www.slideshare.net/slideshow/cpbdaerahjatimpdf/265297216','2022',1);

-- Profil Surabaya memiliki landasan hukum daerah yang lebih baru dan eksplisit untuk SD/MI.
INSERT OR REPLACE INTO muatan_lokal VALUES('mulok-surabaya-bj-fa','Bahasa Jawa','Jawa Timur','Kota Surabaya','Bahasa Jawa','SD/MI','A',1,70,'Peraturan Wali Kota Surabaya Nomor 17 Tahun 2025','https://jdih.surabaya.go.id/uploads/peraturan/2025perwali3578017.pdf','2025',1);

DELETE FROM cp_muatan_lokal WHERE id LIKE 'cp-mulok-bj-fa-%';
INSERT INTO cp_muatan_lokal(id,muatan_lokal_id,elemen,capaian,sumber,sumber_url,versi,aktif) VALUES
('cp-mulok-bj-fa-menyimak','mulok-jatim-bj-fa','Menyimak','Peserta didik mampu bersikap menjadi penyimak bunyi huruf, suku kata, dan kata tentang nama-nama anggota tubuh dan kata kerja dalam ragam bahasa ngoko dan krama/onḍhâgghâ bhâsa. Peserta didik mampu memahami pesan lisan dan informasi dari media audio, teks aural pada jenis dongeng/dhungngèng, tembang dolanan/kèjhung èn-maènan, instruksi lisan, dan percakapan yang berkaitan dengan tujuan berkomunikasi tentang diri sendiri dan lingkungan terdekat.','CP Bahasa Daerah Provinsi Jawa Timur 2022','https://www.slideshare.net/slideshow/cpbdaerahjatimpdf/265297216','2022',1),
('cp-mulok-bj-fa-membaca','mulok-jatim-bj-fa','Membaca dan Memirsa','Peserta didik mampu bersikap menjadi pembaca dan pemirsa yang menunjukkan minat terhadap teks dongeng/dhungngèng dan tembang dolanan/laghu èn-maènan yang dibaca atau dipirsa. Peserta didik mampu membaca kata-kata yang dikenalinya sehari-hari dengan fasih serta memahami informasi tentang diri sendiri dan lingkungan terdekat pada teks deskripsi imajinatif dan puisi anak sederhana.','CP Bahasa Daerah Provinsi Jawa Timur 2022','https://www.slideshare.net/slideshow/cpbdaerahjatimpdf/265297216','2022',1),
('cp-mulok-bj-fa-berbicara','mulok-jatim-bj-fa','Berbicara dan Mempresentasikan','Peserta didik mampu berbicara dengan santun menggunakan ragam bahasa yang sesuai, merespons percakapan sederhana, serta mengungkapkan gagasan tentang diri sendiri dan lingkungan terdekat secara lisan.','CP Bahasa Daerah Provinsi Jawa Timur 2022','https://www.slideshare.net/slideshow/cpbdaerahjatimpdf/265297216','2022',1),
('cp-mulok-bj-fa-menulis','mulok-jatim-bj-fa','Menulis','Peserta didik mampu menunjukkan keterampilan menulis permulaan menggunakan huruf latin untuk kata dan kalimat sederhana dalam bahasa daerah yang berkaitan dengan diri sendiri dan lingkungan terdekat.','CP Bahasa Daerah Provinsi Jawa Timur 2022','https://www.slideshare.net/slideshow/cpbdaerahjatimpdf/265297216','2022',1);

-- Surabaya mewarisi CP generik sampai Keputusan Kepala Dinas setempat dimasukkan sebagai sumber CP spesifik.
INSERT INTO cp_muatan_lokal SELECT
 replace(id,'cp-mulok-bj-fa-','cp-mulok-surabaya-bj-fa-'),'mulok-surabaya-bj-fa',elemen,capaian,
 'Perwali Surabaya 17/2025 + CP Bahasa Daerah Jatim 2022',
 'https://jdih.surabaya.go.id/uploads/peraturan/2025perwali3578017.pdf','2025',aktif
FROM cp_muatan_lokal WHERE muatan_lokal_id='mulok-jatim-bj-fa';
