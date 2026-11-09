-- =========================================================
-- 0003_cp_fase_a.sql
-- Seed Capaian Pembelajaran Fase A
-- Kelas 1-2 SD/MI
-- =========================================================

DELETE FROM capaian_pembelajaran
WHERE id LIKE 'cp-fa-%';


-- =========================================================
-- MATA PELAJARAN
-- =========================================================

INSERT OR IGNORE INTO mata_pelajaran
(
    id,
    kode,
    nama,
    kelas,
    fase,
    aktif
)
VALUES
(
    'bi-1',
    'BIN',
    'Bahasa Indonesia',
    1,
    'A',
    1
),
(
    'pp-1',
    'PP',
    'Pendidikan Pancasila',
    1,
    'A',
    1
),
(
    'mat-1',
    'MAT',
    'Matematika',
    1,
    'A',
    1
);


-- =========================================================
-- BAHASA INDONESIA
-- =========================================================

INSERT INTO capaian_pembelajaran
(
    id,
    mata_pelajaran_id,
    fase,
    elemen,
    cp,
    sumber,
    sumber_url,
    versi,
    aktif
)
VALUES

(
    'cp-fa-bin-menyimak',
    'bi-1',
    'A',
    'Menyimak',

    'Memahami informasi dari teks nonsastra berbentuk teks aural (teks yang dibacakan dan/atau didengarkan) berupa percakapan yang berkaitan dengan diri, keluarga, dan/atau lingkungan sekitar; dan memahami pesan teks sastra berbentuk teks aural.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
),

(
    'cp-fa-bin-membaca',
    'bi-1',
    'A',
    'Membaca dan Memirsa',

    'Membaca kata-kata sederhana dengan fasih dari bacaan dan/atau tayangan yang dipirsa tentang diri, keluarga, kesehatan, dan/atau lingkungan sekitar; dan memahami isi bacaan dan/atau tayangan yang dipirsa tentang diri, keluarga, kesehatan, dan/atau lingkungan sekitar.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
),

(
    'cp-fa-bin-berbicara',
    'bi-1',
    'A',
    'Berbicara dan Mempresentasikan',

    'Merespons dengan bertanya tentang sesuatu, menjawab, dan menanggapi komentar orang lain dengan baik dan santun dalam suatu percakapan tentang diri, keluarga, kesehatan, dan/atau lingkungan sekitar; mengungkapkan perasaan dan gagasan secara lisan dengan atau tanpa bantuan gambar; dan menceritakan kembali isi berbagai tipe teks yang dibaca, dipirsa, atau didengar tentang diri, keluarga, kesehatan, dan/atau lingkungan sekitar.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
),

(
    'cp-fa-bin-menulis',
    'bi-1',
    'A',
    'Menulis',

    'Menulis permulaan dengan benar di atas kertas dan/atau melalui media digital; mengembangkan tulisan tangan yang semakin baik; dan menulis berbagai tipe teks sederhana tentang diri, keluarga, dan/atau lingkungan sekitar dengan beberapa kalimat sederhana.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
);


-- =========================================================
-- PENDIDIKAN PANCASILA
-- =========================================================

INSERT INTO capaian_pembelajaran
(
    id,
    mata_pelajaran_id,
    fase,
    elemen,
    cp,
    sumber,
    sumber_url,
    versi,
    aktif
)
VALUES

(
    'cp-fa-pp-pancasila',
    'pp-1',
    'A',
    'Pancasila',

    'Mengenal bendera negara, lagu kebangsaan, simbol dan sila-sila Pancasila dalam lambang negara Garuda Pancasila dan simbol Pancasila beserta sila-sila Pancasila; menerapkan nilai-nilai Pancasila di lingkungan keluarga.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
),

(
    'cp-fa-pp-uud',
    'pp-1',
    'A',
    'Undang-Undang Dasar Negara Republik Indonesia Tahun 1945',

    'Mengenal aturan di lingkungan keluarga; menunjukkan dan menceritakan sikap mematuhi aturan di lingkungan keluarga.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
),

(
    'cp-fa-pp-bhinneka',
    'pp-1',
    'A',
    'Bhinneka Tunggal Ika',

    'Mengenal semboyan Bhinneka Tunggal Ika; mengidentifikasi dan menghargai identitas dirinya sesuai dengan jenis kelamin, hobi, bahasa, serta agama dan kepercayaan di lingkungan sekitar.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
),

(
    'cp-fa-pp-nkri',
    'pp-1',
    'A',
    'Negara Kesatuan Republik Indonesia',

    'Mengenal karakteristik lingkungan tempat tinggal dan sekolah, sebagai bagian dari wilayah Negara Kesatuan Republik Indonesia; menceritakan dan mempraktikkan bekerja sama menjaga lingkungan sekitar dalam keberagaman.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
);


-- =========================================================
-- MATEMATIKA
-- =========================================================

INSERT INTO capaian_pembelajaran
(
    id,
    mata_pelajaran_id,
    fase,
    elemen,
    cp,
    sumber,
    sumber_url,
    versi,
    aktif
)
VALUES

(
    'cp-fa-mat-bilangan',
    'mat-1',
    'A',
    'Bilangan',

    'Pada akhir Fase A, peserta didik menunjukkan pemahaman dan memiliki intuisi bilangan (number sense) pada bilangan cacah sampai 100, mereka dapat membaca, menulis, menentukan nilai tempat, membandingkan, mengurutkan, serta melakukan komposisi (menyusun) dan dekomposisi (mengurai) bilangan. Peserta didik dapat melakukan operasi penjumlahan dan pengurangan menggunakan benda-benda konkret yang banyaknya sampai 20. Peserta didik menunjukkan pemahaman pecahan sebagai bagian dari keseluruhan melalui konteks membagi sebuah benda atau kumpulan benda sama banyak, pecahan yang diperkenalkan adalah setengah dan seperempat.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
),

(
    'cp-fa-mat-aljabar',
    'mat-1',
    'A',
    'Aljabar',

    'Pada akhir Fase A, peserta didik dapat menunjukkan pemahaman makna simbol matematika "=" dalam suatu kalimat matematika yang terkait dengan penjumlahan dan pengurangan bilangan cacah sampai 20 menggunakan gambar. Peserta didik dapat mengenali, meniru, dan melanjutkan pola bukan bilangan, misalnya gambar, warna, dan suara.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
),

(
    'cp-fa-mat-pengukuran',
    'mat-1',
    'A',
    'Pengukuran',

    'Pada akhir Fase A, peserta didik dapat membandingkan panjang dan berat benda secara langsung, dan membandingkan durasi waktu. Mereka dapat mengukur dan mengestimasi panjang benda menggunakan satuan tidak baku.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
),

(
    'cp-fa-mat-geometri',
    'mat-1',
    'A',
    'Geometri',

    'Pada akhir Fase A, peserta didik dapat mengenal berbagai bangun datar seperti segitiga, segiempat, segibanyak, dan lingkaran serta bangun ruang seperti balok, kubus, kerucut, dan bola. Mereka dapat menyusun (komposisi) dan mengurai (dekomposisi) suatu bangun datar. Peserta didik dapat menentukan posisi benda terhadap benda lain seperti kanan, kiri, depan, dan belakang.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
),

(
    'cp-fa-mat-data',
    'mat-1',
    'A',
    'Analisis Data dan Peluang',

    'Pada akhir Fase A, peserta didik dapat mengurutkan, menyortir, mengelompokkan, membandingkan, dan menyajikan data dari banyak benda dengan menggunakan turus dan piktogram paling banyak 4 kategori.',

    'Keputusan Kepala BSKAP Nomor 046/H/KR/2025',

    'https://bpmpbabel.kemendikdasmen.go.id/PPID/wp-content/uploads/2025/07/KepKaBSKAP-046_2025-ttg-CP.pdf',

    '2025',
    1
);
