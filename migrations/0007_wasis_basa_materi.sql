PRAGMA foreign_keys = ON;

-- Wasis Basa Kelas 1: pemetaan berdasarkan daftar isi yang diberikan pengguna.
-- Tidak menyalin isi materi/soal buku.

DELETE FROM kegiatan_buku WHERE materi_buku_id LIKE 'wb1-%';
DELETE FROM materi_buku_cp WHERE materi_buku_id LIKE 'wb1-%';
DELETE FROM tujuan_materi_buku WHERE materi_buku_id LIKE 'wb1-%';
DELETE FROM materi_buku WHERE id LIKE 'wb1-%';

-- Semester 1
INSERT INTO materi_buku(id,buku_id,semester,urutan,wulangan,judul_materi,halaman_mulai,halaman_selesai,elemen,kata_kunci,catatan_guru) VALUES
('wb1-s1-w1-a','buku-wasis-basa-1',1,1,'Wulangan 1: Dongeng Fabel','Nyemak Wacan Crita Kewan',2,5,'Menyimak','dongeng fabel, crita kewan','Pemetaan dari daftar isi'),
('wb1-s1-w1-b','buku-wasis-basa-1',1,2,'Wulangan 1: Dongeng Fabel','Ngenal Aksara (Huruf), Wanda (Suku Kata), Tembung (Kata), lan Ukara (Kalimat)',6,9,'Membaca dan Memirsa','aksara, wanda, tembung, ukara','Pemetaan dari daftar isi'),
('wb1-s1-w1-c','buku-wasis-basa-1',1,3,'Wulangan 1: Dongeng Fabel','Aksara Swara lan Aksara Sigeg',10,11,'Membaca dan Memirsa','aksara swara, aksara sigeg','Pemetaan dari daftar isi'),
('wb1-s1-w1-d','buku-wasis-basa-1',1,4,'Wulangan 1: Dongeng Fabel','Perangane Awak',12,16,'Berbicara dan Mempresentasikan','perangane awak, anggota tubuh','Pemetaan awal; elemen dapat disesuaikan guru'),
('wb1-s1-w2-a','buku-wasis-basa-1',1,5,'Wulangan 2: Tembang Dolanan','Maca lan Nyemak Tembang Dolanan',26,27,'Menyimak','tembang dolanan, maca, nyemak','Pemetaan awal; juga terkait membaca'),
('wb1-s1-w2-b','buku-wasis-basa-1',1,6,'Wulangan 2: Tembang Dolanan','Nglagokake lan Negesi Tembung-Tembung Angel ing Tembang Dolanan',28,29,'Berbicara dan Mempresentasikan','nglagokake, teges tembung, tembang dolanan','Pemetaan dari daftar isi'),
('wb1-s1-w2-c','buku-wasis-basa-1',1,7,'Wulangan 2: Tembang Dolanan','Ngunekake (Mengeja) Jenenge Awak',30,32,'Berbicara dan Mempresentasikan','mengeja, jeneng','Pemetaan awal'),
('wb1-s1-w3-a','buku-wasis-basa-1',1,8,'Wulangan 3: Teks Imajinatif lan Puisi Anak','Maca Teks Imajinatif',40,41,'Membaca dan Memirsa','teks imajinatif','Pemetaan dari daftar isi'),
('wb1-s1-w3-b','buku-wasis-basa-1',1,9,'Wulangan 3: Teks Imajinatif lan Puisi Anak','Maca Geguritan (Puisi)',42,43,'Membaca dan Memirsa','geguritan, puisi anak','Pemetaan dari daftar isi'),
('wb1-s1-w3-c','buku-wasis-basa-1',1,10,'Wulangan 3: Teks Imajinatif lan Puisi Anak','Nyemak Gambar lan Ngrungokake Pengucape Tembung',44,45,'Menyimak','gambar, pangucap, tembung','Pemetaan dari daftar isi');

-- Semester 2
INSERT INTO materi_buku(id,buku_id,semester,urutan,wulangan,judul_materi,halaman_mulai,halaman_selesai,elemen,kata_kunci,catatan_guru) VALUES
('wb1-s2-w4-a','buku-wasis-basa-1',2,1,'Wulangan 4: Unggah-Ungguh Basa','Micara kanthi Unggah-Ungguh Basa kang Becik',60,62,'Berbicara dan Mempresentasikan','unggah-ungguh basa, micara','Pemetaan dari daftar isi'),
('wb1-s2-w4-b','buku-wasis-basa-1',2,2,'Wulangan 4: Unggah-Ungguh Basa','Pacelathon mawa Basa Krama',63,67,'Berbicara dan Mempresentasikan','pacelathon, basa krama','Pemetaan dari daftar isi'),
('wb1-s2-w5-a','buku-wasis-basa-1',2,3,'Wulangan 5: Teks Narasi','Nyemak Isi Teks Narasi',76,80,'Menyimak','teks narasi, nyemak','Pemetaan dari daftar isi'),
('wb1-s2-w5-b','buku-wasis-basa-1',2,4,'Wulangan 5: Teks Narasi','Nyritakake Isi Teks Narasi nganggo Basane Dhewe',81,81,'Berbicara dan Mempresentasikan','nyritakake, narasi','Pemetaan dari daftar isi'),
('wb1-s2-w5-c','buku-wasis-basa-1',2,5,'Wulangan 5: Teks Narasi','Micara kang Becik karo Anggota Kulawarga lan Wong Sing Tuwa',82,83,'Berbicara dan Mempresentasikan','kulawarga, wong tuwa, unggah-ungguh','Pemetaan dari daftar isi'),
('wb1-s2-w5-d','buku-wasis-basa-1',2,6,'Wulangan 5: Teks Narasi','Nyritakake Kahanan nganggo Basa Krama',84,85,'Berbicara dan Mempresentasikan','basa krama, nyritakake kahanan','Pemetaan dari daftar isi'),
('wb1-s2-w6-a','buku-wasis-basa-1',2,7,'Wulangan 6: Menulis Permulaan','Nulis Permulaan',94,95,'Menulis','nulis permulaan','Pemetaan dari daftar isi'),
('wb1-s2-w6-b','buku-wasis-basa-1',2,8,'Wulangan 6: Menulis Permulaan','Maca lan Nulis Teks Dheskripsi',96,98,'Menulis','teks dheskripsi, maca, nulis','Pemetaan awal; juga terkait membaca'),
('wb1-s2-w6-c','buku-wasis-basa-1',2,9,'Wulangan 6: Menulis Permulaan','Maca lan Nulis Pengalaman Pribadi',99,99,'Menulis','pengalaman pribadi, maca, nulis','Pemetaan awal; juga terkait membaca'),
('wb1-s2-w6-d','buku-wasis-basa-1',2,10,'Wulangan 6: Menulis Permulaan','Tata Tulis Basa Baku ing Basa Jawa',100,101,'Menulis','tata tulis, basa baku','Pemetaan dari daftar isi');

-- Relasi materi -> CP Mulok Jawa Timur berdasarkan elemen dominan
INSERT OR IGNORE INTO materi_buku_cp(materi_buku_id,cp_mulok_id,prioritas,catatan)
SELECT id,
 CASE elemen
  WHEN 'Menyimak' THEN 'cp-mulok-bj-fa-menyimak'
  WHEN 'Membaca dan Memirsa' THEN 'cp-mulok-bj-fa-membaca'
  WHEN 'Berbicara dan Mempresentasikan' THEN 'cp-mulok-bj-fa-berbicara'
  WHEN 'Menulis' THEN 'cp-mulok-bj-fa-menulis'
 END,
 1,'Pemetaan elemen dominan berdasarkan judul materi pada daftar isi'
FROM materi_buku WHERE id LIKE 'wb1-%';

-- Kegiatan/evaluasi per Wulangan. Ditautkan ke materi pertama tiap wulangan sebagai anchor metadata.
INSERT INTO kegiatan_buku(id,materi_buku_id,jenis,judul,halaman,keterangan) VALUES
('wb1-keg-w1','wb1-s1-w1-a','kagiyatan','Kagiyatan Wulangan 1',17,'Referensi halaman saja'),
('wb1-sum-w1','wb1-s1-w1-a','sumatif_wulangan','Tes Sumatif Wulangan 1',18,'Referensi halaman saja'),
('wb1-akm-w1','wb1-s1-w1-a','asesmen_formatif','AKM Wulangan 1',21,'Referensi halaman saja'),
('wb1-hots-w1','wb1-s1-w1-a','asesmen_formatif','Soal HOTS Wulangan 1',24,'Referensi halaman saja'),
('wb1-keg-w2','wb1-s1-w2-a','kagiyatan','Kagiyatan Wulangan 2',33,'Referensi halaman saja'),
('wb1-sum-w2','wb1-s1-w2-a','sumatif_wulangan','Tes Sumatif Wulangan 2',34,'Referensi halaman saja'),
('wb1-akm-w2','wb1-s1-w2-a','asesmen_formatif','AKM Wulangan 2',37,'Referensi halaman saja'),
('wb1-hots-w2','wb1-s1-w2-a','asesmen_formatif','Soal HOTS Wulangan 2',38,'Referensi halaman saja'),
('wb1-keg-w3','wb1-s1-w3-a','kagiyatan','Kagiyatan Wulangan 3',46,'Referensi halaman saja'),
('wb1-sum-w3','wb1-s1-w3-a','sumatif_wulangan','Tes Sumatif Wulangan 3',47,'Referensi halaman saja'),
('wb1-akm-w3','wb1-s1-w3-a','asesmen_formatif','AKM Wulangan 3',50,'Referensi halaman saja'),
('wb1-hots-w3','wb1-s1-w3-a','asesmen_formatif','Soal HOTS Wulangan 3',52,'Referensi halaman saja'),
('wb1-sem1','wb1-s1-w3-a','sumatif_semester','Tes Sumatif Semester 1 (Ganjil)',53,'Referensi halaman saja'),
('wb1-keg-w4','wb1-s2-w4-a','kagiyatan','Kagiyatan Wulangan 4',68,'Referensi halaman saja'),
('wb1-sum-w4','wb1-s2-w4-a','sumatif_wulangan','Tes Sumatif Wulangan 4',69,'Referensi halaman saja'),
('wb1-akm-w4','wb1-s2-w4-a','asesmen_formatif','AKM Wulangan 4',73,'Referensi halaman saja'),
('wb1-hots-w4','wb1-s2-w4-a','asesmen_formatif','Soal HOTS Wulangan 4',74,'Referensi halaman saja'),
('wb1-keg-w5','wb1-s2-w5-a','kagiyatan','Kagiyatan Wulangan 5',86,'Referensi halaman saja'),
('wb1-sum-w5','wb1-s2-w5-a','sumatif_wulangan','Tes Sumatif Wulangan 5',87,'Referensi halaman saja'),
('wb1-akm-w5','wb1-s2-w5-a','asesmen_formatif','AKM Wulangan 5',90,'Referensi halaman saja'),
('wb1-hots-w5','wb1-s2-w5-a','asesmen_formatif','Soal HOTS Wulangan 5',92,'Referensi halaman saja'),
('wb1-keg-w6','wb1-s2-w6-a','kagiyatan','Kagiyatan Wulangan 6',102,'Referensi halaman saja'),
('wb1-sum-w6','wb1-s2-w6-a','sumatif_wulangan','Tes Sumatif Wulangan 6',103,'Referensi halaman saja'),
('wb1-akm-w6','wb1-s2-w6-a','asesmen_formatif','AKM Wulangan 6',106,'Referensi halaman saja'),
('wb1-hots-w6','wb1-s2-w6-a','asesmen_formatif','Soal HOTS Wulangan 6',108,'Referensi halaman saja'),
('wb1-sem2','wb1-s2-w6-a','sumatif_semester','Tes Sumatif Semester 2 (Genap)',109,'Referensi halaman saja');
