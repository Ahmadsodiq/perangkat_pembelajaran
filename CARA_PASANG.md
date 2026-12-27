# Cara Pasang — Perbaikan PerangkatKelas1

File-file di folder ini adalah **pengganti penuh** (bukan tambalan).
Upload satu per satu ke repo `perangkat_pembelajaran`, di lokasi yang sama
dengan nama file-nya. Jangan kirim sebagai zip.

## 1. File yang di-upload (timpa yang lama)

| File di sini | Tujuan di repo |
|---|---|
| `src/index.ts` | `src/index.ts` (timpa) |
| `frontend/src/main.tsx` | `frontend/src/main.tsx` (timpa) |
| `frontend/src/styles.css` | `frontend/src/styles.css` (timpa) |
| `migrations/0008_indeks_kuota.sql` | `migrations/0008_indeks_kuota.sql` (baru) |
| `migrations/0009_password_changed_at.sql` | `migrations/0009_password_changed_at.sql` (baru, untuk reset password admin) |
| `migrations/0010_guru_wali.sql` | `migrations/0010_guru_wali.sql` (baru, untuk Wali Kelas) |
| `migrations/0011_akademik.sql` | `migrations/0011_akademik.sql` (baru, untuk Data Siswa, Absensi, Nilai, Jurnal) |
| `.gitignore` | `.gitignore` (baru) |
| `.dev.vars.example` | `.dev.vars.example` (baru) |
| `frontend/.env.example` | `frontend/.env.example` (baru) |

## 2. File yang dihapus dari repo

Hapus dua file lama ini (sudah tidak dipakai, dan bikin bingung):

- `frontend/src/main.jsx`
- `frontend/src/style.css`

## 3. Perbaiki `frontend/index.html` (1 baris + 1 meta)

Buka `frontend/index.html` di repo, ganti baris script-nya:

Dari:
```html
<script type="module" src="/src/main.jsx"></script>
```

Menjadi:
```html
<script type="module" src="/src/main.tsx"></script>
```

Ini perbaikan paling penting untuk tampilan: selama ini yang tampil
adalah `main.jsx` lama, bukan `main.tsx` yang baru. Setelah diganti,
semua fitur dan tampilan baru di `main.tsx` baru benar-benar tampil.

Opsional, tambahkan di `<head>` (boleh dilewati):
```html
<meta name="description" content="PerangkatKelas1 — ruang kerja guru Kelas 1 Fase A: CP, Wasis Basa, modul ajar, LKPD, dan asesmen dengan AI gratis.">
```

## 4. Migrasi database — LANGKAH PALING PENTING

Setelah semua file di atas ter-upload, jalankan migrasi (di laptop/komputer):

```bash
npx wrangler d1 migrations apply perangkat_pembelajaran --remote
```

Perintah ini menerapkan migrasi `0001` sampai `0008`, termasuk membuat
tabel `users`. **Tanpa langkah ini, Daftar dan Login akan selalu
`INTERNAL_ERROR`, karena tabel `users` belum ada di database remote.**

Catatan: `package.json` lama tidak punya script `db:migrate`, jadi
perintah `npm run db:migrate:remote` dari README lama akan gagal.
File `package.json` baru di paket ini sudah menambahkan script itu,
jadi setelah upload `package.json` baru, perintah berikut juga bisa dipakai:

```bash
npm run db:migrate:remote
```

Cek hasilnya: perintah migrasi harus menampilkan `0001_initial`,
`0002_ai`, sampai `0008_indeks_kuota` sebagai applied. Setelah itu
baru coba Daftar lagi.

## 5. Secret & CORS (penting)

Di Cloudflare Worker, pastikan secret ini sudah ada:

```bash
npx wrangler secret put JWT_SECRET
npx wrangler secret put GROQ_API_KEY
```

CORS sekarang dibatasi lewat variabel `FRONTEND_ORIGIN`. Isi dengan
domain frontend final, contoh:

```
FRONTEND_ORIGIN=https://perangkatkelas1.pages.dev
```

Kalau belum diisi, API masih mengizinkan semua origin (mode lama).
Segera isi begitu domain frontend sudah final.

Untuk jalan lokal, salin `.dev.vars.example` menjadi `.dev.vars`
dan isi nilainya. Jangan commit `.dev.vars` (sudah ada di `.gitignore`).

## 6. Deploy

```bash
npm run deploy
```

## 7. Cek setelah deploy

1. Buka situs, login, lalu logout — token lama harus sudah tidak bisa
   dipakai lagi (coba buka Dokumen Saya setelah logout, harus kembali
   ke halaman login).
2. Buat satu perangkat baru dari Generator, lalu buka di Dokumen Saya:
   dokumen harus bisa dibuka, judul/status bisa diedit dan disimpan,
   dan bisa dihapus.
3. Buka Profil, ubah nama/sekolah, simpan — harus tersimpan.
4. Di Generator, pilih satu CP — teks CP lengkap harus tampil di bawah
   pilihan, bukan hanya nama elemennya.
5. Cek di HP: menu bawah harus rapi, kartu tidak terpotong, animasi
   masuk terasa halus.

## Super Admin — Kelola Pengguna (baru)

Menu **Admin** hanya muncul untuk akun `role='admin'`. Di sana admin bisa:
- Melihat semua pengguna (nama, email, sekolah, peran, jumlah perangkat)
- Membuat akun guru/admin baru langsung dari panel
- **Reset password** guru — sesi lama guru itu langsung mati, jadi guru harus login lagi dengan password baru
- Mengubah peran guru ↔ admin
- Menghapus akun guru beserta semua perangkatnya

Admin tidak bisa menghapus atau menurunkan peran dirinya sendiri, dan
admin terakhir tidak bisa dihapus/diturunkan.

### Cara membuat akun admin pertama

Akun yang daftar lewat situs selalu jadi `guru`. Jadi admin pertama
harus dipromosikan lewat D1 Console (kotak SQL yang sama seperti migrasi):

```sql
UPDATE users SET role='admin' WHERE email='email-admin-nya';
```

Ganti `email-admin-nya` dengan email akun Ahmad (atau akun yang mau
dijadikan super admin). Setelah itu logout lalu login lagi dengan akun
itu — menu **Admin** akan muncul di sidebar / menu bawah.

### Migrasi 0009

Jalankan juga migrasi ini (bersamaan dengan 0001–0008):

```bash
npx wrangler d1 migrations apply perangkat_pembelajaran --remote
```

Atau di D1 Console, jalankan SQL di `migrations/0009_password_changed_at.sql`.
Tanpa migrasi ini pun reset password tetap jalan, tapi sesi lama guru
tidak langsung mati (baru mati setelah token 24 jam habis).

## Wali Kelas — Administrasi Guru & Wali (baru)

Fitur dari Teacher Admin Pro yang dipindahkan ke aplikasi ini:

**Yang diambil:**
- **Data Guru** — NIP, mata pelajaran, jabatan, status, telepon. Diisi di Profil (guru mengisi sendiri) atau di panel Admin saat membuat akun.
- **Wali Kelas** — menu baru di sidebar. Guru menambahkan kelas perwaliannya (kelas + tahun ajaran, contoh: `1A`, `2025/2026`).
- **Catatan Wali / Bimbingan** — catat kejadian atau pembinaan per siswa: nama siswa, kelas, tanggal, kategori (Akademik/Karakter/Disiplin/Kesehatan/Lainnya), isi catatan, dan tindak lanjut.
- **Kunjungan Rumah** — catat hasil kunjungan ke rumah siswa beserta tindak lanjut.
- **Rekap & Cetak** — ringkasan jumlah kelas perwalian, catatan, dan kunjungan per kelas, plus tombol **Cetak Laporan** (kop sekolah, tanda tangan kepala sekolah dan wali kelas).

**Yang TIDAK diambil (sengaja):** Absensi, Nilai, dan Jurnal — aplikasi ini tidak punya data siswa dan nilai, jadi ketiga fitur itu tetap di Teacher Admin Pro.

### Migrasi 0010

Jalankan juga migrasi ini (bersamaan dengan 0001–0009):

```bash
npx wrangler d1 migrations apply perangkat_pembelajaran --remote
```

Atau di D1 Console, tempel isi `migrations/0010_guru_wali.sql` (hanya baris SQL-nya, tanpa komentar `--`).
Kalau migrasi ini belum dijalankan, halaman Wali Kelas menampilkan pesan "migrasi 0010 belum dijalankan" dan endpoint wali mengembalikan `WALI_BELUM_SIAP` — fitur lain tetap jalan normal.

## Akademik — Data Siswa, Absensi, Nilai, Jurnal (baru)

Lanjutan dari Teacher Admin Pro. Urutan pakainya:

1. **Data Siswa** — isi dulu daftar siswa (NIS, nama, jenis kelamin, kelas, tahun ajaran) plus **data orang tua** (nama ayah, nama ibu, No. WA orang tua, alamat; perlu SQL migrasi 0018 sekali jalan di D1 Console). Di daftar siswa ada tombol **WA Orang Tua** yang langsung membuka WhatsApp, tombol **Ubah** untuk mengedit semua data siswa, dan pencarian nama siswa/orang tua. Template Excel impor kini punya kolom orang tua; impor ulang file yang sama aman — siswa lama tidak digandakan, data orang tuanya dilengkapi. Data siswa adalah milik guru yang login; guru lain tidak bisa melihatnya.
2. **Absensi** — pilih kelas dan tanggal, tandai tiap siswa H (Hadir), S (Sakit), I (Izin), atau A (Alpa), lalu Simpan. Absen hari yang sama bisa ditimpa. Tab Rekap menampilkan jumlah H/S/I/A dan persen kehadiran per siswa, bisa difilter per bulan.
3. **Nilai** — pilih kelas, mata pelajaran, dan kategori (Harian/PR/Tugas/Projek/Portofolio/Sumatif/STS/SAS), isi skor 0–100 tiap siswa, lalu Simpan. Tab Rekap menampilkan rata-rata tiap kategori per siswa per mapel beserta rata-rata akhir (AVG), dengan format yang sama seperti Teacher Admin Pro.
4. **Jurnal** — tulis jurnal harian: kelas, tanggal, materi, tujuan, kegiatan, dan catatan/refleksi.

**Salin untuk Rapor:** di tab Rekap Nilai ada tombol **Salin untuk Rapor**. Tombol itu menyalin tabel rekap sebagai teks bertab — tempel langsung ke spreadsheet atau aplikasi rapor, tanpa ketik ulang.

### Cetak Rekap Absensi dan Rekap Nilai

Di tab Rekap, selain menampilkan tabel, sekarang ada tombol **Cetak Rekap**:

- **Absensi → Rekap & Cetak → Cetak Rekap:** mencetak rekap kelas dan bulan yang sedang ditampilkan — kolom No, Nama, H, S, I, A, Jml, Hadir %. Rekapnya per **rentang bulan**: pilih Bulan Awal dan Bulan Akhir (bawaannya Juli–Desember), atau pakai tombol cepat Semester Ganjil (Jul–Des), Semester Genap (Jan–Jun), dan Semua Bulan. Rentang yang melewati tahun, misalnya Juli sampai Juni, juga bisa.
- **Nilai → Rekap, Salin & Cetak → Cetak Rekap:** mencetak rekap kelas dan mapel yang sedang ditampilkan — kolom No, Nama, Mapel, PR, HRN, TGS, PRJ, PFT, SUM, STS, SAS, AVG.

Hasil cetaknya membuka jendela baru dengan kop nama sekolah, judul rekap, tabel, dan kolom tanda tangan **Kepala Sekolah** dan **Wali Kelas** (nama + NIP diambil dari profil yang login), lalu dialog cetak langsung muncul. Di HP, pilih "Simpan sebagai PDF" di dialog cetak kalau mau disimpan sebagai file.

Tidak ada migrasi baru untuk fitur ini — cukup upload `frontend/src/main.tsx` yang baru, lalu deploy.

### Dropdown Kelas dan Mapel di menu Nilai

Di menu **Nilai** (tab Input Nilai dan tab Rekap), isian **Kelas** dan **Mata Pelajaran** sekarang berupa dropdown, tidak perlu ketik manual:

- **Kelas:** pilihannya diambil dari kelas yang sudah ada di Data Siswa. Kalau Data Siswa masih kosong, pilihannya 1A–1F.
- **Mata Pelajaran:** Bahasa Indonesia, Matematika, Pendidikan Pancasila, Pendidikan Agama Islam, PJOK, Seni Rupa, Muatan Lokal Bahasa Jawa, Bahasa Inggris. Mapel yang sudah diisi di Profil tetap terpilih otomatis. Di tab Rekap ada pilihan **Semua mapel**.

Tidak ada migrasi baru untuk ini — cukup upload `frontend/src/main.tsx` yang baru, lalu deploy.

Dropdown Kelas yang sama sekarang juga ada di menu **Absensi** (tab Input dan Rekap), **Jurnal** (form tulis jurnal dan filter), dan **Data Siswa**. Khusus form tambah siswa, Kelas berupa dropdown saran: pilih dari daftar, atau tetap bisa mengetik kelas baru yang belum ada (mis. kelas 2A) — supaya siswa di kelas baru tetap bisa ditambahkan. Isian Kelas di menu Wali Kelas sengaja tetap ketik manual, supaya kelas perwalian bisa ditambahkan sebelum siswanya diisi.

### Input Absensi jadi grid satu bulan

Menu **Absensi → Input Bulanan** berubah format:

1. Pilih **Kelas**, lalu klik **Bulan** — tanggal-tanggal dalam satu bulan langsung muncul sebagai kolom tabel (1–31, lengkap dengan nama harinya).
2. Setiap sel per siswa per tanggal adalah **dropdown H / S / I / A** (Hadir, Sakit, Izin, Alpa), berwarna sesuai statusnya. Sel yang dikosongkan berarti belum diabsen.
3. **Hadir Semua** mengisi semua sel yang masih kosong dengan H — status S/I/A yang sudah diisi tidak ditimpa, tanggal libur dilewati. Tinggal ubah yang pengecualian, lalu **Simpan Absensi**.
4. **Hari libur:** klik tanggal di kepala tabel untuk menandai/membatalkan hari libur, atau klik **Tandai Minggu Libur** untuk menandai semua hari Minggu bulan itu sekaligus. Kolom libur berwarna abu-abu, tidak bisa diisi, dan tidak ikut dihitung di Rekap.
5. **Nama siswa tetap terlihat** di kiri saat tabel digeser ke samping, dan kepala tanggal tetap terlihat saat digeser ke bawah.

Fitur hari libur butuh tabel baru — jalankan migrasi **0012** sekali di D1 Console. Tempel SQL bersih ini saja, **tanpa baris komentar**:

```sql
CREATE TABLE IF NOT EXISTS hari_libur (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  keterangan TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, tanggal)
);
CREATE INDEX IF NOT EXISTS idx_hari_libur_user ON hari_libur(user_id, tanggal);
```

Tanpa migrasi 0012, grid absensi tetap bisa dipakai — hanya fitur hari liburnya yang belum aktif. File yang berubah: `src/index.ts`, `frontend/src/main.tsx`, `frontend/src/styles.css`, dan migrasi baru `migrations/0012_hari_libur.sql`.

### Input Nilai jadi grid per semester (ganjil/genap)

Menu **Nilai → Input Nilai** berubah format seperti absensi:

1. Pilih **Kelas**, **Mata Pelajaran**, **Semester**, dan **Tahun Ajaran** — tabel nilai langsung muncul. Semester **Ganjil = Juli–Desember**, **Genap = Januari–Juni**; tahun ajaran otomatis terisi yang sedang berjalan.
2. Kolomnya berkelompok: **Harian 1–8, PR 1–4, Tugas 1–4, Projek 1–2, Portofolio 1–2, Sumatif 1–4, STS, SAS**. Setiap sel diisi angka 0–100; sel kosong berarti belum ada nilai. Nomor urut dan nama siswa menempel di kiri saat tabel digeser.
3. **Simpan Nilai** menyimpan satu tabel sekaligus. Sel yang dikosongkan akan menghapus nilai itu.
4. Nilai semester ganjil dan genap tersimpan terpisah. **Rekap, Salin untuk Rapor, dan Cetak Rekap** mengikuti semester + tahun ajaran yang dipilih, jadi rata-ratanya tidak tercampur antar-semester.
5. Nilai yang sudah pernah diinput dengan cara lama tidak hilang — otomatis masuk semester sesuai tanggal inputnya dan tetap dihitung di rekap.

Grid nilai butuh kolom baru di tabel nilai — jalankan migrasi **0013** sekali di D1 Console. Tempel SQL bersih ini saja, **tanpa baris komentar**:

```sql
ALTER TABLE nilai ADD COLUMN urutan INTEGER;
ALTER TABLE nilai ADD COLUMN semester TEXT;
ALTER TABLE nilai ADD COLUMN tahun_ajaran TEXT;
UPDATE nilai SET semester = CASE WHEN CAST(substr(tanggal,6,2) AS INTEGER) >= 7 THEN 'ganjil' ELSE 'genap' END WHERE semester IS NULL;
UPDATE nilai SET tahun_ajaran = CASE WHEN CAST(substr(tanggal,6,2) AS INTEGER) >= 7 THEN substr(tanggal,1,4) || '/' || (CAST(substr(tanggal,1,4) AS INTEGER) + 1) ELSE (CAST(substr(tanggal,1,4) AS INTEGER) - 1) || '/' || substr(tanggal,1,4) END WHERE tahun_ajaran IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_nilai_grid ON nilai(user_id, siswa_id, mapel, jenis_nilai, urutan, semester, tahun_ajaran) WHERE urutan IS NOT NULL;
```

Kalau muncul pesan "duplicate column name", kolom itu sudah ada — lanjutkan saja ke baris berikutnya. File yang berubah: `src/index.ts`, `frontend/src/main.tsx`, `frontend/src/styles.css`, dan migrasi baru `migrations/0013_nilai_grid.sql`.

### Penanda KKM (nilai di bawah KKM berwarna merah)

Supaya siswa yang belum tuntas langsung kelihatan:

1. Di menu **Nilai → Input Nilai** ada kolom **KKM** untuk mapel yang sedang dipilih. Isi sesuai KKM sekolah (bawaannya 75), lalu pindah kolom — tersimpan otomatis. Beda mapel boleh beda KKM.
2. Di tabel nilai, **sel di bawah KKM otomatis berwarna merah**. Setelah remedial, ubah angkanya dan tandanya hilang sendiri.
3. Di **Rekap** ada kolom **Ket.** berisi **Tuntas / Belum Tuntas**, angka rata-rata di bawah KKM berwarna merah, dan ringkasan berapa yang belum mencapai KKM — daftar peserta remedial tinggal dibaca dari situ. Cetak Rekap juga memuat kolom Ket.

Pengaturan KKM butuh tabel baru — jalankan migrasi **0014** sekali di D1 Console, tempel SQL bersih ini saja:

```sql
CREATE TABLE IF NOT EXISTS kkm_mapel (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mapel TEXT NOT NULL,
  kkm INTEGER NOT NULL DEFAULT 75,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, mapel)
);
```

Tanpa migrasi 0014, penanda merah tetap bekerja dengan KKM bawaan 75 — hanya mengubah KKM-nya yang belum bisa disimpan. File yang berubah: `src/index.ts`, `frontend/src/main.tsx`, `frontend/src/styles.css`, dan migrasi baru `migrations/0014_kkm.sql`.

### Menu Rapor: katrol rentang nilai (MIN–MAX)

Menu baru **Rapor** di sidebar, untuk leger nilai rapor hasil katrol:

1. Pilih **Kelas, Semester, Tahun Ajaran** — leger langsung muncul: baris siswa, kolom mata pelajaran, isinya nilai rapor hasil katrol plus rata-ratanya. Angka kecil di bawahnya adalah nilai akhir sebelum katrol.
2. **Bobot Nilai Harian, Bobot Nilai SAS, Nilai MIN, dan Nilai MAX ditulis manual** — tabel langsung berubah saat angka diubah, jadi bisa coba-coba dulu. Klik **Simpan Pengaturan** supaya angkanya awet. Bawaannya bobot 60:40, MIN 75, MAX 95.
3. Cara hitungnya: **Nilai Harian** = rata-rata Harian, PR, Tugas, Projek, Portofolio, Sumatif. **Nilai SAS** = rata-rata STS dan SAS. Nilai akhir digabung sesuai bobot, lalu dikatrol per mapel:
   `Nilai Rapor = Min + ((Nilai − Terkecil) ÷ (Terbesar − Terkecil)) × (Max − Min)`
   Nilai terkecil di kelas menjadi MIN, terbesar menjadi MAX, yang lain sebanding di antaranya — urutan tidak berubah dan tidak ada yang menyalip. Nilai rapor di bawah KKM mapelnya berwarna merah.
4. **Salin Leger** menyalin tabel untuk spreadsheet, **Cetak Leger** mencetaknya lengkap dengan keterangan bobot dan rentangnya.

Menyimpan pengaturan butuh tabel baru — jalankan migrasi **0015** sekali di D1 Console, tempel SQL bersih ini saja:

```sql
CREATE TABLE IF NOT EXISTS rapor_pengaturan (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  bobot_harian INTEGER NOT NULL DEFAULT 60,
  bobot_sas INTEGER NOT NULL DEFAULT 40,
  nilai_min INTEGER NOT NULL DEFAULT 75,
  nilai_max INTEGER NOT NULL DEFAULT 95,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

Tanpa migrasi 0015, leger tetap bisa dipakai dengan angka yang ditulis manual — hanya menyimpannya yang belum bisa. File yang berubah: `src/index.ts`, `frontend/src/main.tsx`, `frontend/src/styles.css`, dan migrasi baru `migrations/0015_rapor.sql`.

### Input TP dan Ekspor Nilai Rapor (format impor e-Rapor)

Menu **Rapor** sekarang punya 3 tab: **Leger & Katrol**, **Input TP**, dan **Ekspor Nilai Rapor**.

**Tab Input TP** — daftar Tujuan Pembelajaran per mata pelajaran:
1. Pilih Mata Pelajaran, Tingkat, Fase, dan Semester.
2. Tambah manual: tulis teks TP-nya (maksimal 100 karakter, ada penghitungnya), klik **Tambah TP**. Kode TP dibuat otomatis, misalnya TP.111 untuk tingkat 1 semester 1 TP pertama.
3. Atau **impor dari Excel** dengan format Tingkat | Fase | Semester | Tujuan Pembelajaran — pratinjaunya tampil dulu, baru klik Impor. Mapelnya mengikuti pilihan di atas.
4. TP yang dihapus membuat nomor sesudahnya bergeser supaya kode tetap berurutan.

**Tab Ekspor Nilai Rapor** — untuk file impor nilai rapor e-Rapor:
1. Pilih Kelas, Mata Pelajaran, Semester, Tahun Ajaran. Tingkat TP diambil dari angka pertama nama kelas (kelas 1B → tingkat 1).
2. Tabel siswa muncul dengan **Nilai Rapor** hasil katrol dari tab Leger dan kolom ketercapaian tiap TP. Isi **T** atau **R** per siswa, lalu **Simpan Ketercapaian**.
3. **Unduh Excel Format Impor** menghasilkan file sesuai format impor nilai rapor: judul, NO, NISN, Nama Siswa, Nilai Rapor, kolom TP.111 dan seterusnya, Validasi Nilai. Kolom NISN mengambil NISN dari Data Siswa (kolom NISN tersendiri di samping NIS, perlu SQL migrasi 0019 sekali jalan; bisa diisi lewat form, tombol Ubah, atau kolom NISN di template Excel impor — impor ulang melengkapi NISN siswa lama). Kalau NISN belum diisi, kolomnya kosong di file Excel dan grid ekspor menandai "NISN belum diisi".
4. **Salin untuk Excel Dapodik**: klik tombolnya, lalu tempel di file Excel dari Dapodik mulai dari kolom **Nilai Rapor** baris siswa pertama. Yang tersalin hanya nilai rapor dan ketercapaian TP (T/R) sesuai TP yang sudah diisi di tab Input TP, urutan siswa dan kolom TP sama seperti tabel di aplikasi.

Fitur TP butuh tabel baru — jalankan migrasi **0016** sekali di D1 Console, tempel SQL bersih ini saja:

```sql
CREATE TABLE IF NOT EXISTS tp (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mapel TEXT NOT NULL,
  tingkat INTEGER NOT NULL DEFAULT 1,
  fase TEXT NOT NULL DEFAULT 'A',
  semester INTEGER NOT NULL DEFAULT 1,
  nomor INTEGER NOT NULL DEFAULT 1,
  teks TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, mapel, tingkat, semester, nomor)
);
CREATE INDEX IF NOT EXISTS idx_tp_user ON tp(user_id, mapel, tingkat, semester, nomor);
CREATE TABLE IF NOT EXISTS tp_ketercapaian (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  siswa_id TEXT NOT NULL REFERENCES siswa(id) ON DELETE CASCADE,
  tp_id TEXT NOT NULL REFERENCES tp(id) ON DELETE CASCADE,
  kelas TEXT NOT NULL,
  tahun_ajaran TEXT NOT NULL,
  nilai TEXT NOT NULL DEFAULT 'T',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, siswa_id, tp_id, tahun_ajaran)
);
CREATE INDEX IF NOT EXISTS idx_tp_ket_user ON tp_ketercapaian(user_id, kelas, tahun_ajaran);
```

File yang berubah: `src/index.ts`, `frontend/src/main.tsx`, `frontend/src/styles.css`, dan migrasi baru `migrations/0016_tp.sql`.

### Catatan Siswa: catatan rapor dibuatkan AI (Groq)

Tab keempat di menu **Rapor**: **Catatan Siswa**.

1. Pilih Kelas, Semester, Tahun Ajaran.
2. Klik **Buatkan dengan AI** — Groq menulis catatan singkat 2–3 kalimat untuk tiap anak, dari nilai rapor hasil katrol (mapel terkuat dan yang perlu ditingkatkan) dan kehadiran semester ini. Satu kelas dibuatkan sekali jalan, hemat kuota. Kalau saklar **Gunakan data nilai rapor** dimatikan, catatan dibuat tanpa data rapor: isi kotak **Sifat / catatan guru** per anak (kata kunci singkat, misalnya "rajin, suka menggambar, masih pemalu"), lalu AI mengembangkannya bersama data kehadiran. Saklarnya ada di tab Catatan Siswa, tepat di atas tombol **Buatkan dengan AI**; kalau belum kelihatan, build terakhir belum tayang — cek tab **Deployments** di Cloudflare, versi paling atas harus commit terakhir.
3. Hasilnya draf: periksa dan ubah di kotak teks tiap anak, atau klik **Buat Ulang** per anak. Lalu **Simpan Catatan**.
4. **Salin Semua** menyalin seluruh catatan, **Cetak** mencetaknya per kelas.

Nama anak dan ringkasan nilainya dikirim ke Groq, sama seperti fitur Buat perangkat. Kuotanya berbagi dengan fitur Buat — kalau kuota harian habis, coba lagi besoknya.

Menyimpan catatan butuh tabel baru — jalankan migrasi **0017** sekali di D1 Console, tempel SQL bersih ini saja:

```sql
CREATE TABLE IF NOT EXISTS catatan_rapor (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  siswa_id TEXT NOT NULL REFERENCES siswa(id) ON DELETE CASCADE,
  kelas TEXT NOT NULL,
  semester TEXT NOT NULL,
  tahun_ajaran TEXT NOT NULL,
  catatan TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, siswa_id, semester, tahun_ajaran)
);
CREATE INDEX IF NOT EXISTS idx_catatan_rapor_user ON catatan_rapor(user_id, kelas, semester, tahun_ajaran);
```

File yang berubah: `src/index.ts`, `frontend/src/main.tsx`, dan migrasi baru `migrations/0017_catatan_rapor.sql`.

### Impor Data Siswa dari Excel

Di halaman **Data Siswa**, di bawah form tambah manual, ada kartu **Impor dari Excel**:

1. Klik **Unduh Template Excel** — file `template-siswa.xlsx` berisi kolom `NIS | Nama | JK | Kelas | Tahun Ajaran` dan 2 contoh baris. Isi dengan data siswa, lalu simpan.
2. Klik **Pilih File Excel** dan pilih file `.xlsx` (atau `.xls`/`.csv`) itu. Aplikasi membaca file di HP langsung — file tidak diunggah ke server lain.
3. Periksa pratinjau: baris yang tidak lengkap (NIS/Nama/Kelas/Tahun Ajaran kosong, atau tahun ajaran bukan format `2025/2026`) ditandai merah dan tidak ikut diimpor.
4. Klik **Impor N Siswa**. Hasilnya dilaporkan: berapa berhasil, berapa duplikat (NIS yang sama di tahun ajaran yang sama — dilewati, bukan error), dan berapa gagal beserta alasannya.

Tidak ada migrasi baru untuk fitur ini — cukup upload `src/index.ts` dan `frontend/src/main.tsx` yang baru, lalu deploy. Pustaka Excel dimuat dari internet (CDN) saat tombol dipakai, jadi impor butuh koneksi internet.

### Migrasi 0011

Jalankan juga migrasi ini (bersamaan dengan 0001–0010):

```bash
npx wrangler d1 migrations apply perangkat_pembelajaran --remote
```

Atau di D1 Console, tempel isi `migrations/0011_akademik.sql` (hanya baris SQL-nya, tanpa komentar `--`).
Kalau migrasi ini belum dijalankan, keempat halaman akademik menampilkan pesan "migrasi 0011 belum dijalankan" dan endpointnya mengembalikan `AKADEMIK_BELUM_SIAP` — fitur lain tetap jalan normal.

## Menu jadi sidebar saja (baru)

Menu bawah di HP dihapus — menunya sudah 10 item dan tidak muat, jadi terpotong dan harus digeser. Sekarang semua menu hanya lewat **sidebar**:

- Di HP, ketuk tombol **☰** di kiri atas untuk membuka sidebar (drawer). Semua 10 menu ada di sana dan bisa di-scroll kalau tidak muat. Ketuk tombol **✕**, area gelap di luar sidebar, atau salah satu menu untuk menutupnya.
- Di laptop/desktop, sidebar tetap terlihat seperti biasa di kiri.

Tidak ada migrasi baru untuk perubahan ini — cukup upload `frontend/src/main.tsx` dan `frontend/src/styles.css` yang baru, lalu deploy.

## Tampilan baru — seperti gambar referensi (baru)

Warna dan sidebar diubah mengikuti gambar yang dikirim:

- **Latar** jadi hijau mint lembut, kartu-kartu jadi putih dengan bayangan halus (sebelumnya abu-abu neumorphism)
- **Sidebar** jadi panel navy gelap melayang dengan sudut membulat, seperti di gambar; menu yang aktif tampil sebagai pil putih dengan teks gelap; di bawahnya ada avatar + nama guru yang login, lalu tombol Keluar
- **Aksen** mengikuti gambar: oranye (Withdraw), teal (Invite), ungu (Sell) untuk ikon statistik dan tombol
- **Font** jadi Plus Jakarta Sans, seperti di gambar
- Hero dashboard jadi kartu putih dengan aksen teal

Tidak ada perubahan fungsi dan tidak ada migrasi baru — cukup upload `frontend/src/main.tsx` dan `frontend/src/styles.css` yang baru, lalu deploy.

**Perbaikan jarak menu:** menu sidebar sempat meregang jauh di layar tinggi (termasuk saat membuka tampilan desktop di HP) karena baris grid sidebar memenuhi seluruh tinggi panel. Sudah diperbaiki — menu sekarang menempel ke atas dengan jarak normal, dan pil menu aktif tidak ikut membesar. Cukup upload `frontend/src/styles.css` yang baru, lalu deploy.

## Yang diperbaiki di paket ini

Backend (`src/index.ts`):
- Logout benar-benar mencabut token (masuk `revoked_tokens`).
- CRUD perangkat lengkap: buka satu dokumen, buat manual, edit, hapus.
- `PATCH /api/profile` untuk edit profil.
- Endpoint Muatan Lokal: `GET /api/mulok` dan `GET /api/mulok/:id/cp`.
- CORS dibatasi lewat `FRONTEND_ORIGIN`.
- Rate limit login/register: 10 percobaan per 15 menit per IP.
- Batas kuota AI per menit benar-benar ditegakkan (10/menit).
- Reserve kuota atomik, jadi dua generate bersamaan tidak bisa
  sama-sama lolos melewati kuota global.
- PBKDF2 100.000 iterasi (maksimal yang diizinkan Cloudflare Workers; angka 210.000 di README salah untuk Workers dan sempat membuat Daftar/Login selalu INTERNAL_ERROR).
- Respons Groq divalidasi; kalau JSON-nya rusak, generate gagal
  dengan pesan yang rapi, bukan crash.
- Error internal tidak lagi dikirim mentah ke pengguna.
- Audit log ditulis untuk generate, buat, ubah, hapus, login, logout.

Frontend (`main.tsx` + `styles.css` + `index.html`):
- Satu entry point saja: `main.tsx`. `main.jsx` lama dihapus.
- Tampilan lebih halus: animasi masuk, skeleton saat memuat,
  kartu terangkat saat hover, transisi 0,25 detik, tombol dan
  input dengan fokus yang jelas.
- Menu **Materi**: bahan ajar per mapel/semester/pertemuan untuk dibaca dan dicetak dibagikan ke siswa; dibuatkan AI dari TP lewat Generator (jenis Bahan Ajar) atau ditulis manual (judul, pertemuan, isi), tersimpan di Bank Modul. Tanpa SQL tambahan.
- Menu **Bank Soal**: soal pilihan ganda (a, b, c), isian, dan uraian per mapel/semester, terhubung ke TP. Bisa dibuatkan AI dari TP/materi (1–10 soal, periksa kunci jawabannya) atau ditambah manual. Centang soal lalu **Cetak Lembar Soal** untuk siswa dan **Cetak Kunci Jawaban** untuk guru. Perlu SQL migrasi 0023 sekali jalan di D1 Console.
- Menu **Jadwal** (Jadwal Mengajar): jadwal mingguan Senin–Sabtu per jam, mapel, dan kelas; hari ini ditandai; tombol **Jurnal** per baris membuka Jurnal Mengajar dengan kelas dan mapel terisi; bisa dicetak. Perlu SQL migrasi 0022 sekali jalan di D1 Console.
- Menu **Program** (ATP, Promes, Prota): satu daftar rencana per mapel/semester/tahun ajaran — pilih TP, tulis materi, alokasi JP, bulan, pertemuan. Tab ATP menampilkan urutannya (bisa digeser naik/turun), Promes mengelompokkan per bulan, Prota merangkum ganjil + genap dengan total JP setahun. Ketiganya bisa dicetak. Perlu SQL migrasi 0021 sekali jalan di D1 Console.
- Menu **CP & TP** (Perpustakaan): baca CP Fase A per mapel dengan pencarian kata; TP per mapel dan semester ganjil/genap bisa ditambah, dihapus, dicetak, dan dari tiap TP ada tombol **Modul Ajar** / **LKPD** yang membuka Generator dengan materi terisi dari TP itu (tinggal pilih elemen CP-nya). TP yang sama dipakai untuk ketercapaian rapor. TP juga bisa **dibuatkan AI dari CP**: pilih elemen CP dan jumlahnya, draf TP tampil untuk diperiksa, diedit, dan dipilih sebelum disimpan.
- **Bank Modul & LKPD** (menu Bank Modul, dulu Dokumen Saya): perangkat tersusun per mapel, semester ganjil/genap, dan pertemuan, dengan saringan jenis/mapel/semester. Generator kini menanyakan semester dan pertemuan ke-berapa, jadi hasil generate langsung masuk bank dengan labelnya. Dokumen lama bisa dilengkapi mapel/semester/pertemuannya lewat buka dokumen lalu Simpan. Perlu SQL migrasi 0020 sekali jalan di D1 Console. Ada pencarian, klik untuk buka detail, edit
  judul/status, dan hapus dengan konfirmasi.
- Editor draf AI bisa diedit per bagian dan tombol Simpan
  benar-benar menyimpan ke server (dulu tidak berfungsi).
- Ada tombol Salin dan Cetak di hasil generate.
- Profil bisa diedit dan disimpan.
- Di Profil ada **Ganti Password** sendiri (password lama wajib benar, sesi di perangkat lain langsung tidak berlaku) dan **Unduh Cadangan Data** — semua data guru (siswa, absensi, nilai, jurnal, catatan wali, TP, catatan rapor) dalam satu file JSON untuk disimpan di luar aplikasi. Deploy berjalan otomatis dari GitHub (Cloudflare Workers Builds); kalau sambungan repo pernah terputus (Disconnect), sambungkan lagi di Settings → Builds lalu kirim satu commit baru untuk memicu build.
- Logout memanggil server dulu, baru menghapus token di HP.
- Form register tidak lagi terisi nama bawaan.
- Preview teks CP lengkap tampil di Generator.

## Catatan

File-file ini saya tulis berdasarkan pembacaan kode repo, **tanpa
menjalankan, build, atau test kode di sini**. Jadi setelah upload,
lakukan cek nomor 1–5 di atas. Kalau ada error saat deploy, kirim
pesan error-nya ke saya beserta langkah yang sedang dilakukan.
