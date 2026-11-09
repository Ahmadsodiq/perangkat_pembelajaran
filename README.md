# PerangkatKelas1 - Sprint 1 Production Foundation

Cloudflare Workers + Hono + D1. Sprint 1 mencakup register, login JWT, logout/revocation, profil, dashboard, CRUD perangkat, audit log, validasi dasar, dan D1 migration.

## 1. Persyaratan
- Node.js 20+
- Akun Cloudflare
- Wrangler login: `npx wrangler login`

## 2. Instalasi
```bash
npm install
npx wrangler d1 create perangkatkelas1
```
Salin `database_id` hasil perintah ke `wrangler.jsonc`, mengganti `REPLACE_WITH_D1_DATABASE_ID`.

## 3. Migration
Lokal:
```bash
npm run db:migrate:local
```
Remote:
```bash
npm run db:migrate:remote
```

## 4. Secret JWT
Lokal: copy `.dev.vars.example` menjadi `.dev.vars`, ganti secret.
Produksi:
```bash
npx wrangler secret put JWT_SECRET
```
Gunakan secret acak minimal 32 byte.

## 5. Test lokal
```bash
npm run dev
```
Health: `GET http://localhost:8787/api/health`

Register:
```bash
curl -X POST http://localhost:8787/api/auth/register -H 'Content-Type: application/json' -d '{"nama":"Ahmad Sodiq","email":"ahmad@example.com","password":"Rahasia123","sekolah":"SD Contoh"}'
```
Login lalu gunakan token sebagai `Authorization: Bearer TOKEN`.

## 6. Deploy
```bash
npm run deploy
```

## Endpoint
- POST `/api/auth/register`
- POST `/api/auth/login`
- POST `/api/auth/logout`
- GET/PATCH `/api/profile`
- GET `/api/dashboard`
- GET/POST `/api/perangkat`
- GET/PUT/DELETE `/api/perangkat/:id`

## Security notes
Password memakai PBKDF2-HMAC-SHA256 Web Crypto 210000 iterasi dengan salt unik. JWT HS256 berlaku 24 jam dan logout memasukkan `jti` ke revoke list. Secret hanya Worker Secret. Untuk produksi publik, batasi CORS origin ke domain frontend dan tambahkan Turnstile/rate limiting pada login/register.

# Sprint 2 additions
1. Apply migration: `npm run db:migrate:remote`
2. Set Groq free API secret: `npx wrangler secret put GROQ_API_KEY`
3. Insert CP resmi into `capaian_pembelajaran` before generate.
4. Deploy: `npm run deploy`

Endpoints:
- `GET /api/ai/quota`
- `POST /api/generate`

Generate body example:
```json
{"jenis":"modul_ajar","cp_id":"CP_UUID","materi":"Bilangan 1-10","semester":1,"alokasi_waktu":"2 JP"}
```
Hard-stop defaults: global 500 request/day + 150,000 token/day; user 30/day + 10/min. No paid fallback is implemented.

# Sprint 3 - CP Fase A
Migration `0003_cp_fase_a.sql` menambahkan seed CP Fase A yang telah diverifikasi untuk Bahasa Indonesia, Pendidikan Pancasila, dan Matematika, serta API:
- `GET /api/mapel`
- `GET /api/cp?mapel_id=mat-1`
- `GET /api/cp/:id`

Penting: CP adalah target akhir Fase A (umumnya Kelas I-II), bukan CP khusus kelas I. Pendidikan Agama/Budi Pekerti belum disertakan karena CP agama berubah lagi melalui Keputusan Kepala BKPDM No. 020 Tahun 2026; seeding agama harus mengikuti agama yang dipilih sekolah/guru dan dokumen 2026.

# Sprint 3.1 - PJOK + Seni Rupa
Migration `0004_pjok_seni_rupa.sql` menambah:
- PJOK Fase A: Keterampilan Gerak, Pengetahuan Gerak, Pemanfaatan Gerak, Pengembangan Karakter dan Internalisasi Nilai-nilai Gerak.
- Seni Rupa Fase A: Mengalami, Merefleksikan, Berpikir dan Bekerja Artistik, Menciptakan, Berdampak.

Terapkan ke D1 remote:
```bash
npm run db:migrate:remote
npm run deploy
```

Verifikasi melalui API setelah login:
```text
GET /api/mapel
GET /api/cp?mapel_id=pjok-1
GET /api/cp?mapel_id=sr-1
```

Catatan: Fase A adalah target akhir fase yang umumnya mencakup Kelas I-II. Aplikasi tetap berfokus pada guru Kelas 1 dengan mengubah CP fase menjadi TP/kegiatan yang sesuai tahap kelas melalui generator.

# Sprint 3.2 - Muatan Lokal Bahasa Jawa Jawa Timur
Menambahkan tabel `muatan_lokal`, `cp_muatan_lokal`, profil Jawa Timur dan profil Kota Surabaya, endpoint pencarian muatan lokal, CP muatan lokal, serta generator Groq Free yang memakai hard-stop Sprint 2.

Endpoint:
- `GET /api/mulok?provinsi=Jawa%20Timur&kabupaten_kota=Kota%20Surabaya`
- `GET /api/mulok/mulok-jatim-bj-fa/cp`
- `GET /api/mulok/mulok-surabaya-bj-fa/cp`
- `POST /api/generate-mulok`

Apply:
```bash
npm run db:migrate:remote
npm run deploy
```

Catatan sumber: Perwali Surabaya No. 17/2025 menetapkan Bahasa Jawa sebagai muatan lokal wajib SD/MI di Kota Surabaya, Fase A untuk kelas I-II, 2 JP/minggu atau 72 JP/tahun. Untuk daerah Jawa Timur lain, profil generik disediakan agar arsitektur siap, tetapi aplikasi harus memprioritaskan regulasi kabupaten/kota ketika tersedia.

# Sprint 3.3 - Wasis Basa Kelas 1
Menambahkan migration 0006 struktur buku dan 0007 pemetaan daftar isi Wasis Basa berdasarkan foto daftar isi milik pengguna.
API baru:
- GET /api/buku
- GET /api/buku/buku-wasis-basa-1/materi?semester=1
- GET /api/materi-buku/:id

Catatan: pemetaan `elemen` memakai elemen dominan yang dapat diinferensikan dari judul materi. Isi lengkap materi/soal tidak disalin. Pemetaan elemen dapat diperbaiki setelah halaman CP/tujuan pembelajaran buku tersedia.

# Sprint 4 Frontend Neumorphism
Frontend React + Vite ada di `frontend/` dan terhubung ke endpoint backend Sprint 3.3.

## Jalankan frontend
```bash
cd frontend
npm install
cp .env.example .env
# isi VITE_API_URL dengan URL Worker API
npm run dev
```

## Build frontend
```bash
npm run build
```
Production frontend deployment
...
UI mencakup Login/Register, Dashboard responsive, kuota AI Free, wizard Kurikulum Nasional/Bahasa Jawa, Wasis Basa per semester/wulangan/materi, generate AI, editor draf, Dokumen Saya dan Profil.

Catatan produksi: frontend dapat dideploy sebagai static assets di Cloudflare; untuk endpoint API lintas-domain, batasi CORS backend ke origin frontend setelah domain final diketahui.
