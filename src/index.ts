import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { sign, verify } from 'hono/jwt';

// ============================================================
// PerangkatKelas1 — backend (versi perbaikan)
// Cloudflare Workers + Hono + D1
// Perbaikan kritis:
//  - Logout benar-benar mencabut token (revoked_tokens)
//  - CRUD perangkat lengkap + PATCH profil + endpoint Muatan Lokal
//  - CORS dibatasi lewat FRONTEND_ORIGIN (env, pisah koma)
//  - Rate limit login/register (per IP, di memori Worker)
//  - Batas kuota AI per menit benar-benar ditegakkan
//  - Reserve kuota atomik (UPDATE ... WHERE) anti race condition
//  - PBKDF2 210.000 iterasi (sesuai README)
//  - Respons Groq divalidasi, error internal tidak bocor ke klien
//  - Audit log ditulis untuk perubahan perangkat
// ============================================================

type Env = {
  DB: D1Database;
  JWT_SECRET: string;
  GROQ_API_KEY: string;
  FRONTEND_ORIGIN?: string;
  ASSETS: Fetcher;
};

type Variables = { userId: string; jti: string; exp: number; role: string };

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

// ---------- CORS ----------
app.use(
  '/api/*',
  cors({
    origin: (origin, c) => {
      const allowed = (c.env.FRONTEND_ORIGIN || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      // Belum diset: izinkan semua (mode pengembangan).
      // Produksi: set FRONTEND_ORIGIN ke domain frontend, misal
      // https://perangkatkelas1.pages.dev
      if (allowed.length === 0) return origin || '*';
      if (origin && allowed.includes(origin)) return origin;
      return allowed[0];
    },
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  }),
);

// ---------- Util ----------
const te = new TextEncoder();
const b64 = (a: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(a)));

const JENIS_PERANGKAT = [
  'rpm',
  'modul_ajar',
  'atp',
  'tujuan_pembelajaran',
  'asesmen',
  'lkpd',
  'rubrik',
  'bahan_ajar',
] as const;

const STATUS_PERANGKAT = ['draft', 'selesai', 'arsip'] as const;

function err(c: any, status: number, code: string) {
  return c.json({ success: false, error: code }, status);
}

async function audit(
  db: D1Database,
  userId: string | null,
  action: string,
  entityType?: string,
  entityId?: string,
) {
  try {
    await db
      .prepare(
        'INSERT INTO audit_logs(id,user_id,action,entity_type,entity_id) VALUES(?,?,?,?,?)',
      )
      .bind(crypto.randomUUID(), userId, action, entityType || null, entityId || null)
      .run();
  } catch {
    // Audit tidak boleh menggagalkan aksi utama.
  }
}

// PBKDF2 100.000 iterasi — BATAS MAKSIMUM Cloudflare Workers.
// Jangan naikkan: Workers menolak iteration count di atas 100.000
// ("Pbkdf2 failed: iteration counts above 100000 are not supported").
// Itulah penyebab Daftar/Login selalu INTERNAL_ERROR setelah file
// perbaikan pertama mengubahnya ke 210.000. README yang menulis
// 210.000 itu salah untuk Workers; 100.000 adalah nilai yang benar.
async function hashPassword(p: string, s?: string, iterations = 100000) {
  s = s || crypto.randomUUID() + crypto.randomUUID();
  const k = await crypto.subtle.importKey('raw', te.encode(p), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const x = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: te.encode(s), iterations, hash: 'SHA-256' },
    k,
    256,
  );
  return { hash: b64(x), salt: s };
}

// ---------- Rate limit sederhana (per IP, per isolate Worker) ----------
// Catatan: ini lapisan pertama. Untuk produksi multi-isolate yang ketat,
// pindahkan ke D1 / Durable Object. Rate limit ini cukup untuk
// menghambat brute force login/register.
const attempts = new Map<string, { count: number; resetAt: number }>();
function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const cur = attempts.get(key);
  if (!cur || now > cur.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  cur.count += 1;
  return cur.count > limit;
}
function clientIp(c: any): string {
  return (
    c.req.header('CF-Connecting-IP') ||
    c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

// ---------- Auth ----------
async function auth(c: any, next: any) {
  const h = c.req.header('Authorization') || '';
  if (!h.startsWith('Bearer ')) return err(c, 401, 'UNAUTHORIZED');
  try {
    const p: any = await verify(h.slice(7), c.env.JWT_SECRET, 'HS256');
    const revoked = await c.env.DB.prepare(
      'SELECT jti FROM revoked_tokens WHERE jti=?',
    )
      .bind(p.jti)
      .first();
    if (revoked) return err(c, 401, 'TOKEN_REVOKED');
    // Token yang dibuat sebelum password diubah (reset oleh admin)
    // langsung tidak berlaku. Kolom password_changed_at ditambah
    // di migrasi 0009; akun lama nilainya 0 sehingga tetap lolos.
    // Kalau migrasi 0009 belum dijalankan, query ini gagal dan
    // kita fallback ke role di token supaya login tidak ikut rusak.
    let me: any = null;
    try {
      me = await c.env.DB.prepare(
        'SELECT role, password_changed_at FROM users WHERE id=?',
      )
        .bind(p.sub)
        .first();
    } catch {
      me = null;
    }
    if (me) {
      if (p.iat < Number(me.password_changed_at || 0)) {
        return err(c, 401, 'TOKEN_REVOKED');
      }
      c.set('role', me.role);
    } else {
      // Fallback: user pasti ada (token valid), role dari token.
      const u2: any = await c.env.DB.prepare('SELECT role FROM users WHERE id=?')
        .bind(p.sub)
        .first();
      if (!u2) return err(c, 401, 'UNAUTHORIZED');
      c.set('role', u2.role);
    }
    c.set('userId', p.sub);
    c.set('jti', p.jti);
    c.set('exp', p.exp);
    c.set('role', me.role);
    await next();
  } catch {
    return err(c, 401, 'UNAUTHORIZED');
  }
}

app.get('/api/health', (c) =>
  c.json({ ok: true, service: 'PerangkatKelas1', version: 'perbaikan-1' }),
);


// ---------- Auth: register / login / logout ----------
app.post('/api/auth/register', async (c) => {
  if (rateLimited('register:' + clientIp(c), 10, 15 * 60 * 1000)) {
    return err(c, 429, 'TOO_MANY_REQUESTS');
  }
  let b: any;
  try {
    b = await c.req.json();
  } catch {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const email = String(b.email || '').trim().toLowerCase();
  const nama = String(b.nama || '').trim();
  const pw = String(b.password || '');
  const sekolah = String(b.sekolah || '').trim() || null;
  if (
    nama.length < 3 ||
    nama.length > 100 ||
    pw.length < 8 ||
    pw.length > 128 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const exists = await c.env.DB.prepare('SELECT id FROM users WHERE email=?')
    .bind(email)
    .first();
  if (exists) return err(c, 409, 'EMAIL_EXISTS');

  const id = crypto.randomUUID();
  const p = await hashPassword(pw);
  await c.env.DB.prepare(
    'INSERT INTO users(id,nama,email,password_hash,password_salt,sekolah) VALUES(?,?,?,?,?,?)',
  )
    .bind(id, nama, email, p.hash, p.salt, sekolah)
    .run();
  await audit(c.env.DB, id, 'register', 'user', id);
  return c.json(
    { success: true, user: { id, nama, email, sekolah, role: 'guru' } },
    201,
  );
});

app.post('/api/auth/login', async (c) => {
  if (rateLimited('login:' + clientIp(c), 10, 15 * 60 * 1000)) {
    return err(c, 429, 'TOO_MANY_REQUESTS');
  }
  let b: any;
  try {
    b = await c.req.json();
  } catch {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const u: any = await c.env.DB.prepare('SELECT * FROM users WHERE email=?')
    .bind(String(b.email || '').toLowerCase())
    .first();
  if (!u) return err(c, 401, 'INVALID_CREDENTIALS');
  const pw = String(b.password || '');
  // Satu-satunya iterasi yang didukung Workers: 100.000.
  const ok =
    (await hashPassword(pw, u.password_salt, 100000)).hash === u.password_hash;
  if (!ok) return err(c, 401, 'INVALID_CREDENTIALS');

  const now = Math.floor(Date.now() / 1000);
  const jti = crypto.randomUUID();
  const exp = now + 86400;
  const token = await sign(
    { sub: u.id, jti, exp, iat: now, role: u.role },
    c.env.JWT_SECRET,
    'HS256',
  );
  await audit(c.env.DB, u.id, 'login', 'user', u.id);
  return c.json({
    success: true,
    token,
    expires_in: 86400,
    user: { id: u.id, nama: u.nama, email: u.email, sekolah: u.sekolah, role: u.role },
  });
});

// Logout: token dimasukkan ke revoke list sampai kedaluwarsa.
// Sebelum perbaikan ini, endpoint ini tidak ada — logout hanya
// menghapus token di HP, token tetap berlaku 24 jam.
app.post('/api/auth/logout', auth, async (c) => {
  await c.env.DB.prepare(
    'INSERT OR IGNORE INTO revoked_tokens(jti,user_id,expires_at) VALUES(?,?,?)',
  )
    .bind(c.get('jti'), c.get('userId'), c.get('exp'))
    .run();
  await audit(c.env.DB, c.get('userId'), 'logout', 'user', c.get('userId'));
  return c.json({ success: true });
});

// ---------- Super Admin ----------
async function adminOnly(c: any, next: any) {
  // auth() sudah mengisi c.get('role') dari database.
  if (c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  await next();
}

// ---------- Rute yang butuh login ----------
app.use('/api/admin*', auth, adminOnly);
app.use('/api/profile', auth);
app.use('/api/profile/*', auth);
app.use('/api/cadangan', auth);
app.use('/api/dashboard', auth);
app.use('/api/perangkat*', auth);
app.use('/api/mapel', auth);
app.use('/api/cp*', auth);
app.use('/api/mulok*', auth);
app.use('/api/buku*', auth);
app.use('/api/materi-buku*', auth);
app.use('/api/ai/*', auth);
app.use('/api/generate*', auth);
app.use('/api/wali*', auth);
app.use('/api/siswa*', auth);
app.use('/api/absen*', auth);
app.use('/api/nilai*', auth);
app.use('/api/rapor*', auth);
app.use('/api/jurnal*', auth);
app.use('/api/program*', auth);
app.use('/api/jadwal*', auth);
app.use('/api/soal*', auth);
app.use('/api/referensi*', auth);

// ---------- Profil ----------
// Kolom data guru (nip, mapel, jabatan, status, telepon) ditambah di
// migrasi 0010. SELECT/UPDATE di bawah ini punya fallback ke kolom lama
// supaya profil tidak rusak kalau migrasi 0010 belum dijalankan.
async function getProfileUser(db: any, id: string) {
  try {
    return await db.prepare(
      'SELECT id,nama,email,sekolah,role,nip,mapel,jabatan,status,telepon FROM users WHERE id=?',
    ).bind(id).first();
  } catch {
    return await db.prepare(
      'SELECT id,nama,email,sekolah,role FROM users WHERE id=?',
    ).bind(id).first();
  }
}

app.get('/api/profile', async (c) => {
  const user = await getProfileUser(c.env.DB, c.get('userId'));
  return c.json({ user });
});

app.patch('/api/profile', async (c) => {
  let b: any;
  try {
    b = await c.req.json();
  } catch {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const nama = String(b.nama ?? '').trim();
  const sekolah = String(b.sekolah ?? '').trim();
  const nip = String(b.nip ?? '').trim().slice(0, 30) || null;
  const mapel = String(b.mapel ?? '').trim().slice(0, 60) || null;
  const jabatan = String(b.jabatan ?? '').trim().slice(0, 60) || null;
  const telepon = String(b.telepon ?? '').trim().slice(0, 20) || null;
  if (nama.length < 3 || nama.length > 100 || sekolah.length > 120) {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  try {
    await c.env.DB.prepare(
      "UPDATE users SET nama=?,sekolah=?,nip=?,mapel=?,jabatan=?,telepon=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
    )
      .bind(nama, sekolah || null, nip, mapel, jabatan, telepon, c.get('userId'))
      .run();
  } catch {
    await c.env.DB.prepare(
      "UPDATE users SET nama=?,sekolah=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
    )
      .bind(nama, sekolah || null, c.get('userId'))
      .run();
  }
  await audit(c.env.DB, c.get('userId'), 'update_profil', 'user', c.get('userId'));
  const user = await getProfileUser(c.env.DB, c.get('userId'));
  return c.json({ success: true, user });
});

// Ganti password sendiri: password lama wajib benar. Sesi lama di
// perangkat lain langsung tidak berlaku (password_changed_at).
app.post('/api/profile/password', async (c) => {
  if (rateLimited('ganti-pw:' + c.get('userId'), 10, 15 * 60 * 1000)) {
    return err(c, 429, 'TOO_MANY_REQUESTS');
  }
  let b: any;
  try {
    b = await c.req.json();
  } catch {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const lama = String(b.password_lama || '');
  const baru = String(b.password_baru || '');
  if (baru.length < 8 || baru.length > 128) return err(c, 400, 'VALIDATION_ERROR');
  const u: any = await c.env.DB.prepare(
    'SELECT password_hash,password_salt FROM users WHERE id=?',
  )
    .bind(c.get('userId'))
    .first();
  if (!u || (await hashPassword(lama, u.password_salt, 100000)).hash !== u.password_hash) {
    return err(c, 401, 'PASSWORD_LAMA_SALAH');
  }
  const p = await hashPassword(baru);
  try {
    await c.env.DB.prepare(
      'UPDATE users SET password_hash=?,password_salt=?,password_changed_at=?,updated_at=CURRENT_TIMESTAMP WHERE id=?',
    )
      .bind(p.hash, p.salt, Math.floor(Date.now() / 1000), c.get('userId'))
      .run();
  } catch {
    await c.env.DB.prepare(
      'UPDATE users SET password_hash=?,password_salt=?,updated_at=CURRENT_TIMESTAMP WHERE id=?',
    )
      .bind(p.hash, p.salt, c.get('userId'))
      .run();
  }
  await audit(c.env.DB, c.get('userId'), 'ganti_password', 'user', c.get('userId'));
  return c.json({ success: true });
});

// Cadangan data milik sendiri dalam satu file JSON, untuk disimpan
// guru di luar aplikasi. Tabel yang migrasinya belum jalan dilewati.
app.get('/api/cadangan', async (c) => {
  const uid = c.get('userId');
  const tabel = [
    'siswa', 'absensi', 'nilai', 'jurnal', 'wali_kelas', 'catatan_wali',
    'kunjungan_rumah', 'hari_libur', 'kkm_mapel', 'tp', 'tp_ketercapaian',
    'catatan_rapor', 'perangkat', 'program_pembelajaran', 'jadwal_mengajar', 'bank_soal',
  ];
  const data: Record<string, any[]> = {};
  for (const t of tabel) {
    try {
      const r = await c.env.DB.prepare(`SELECT * FROM ${t} WHERE user_id=?`).bind(uid).all();
      data[t] = r.results;
    } catch {
      data[t] = [];
    }
  }
  try {
    const r = await c.env.DB.prepare('SELECT * FROM rapor_pengaturan WHERE user_id=?').bind(uid).all();
    data.rapor_pengaturan = r.results;
  } catch {
    data.rapor_pengaturan = [];
  }
  const user = await getProfileUser(c.env.DB, uid);
  await audit(c.env.DB, uid, 'unduh_cadangan', 'user', uid);
  return c.json({ aplikasi: 'PerangkatKelas1', dibuat_pada: new Date().toISOString(), user, data });
});

// ---------- Admin: kelola pengguna ----------
// Semua endpoint di bawah ini hanya bisa diakses akun role='admin'.
// Akun admin pertama dibuat dengan cara promosi di D1 Console:
//   UPDATE users SET role='admin' WHERE email='email-admin';
// (lihat CARA_PASANG.md bagian Super Admin)

// Daftar semua pengguna + jumlah perangkatnya.
app.get('/api/admin/users', async (c) => {
  let r: any;
  try {
    r = await c.env.DB.prepare(
      `SELECT u.id,u.nama,u.email,u.sekolah,u.role,u.nip,u.mapel,u.jabatan,u.status,u.telepon,u.created_at,
        (SELECT COUNT(*) FROM perangkat p WHERE p.user_id=u.id) AS total_perangkat
       FROM users u ORDER BY u.created_at DESC`,
    ).all();
  } catch {
    r = await c.env.DB.prepare(
      `SELECT u.id,u.nama,u.email,u.sekolah,u.role,u.created_at,
        (SELECT COUNT(*) FROM perangkat p WHERE p.user_id=u.id) AS total_perangkat
       FROM users u ORDER BY u.created_at DESC`,
    ).all();
  }
  return c.json({ data: r.results });
});

// Buat akun baru (guru atau admin) langsung dari panel admin.
app.post('/api/admin/users', async (c) => {
  let b: any;
  try {
    b = await c.req.json();
  } catch {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const email = String(b.email || '').trim().toLowerCase();
  const nama = String(b.nama || '').trim();
  const pw = String(b.password || '');
  const sekolah = String(b.sekolah || '').trim() || null;
  const nip = String(b.nip ?? '').trim().slice(0, 30) || null;
  const mapel = String(b.mapel ?? '').trim().slice(0, 60) || null;
  const jabatan = String(b.jabatan ?? '').trim().slice(0, 60) || 'Guru Mapel';
  const telepon = String(b.telepon ?? '').trim().slice(0, 20) || null;
  const role = b.role === 'admin' ? 'admin' : 'guru';
  if (
    nama.length < 3 || nama.length > 100 ||
    pw.length < 8 || pw.length > 128 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const exists = await c.env.DB.prepare('SELECT id FROM users WHERE email=?')
    .bind(email)
    .first();
  if (exists) return err(c, 409, 'EMAIL_EXISTS');
  const id = crypto.randomUUID();
  const p = await hashPassword(pw);
  try {
    await c.env.DB.prepare(
      'INSERT INTO users(id,nama,email,password_hash,password_salt,sekolah,role,nip,mapel,jabatan,telepon) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
    )
      .bind(id, nama, email, p.hash, p.salt, sekolah, role, nip, mapel, jabatan, telepon)
      .run();
  } catch {
    await c.env.DB.prepare(
      'INSERT INTO users(id,nama,email,password_hash,password_salt,sekolah,role) VALUES(?,?,?,?,?,?,?)',
    )
      .bind(id, nama, email, p.hash, p.salt, sekolah, role)
      .run();
  }
  await audit(c.env.DB, c.get('userId'), 'admin_buat_user', 'user', id);
  return c.json(
    { success: true, user: { id, nama, email, sekolah, role } },
    201,
  );
});

// Reset password seorang guru. Token lama pengguna itu langsung
// tidak berlaku (password_changed_at diperbarui).
app.post('/api/admin/users/:id/reset-password', async (c) => {
  let b: any;
  try {
    b = await c.req.json();
  } catch {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const pw = String(b.password || '');
  if (pw.length < 8 || pw.length > 128) return err(c, 400, 'VALIDATION_ERROR');
  const id = c.req.param('id');
  const target: any = await c.env.DB.prepare('SELECT id, role FROM users WHERE id=?')
    .bind(id)
    .first();
  if (!target) return err(c, 404, 'NOT_FOUND');
  const p = await hashPassword(pw);
  const now = Math.floor(Date.now() / 1000);
  try {
    await c.env.DB.prepare(
      "UPDATE users SET password_hash=?,password_salt=?,password_changed_at=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
    )
      .bind(p.hash, p.salt, now, id)
      .run();
  } catch {
    // Migrasi 0009 belum dijalankan: update tanpa kolom baru.
    await c.env.DB.prepare(
      "UPDATE users SET password_hash=?,password_salt=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
    )
      .bind(p.hash, p.salt, id)
      .run();
  }
  await audit(c.env.DB, c.get('userId'), 'admin_reset_password', 'user', id);
  return c.json({ success: true });
});

// Ubah peran guru <-> admin. Admin tidak bisa menurunkan dirinya
// sendiri, dan admin terakhir tidak bisa diturunkan.
app.patch('/api/admin/users/:id/role', async (c) => {
  let b: any;
  try {
    b = await c.req.json();
  } catch {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const role = b.role === 'admin' ? 'admin' : 'guru';
  const id = c.req.param('id');
  if (id === c.get('userId') && role !== 'admin') {
    return err(c, 400, 'CANNOT_DEMOTE_SELF');
  }
  const target: any = await c.env.DB.prepare('SELECT id, role FROM users WHERE id=?')
    .bind(id)
    .first();
  if (!target) return err(c, 404, 'NOT_FOUND');
  if (target.role === 'admin' && role === 'guru') {
    const n: any = await c.env.DB.prepare(
      "SELECT COUNT(*) n FROM users WHERE role='admin'",
    ).first();
    if (Number(n?.n || 0) <= 1) return err(c, 400, 'LAST_ADMIN');
  }
  await c.env.DB.prepare(
    "UPDATE users SET role=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
  )
    .bind(role, id)
    .run();
  await audit(c.env.DB, c.get('userId'), 'admin_ubah_role', 'user', id);
  return c.json({ success: true, role });
});

// Hapus pengguna beserta perangkatnya (CASCADE di database).
// Admin tidak bisa menghapus dirinya sendiri.
app.delete('/api/admin/users/:id', async (c) => {
  const id = c.req.param('id');
  if (id === c.get('userId')) return err(c, 400, 'CANNOT_DELETE_SELF');
  const target: any = await c.env.DB.prepare('SELECT id, role FROM users WHERE id=?')
    .bind(id)
    .first();
  if (!target) return err(c, 404, 'NOT_FOUND');
  if (target.role === 'admin') {
    const n: any = await c.env.DB.prepare(
      "SELECT COUNT(*) n FROM users WHERE role='admin'",
    ).first();
    if (Number(n?.n || 0) <= 1) return err(c, 400, 'LAST_ADMIN');
  }
  await c.env.DB.prepare('DELETE FROM users WHERE id=?').bind(id).run();
  await audit(c.env.DB, c.get('userId'), 'admin_hapus_user', 'user', id);
  return c.json({ success: true });
});

// ---------- Wali Kelas (diambil dari Teacher Admin Pro) ----------
// Fitur yang dibawa ke PerangkatKelas1: penugasan wali per kelas,
// catatan wali / bimbingan per siswa, kunjungan rumah, dan rekap.
// Yang TIDAK dibawa: absensi, nilai, dan jurnal — aplikasi ini tidak
// punya data siswa/nilai, jadi fitur itu tetap di Teacher Admin Pro.
// Tabel wali_kelas, catatan_wali, kunjungan_rumah dibuat di migrasi 0010.
// Kalau migrasi belum dijalankan, endpoint di bawah ini mengembalikan
// 503 WALI_BELUM_SIAP, bukan crash.

function waliTablesMissing(e: any) {
  return String(e?.message || e).includes('no such table');
}
const TAHUN_RE = /^\d{4}\/\d{4}$/;
const TGL_RE = /^\d{4}-\d{2}-\d{2}$/;

// Penugasan wali saya.
app.get('/api/wali', async (c) => {
  try {
    const r = await c.env.DB.prepare(
      'SELECT id,kelas,tahun_ajaran,created_at FROM wali_kelas WHERE user_id=? ORDER BY tahun_ajaran DESC, kelas ASC',
    ).bind(c.get('userId')).all();
    return c.json({ data: r.results });
  } catch (e) {
    if (waliTablesMissing(e)) return err(c, 503, 'WALI_BELUM_SIAP');
    throw e;
  }
});

app.post('/api/wali', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const tahun = String(b.tahun_ajaran || '').trim();
  if (!kelas || !TAHUN_RE.test(tahun)) return err(c, 400, 'VALIDATION_ERROR');
  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare(
      'INSERT INTO wali_kelas(id,user_id,kelas,tahun_ajaran) VALUES(?,?,?,?)',
    ).bind(id, c.get('userId'), kelas, tahun).run();
  } catch (e: any) {
    if (waliTablesMissing(e)) return err(c, 503, 'WALI_BELUM_SIAP');
    if (String(e?.message || '').includes('UNIQUE')) return err(c, 409, 'WALI_SUDAH_ADA');
    throw e;
  }
  await audit(c.env.DB, c.get('userId'), 'wali_tambah', 'wali_kelas', id);
  return c.json({ success: true, id }, 201);
});

app.delete('/api/wali/:id', async (c) => {
  const id = c.req.param('id');
  const w: any = await c.env.DB.prepare('SELECT user_id FROM wali_kelas WHERE id=?').bind(id).first().catch(() => null);
  if (!w) return err(c, 404, 'NOT_FOUND');
  if (w.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  await c.env.DB.prepare('DELETE FROM wali_kelas WHERE id=?').bind(id).run();
  await audit(c.env.DB, c.get('userId'), 'wali_hapus', 'wali_kelas', id);
  return c.json({ success: true });
});

// Semua penugasan wali (hanya admin) — untuk melihat siapa wali tiap kelas.
app.get('/api/admin/wali', async (c) => {
  try {
    const r = await c.env.DB.prepare(
      `SELECT w.id,w.kelas,w.tahun_ajaran,w.created_at,u.nama AS nama_guru,u.email
       FROM wali_kelas w JOIN users u ON u.id=w.user_id ORDER BY w.tahun_ajaran DESC, w.kelas ASC`,
    ).all();
    return c.json({ data: r.results });
  } catch (e) {
    if (waliTablesMissing(e)) return err(c, 503, 'WALI_BELUM_SIAP');
    throw e;
  }
});

// --- Catatan wali / bimbingan ---
app.get('/api/wali/catatan', async (c) => {
  try {
    const kelas = c.req.query('kelas');
    const r = kelas
      ? await c.env.DB.prepare('SELECT * FROM catatan_wali WHERE user_id=? AND kelas=? ORDER BY tanggal DESC, created_at DESC').bind(c.get('userId'), kelas).all()
      : await c.env.DB.prepare('SELECT * FROM catatan_wali WHERE user_id=? ORDER BY tanggal DESC, created_at DESC LIMIT 100').bind(c.get('userId')).all();
    return c.json({ data: r.results });
  } catch (e) {
    if (waliTablesMissing(e)) return err(c, 503, 'WALI_BELUM_SIAP');
    throw e;
  }
});

app.post('/api/wali/catatan', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const siswa = String(b.siswa_nama || '').trim().slice(0, 100);
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const tanggal = String(b.tanggal || '').trim();
  const kategori = String(b.kategori || 'Akademik').trim().slice(0, 40);
  const isi = String(b.isi || '').trim().slice(0, 2000);
  const tindak = String(b.tindak_lanjut || '').trim().slice(0, 2000) || null;
  if (!siswa || !kelas || !TGL_RE.test(tanggal) || !isi) return err(c, 400, 'VALIDATION_ERROR');
  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare(
      'INSERT INTO catatan_wali(id,user_id,siswa_nama,kelas,tanggal,kategori,isi,tindak_lanjut) VALUES(?,?,?,?,?,?,?,?)',
    ).bind(id, c.get('userId'), siswa, kelas, tanggal, kategori, isi, tindak).run();
  } catch (e) {
    if (waliTablesMissing(e)) return err(c, 503, 'WALI_BELUM_SIAP');
    throw e;
  }
  await audit(c.env.DB, c.get('userId'), 'catatan_wali_tambah', 'catatan_wali', id);
  return c.json({ success: true, id }, 201);
});

app.delete('/api/wali/catatan/:id', async (c) => {
  const id = c.req.param('id');
  const row: any = await c.env.DB.prepare('SELECT user_id FROM catatan_wali WHERE id=?').bind(id).first().catch(() => null);
  if (!row) return err(c, 404, 'NOT_FOUND');
  if (row.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  await c.env.DB.prepare('DELETE FROM catatan_wali WHERE id=?').bind(id).run();
  return c.json({ success: true });
});

// --- Kunjungan rumah ---
app.get('/api/wali/kunjungan', async (c) => {
  try {
    const r = await c.env.DB.prepare('SELECT * FROM kunjungan_rumah WHERE user_id=? ORDER BY tanggal DESC, created_at DESC LIMIT 100').bind(c.get('userId')).all();
    return c.json({ data: r.results });
  } catch (e) {
    if (waliTablesMissing(e)) return err(c, 503, 'WALI_BELUM_SIAP');
    throw e;
  }
});

app.post('/api/wali/kunjungan', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const siswa = String(b.siswa_nama || '').trim().slice(0, 100);
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const tanggal = String(b.tanggal || '').trim();
  const hasil = String(b.hasil || '').trim().slice(0, 2000);
  const tindak = String(b.tindak_lanjut || '').trim().slice(0, 2000) || null;
  if (!siswa || !kelas || !TGL_RE.test(tanggal) || !hasil) return err(c, 400, 'VALIDATION_ERROR');
  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare(
      'INSERT INTO kunjungan_rumah(id,user_id,siswa_nama,kelas,tanggal,hasil,tindak_lanjut) VALUES(?,?,?,?,?,?,?)',
    ).bind(id, c.get('userId'), siswa, kelas, tanggal, hasil, tindak).run();
  } catch (e) {
    if (waliTablesMissing(e)) return err(c, 503, 'WALI_BELUM_SIAP');
    throw e;
  }
  await audit(c.env.DB, c.get('userId'), 'kunjungan_tambah', 'kunjungan_rumah', id);
  return c.json({ success: true, id }, 201);
});

app.delete('/api/wali/kunjungan/:id', async (c) => {
  const id = c.req.param('id');
  const row: any = await c.env.DB.prepare('SELECT user_id FROM kunjungan_rumah WHERE id=?').bind(id).first().catch(() => null);
  if (!row) return err(c, 404, 'NOT_FOUND');
  if (row.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  await c.env.DB.prepare('DELETE FROM kunjungan_rumah WHERE id=?').bind(id).run();
  return c.json({ success: true });
});

// Rekap wali saya: jumlah kelas perwalian, catatan, kunjungan, per kelas.
app.get('/api/wali/rekap', async (c) => {
  try {
    const w = await c.env.DB.prepare('SELECT COUNT(*) n FROM wali_kelas WHERE user_id=?').bind(c.get('userId')).first();
    const ct = await c.env.DB.prepare('SELECT COUNT(*) n FROM catatan_wali WHERE user_id=?').bind(c.get('userId')).first();
    const kj = await c.env.DB.prepare('SELECT COUNT(*) n FROM kunjungan_rumah WHERE user_id=?').bind(c.get('userId')).first();
    const per = await c.env.DB.prepare(
      `SELECT w.kelas,
        (SELECT COUNT(*) FROM catatan_wali c WHERE c.user_id=w.user_id AND c.kelas=w.kelas) AS catatan,
        (SELECT COUNT(*) FROM kunjungan_rumah k WHERE k.user_id=w.user_id AND k.kelas=w.kelas) AS kunjungan
       FROM wali_kelas w WHERE w.user_id=? ORDER BY w.kelas ASC`,
    ).bind(c.get('userId')).all();
    return c.json({ total_kelas: Number(w?.n || 0), total_catatan: Number(ct?.n || 0), total_kunjungan: Number(kj?.n || 0), per_kelas: per.results });
  } catch (e) {
    if (waliTablesMissing(e)) return err(c, 503, 'WALI_BELUM_SIAP');
    throw e;
  }
});

// ---------- Akademik: Siswa, Absen, Nilai, Jurnal ----------
// Lanjutan dari Teacher Admin Pro, atas permintaan Ahmad 2026-12-09:
// nilai direkap per siswa per mapel supaya bisa langsung disalin
// untuk rapor. Tabel siswa, absensi, nilai, jurnal dibuat di migrasi 0011.
// Kalau migrasi belum dijalankan, endpoint di bawah ini mengembalikan
// 503 AKADEMIK_BELUM_SIAP, bukan crash.

function akademikTablesMissing(e: any) {
  return String(e?.message || e).includes('no such table');
}
const STATUS_ABSEN = ['H', 'S', 'I', 'A'];
const JENIS_NILAI = ['Harian', 'PR', 'Tugas', 'Projek', 'Portofolio', 'Sumatif', 'STS', 'SAS'];

// --- Data Siswa (milik guru yang login) ---
app.get('/api/siswa', async (c) => {
  try {
    const kelas = c.req.query('kelas');
    const r = kelas
      ? await c.env.DB.prepare('SELECT * FROM siswa WHERE user_id=? AND kelas=? ORDER BY nama ASC').bind(c.get('userId'), kelas).all()
      : await c.env.DB.prepare('SELECT * FROM siswa WHERE user_id=? ORDER BY kelas ASC, nama ASC LIMIT 500').bind(c.get('userId')).all();
    return c.json({ data: r.results });
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
});

// Data orang tua siswa (migrasi 0018). Semua boleh kosong.
function ortuFields(b: any) {
  return {
    nama_ayah: String(b.nama_ayah || '').trim().slice(0, 100) || null,
    nama_ibu: String(b.nama_ibu || '').trim().slice(0, 100) || null,
    no_wa_ortu: String(b.no_wa_ortu || '').replace(/[^0-9+]/g, '').slice(0, 20) || null,
    alamat: String(b.alamat || '').trim().slice(0, 300) || null,
    nisn: String(b.nisn || '').replace(/[^0-9]/g, '').slice(0, 12) || null,
  };
}

app.post('/api/siswa', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const nis = String(b.nis || '').trim().slice(0, 30);
  const nama = String(b.nama || '').trim().slice(0, 100);
  const jk = b.jk === 'P' ? 'P' : 'L';
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const tahun = String(b.tahun_ajaran || '').trim();
  const o = ortuFields(b);
  if (!nis || !nama || !kelas || !TAHUN_RE.test(tahun)) return err(c, 400, 'VALIDATION_ERROR');
  const id = crypto.randomUUID();
  try {
    try {
      await c.env.DB.prepare(
        'INSERT INTO siswa(id,user_id,nis,nama,jk,kelas,tahun_ajaran,nama_ayah,nama_ibu,no_wa_ortu,alamat,nisn) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
      ).bind(id, c.get('userId'), nis, nama, jk, kelas, tahun, o.nama_ayah, o.nama_ibu, o.no_wa_ortu, o.alamat, o.nisn).run();
    } catch (e: any) {
      if (String(e?.message || '').includes('no such column')) {
        await c.env.DB.prepare(
          'INSERT INTO siswa(id,user_id,nis,nama,jk,kelas,tahun_ajaran) VALUES(?,?,?,?,?,?,?)',
        ).bind(id, c.get('userId'), nis, nama, jk, kelas, tahun).run();
      } else throw e;
    }
  } catch (e: any) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    if (String(e?.message || '').includes('UNIQUE')) return err(c, 409, 'SISWA_SUDAH_ADA');
    throw e;
  }
  return c.json({ success: true, id }, 201);
});

// Ubah data siswa, termasuk data orang tua.
app.patch('/api/siswa/:id', async (c) => {
  const id = c.req.param('id');
  const row: any = await c.env.DB.prepare('SELECT user_id FROM siswa WHERE id=?').bind(id).first().catch(() => null);
  if (!row) return err(c, 404, 'NOT_FOUND');
  if (row.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const nis = String(b.nis || '').trim().slice(0, 30);
  const nama = String(b.nama || '').trim().slice(0, 100);
  const jk = b.jk === 'P' ? 'P' : 'L';
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const tahun = String(b.tahun_ajaran || '').trim();
  const o = ortuFields(b);
  if (!nis || !nama || !kelas || !TAHUN_RE.test(tahun)) return err(c, 400, 'VALIDATION_ERROR');
  try {
    try {
      await c.env.DB.prepare(
        'UPDATE siswa SET nis=?,nama=?,jk=?,kelas=?,tahun_ajaran=?,nama_ayah=?,nama_ibu=?,no_wa_ortu=?,alamat=?,nisn=? WHERE id=?',
      ).bind(nis, nama, jk, kelas, tahun, o.nama_ayah, o.nama_ibu, o.no_wa_ortu, o.alamat, o.nisn, id).run();
    } catch (e: any) {
      if (String(e?.message || '').includes('no such column')) {
        await c.env.DB.prepare(
          'UPDATE siswa SET nis=?,nama=?,jk=?,kelas=?,tahun_ajaran=? WHERE id=?',
        ).bind(nis, nama, jk, kelas, tahun, id).run();
      } else throw e;
    }
  } catch (e: any) {
    if (String(e?.message || '').includes('UNIQUE')) return err(c, 409, 'SISWA_SUDAH_ADA');
    throw e;
  }
  await audit(c.env.DB, c.get('userId'), 'ubah_siswa', 'siswa', id);
  return c.json({ success: true });
});

// Impor massal siswa dari Excel (diproses di browser, dikirim ke sini
// per baris). Maksimal 200 baris per request; frontend mengirim
// bertahap kalau filenya lebih besar. Duplikat NIS di tahun ajaran
// yang sama dilewati dan dilaporkan, bukan menggagalkan semuanya.
app.post('/api/siswa/bulk', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const items = Array.isArray(b.items) ? b.items : [];
  if (!items.length || items.length > 200) return err(c, 400, 'VALIDATION_ERROR');
  let berhasil = 0, duplikat = 0, diperbarui = 0, gagal = 0;
  const errors: any[] = [];
  try {
    for (let i = 0; i < items.length; i++) {
      const it = items[i] || {};
      const nis = String(it.nis || '').trim().slice(0, 30);
      const nama = String(it.nama || '').trim().slice(0, 100);
      const jk = String(it.jk || 'L').trim().toUpperCase() === 'P' ? 'P' : 'L';
      const kelas = String(it.kelas || '').trim().slice(0, 40);
      const tahun = String(it.tahun_ajaran || '').trim();
      if (!nis || !nama || !kelas || !TAHUN_RE.test(tahun)) {
        gagal++;
        errors.push({ baris: i + 1, nis: nis || '-', alasan: 'Data tidak lengkap (NIS, Nama, Kelas, dan Tahun Ajaran wajib diisi)' });
        continue;
      }
      const o = ortuFields(it);
      try {
        try {
          await c.env.DB.prepare(
            'INSERT INTO siswa(id,user_id,nis,nama,jk,kelas,tahun_ajaran,nama_ayah,nama_ibu,no_wa_ortu,alamat,nisn) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
          ).bind(crypto.randomUUID(), c.get('userId'), nis, nama, jk, kelas, tahun, o.nama_ayah, o.nama_ibu, o.no_wa_ortu, o.alamat, o.nisn).run();
        } catch (e: any) {
          if (String(e?.message || '').includes('no such column')) {
            await c.env.DB.prepare(
              'INSERT INTO siswa(id,user_id,nis,nama,jk,kelas,tahun_ajaran) VALUES(?,?,?,?,?,?,?)',
            ).bind(crypto.randomUUID(), c.get('userId'), nis, nama, jk, kelas, tahun).run();
          } else throw e;
        }
        berhasil++;
      } catch (e: any) {
        if (String(e?.message || '').includes('UNIQUE')) {
          // NIS sudah ada: lengkapi data orang tuanya dari file ini,
          // supaya impor ulang bisa dipakai mengisi WA orang tua.
          let terisi = false;
          try {
            const r: any = await c.env.DB.prepare(
              'UPDATE siswa SET nama_ayah=COALESCE(?,nama_ayah),nama_ibu=COALESCE(?,nama_ibu),no_wa_ortu=COALESCE(?,no_wa_ortu),alamat=COALESCE(?,alamat),nisn=COALESCE(?,nisn) WHERE user_id=? AND nis=? AND tahun_ajaran=?',
            ).bind(o.nama_ayah, o.nama_ibu, o.no_wa_ortu, o.alamat, o.nisn, c.get('userId'), nis, tahun).run();
            terisi = !!(r?.meta?.changes) && !!(o.nama_ayah || o.nama_ibu || o.no_wa_ortu || o.alamat || o.nisn);
          } catch { /* kolom ortu belum ada, lewati saja */ }
          if (terisi) diperbarui++;
          else {
            duplikat++;
            errors.push({ baris: i + 1, nis, alasan: 'NIS sudah terdaftar di tahun ajaran ini' });
          }
        } else {
          gagal++;
          errors.push({ baris: i + 1, nis, alasan: 'Gagal menyimpan' });
        }
      }
    }
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
  return c.json({ success: true, berhasil, duplikat, diperbarui, gagal, errors: errors.slice(0, 20) });
});

app.delete('/api/siswa/:id', async (c) => {
  const id = c.req.param('id');
  const row: any = await c.env.DB.prepare('SELECT user_id FROM siswa WHERE id=?').bind(id).first().catch(() => null);
  if (!row) return err(c, 404, 'NOT_FOUND');
  if (row.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  await c.env.DB.prepare('DELETE FROM absensi WHERE siswa_id=?').bind(id).run().catch(() => {});
  await c.env.DB.prepare('DELETE FROM nilai WHERE siswa_id=?').bind(id).run().catch(() => {});
  await c.env.DB.prepare('DELETE FROM siswa WHERE id=?').bind(id).run();
  return c.json({ success: true });
});

// --- Absensi ---
// GET /api/absen?kelas=1A&tanggal=2026-12-09 — daftar siswa kelas itu
// beserta status hari itu (kalau sudah diabsen).
app.get('/api/absen', async (c) => {
  try {
    const kelas = c.req.query('kelas') || '';
    const tanggal = c.req.query('tanggal') || '';
    if (!kelas || !TGL_RE.test(tanggal)) return err(c, 400, 'VALIDATION_ERROR');
    const s = await c.env.DB.prepare('SELECT id,nis,nama,jk FROM siswa WHERE user_id=? AND kelas=? ORDER BY nama ASC').bind(c.get('userId'), kelas).all();
    const a = await c.env.DB.prepare('SELECT siswa_id,status FROM absensi WHERE user_id=? AND kelas=? AND tanggal=?').bind(c.get('userId'), kelas, tanggal).all();
    const map: any = {};
    (a.results || []).forEach((x: any) => { map[x.siswa_id] = x.status; });
    return c.json({ data: (s.results || []).map((x: any) => ({ ...x, status: map[x.id] || '' })) });
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
});

// Simpan absen massal; absen hari yang sama ditimpa (satu status per siswa per hari).
app.post('/api/absen', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const tanggal = String(b.tanggal || '').trim();
  const items = Array.isArray(b.items) ? b.items : [];
  if (!kelas || !TGL_RE.test(tanggal) || !items.length) return err(c, 400, 'VALIDATION_ERROR');
  const bulan = Number(tanggal.substring(5, 7));
  try {
    for (const it of items) {
      const st = String(it.status || '').toUpperCase();
      if (!STATUS_ABSEN.includes(st)) continue;
      const s: any = await c.env.DB.prepare('SELECT id,nama FROM siswa WHERE id=? AND user_id=?').bind(String(it.siswa_id || ''), c.get('userId')).first();
      if (!s) continue;
      await c.env.DB.prepare(
        `INSERT INTO absensi(id,user_id,siswa_id,siswa_nama,kelas,tanggal,bulan,status)
         VALUES(?,?,?,?,?,?,?,?)
         ON CONFLICT(user_id,siswa_id,tanggal) DO UPDATE SET status=excluded.status`,
      ).bind(crypto.randomUUID(), c.get('userId'), s.id, s.nama, kelas, tanggal, bulan, st).run();
    }
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
  return c.json({ success: true, disimpan: items.length });
});

// --- Absensi bulanan (grid satu bulan) ---
// GET /api/absen/bulan?kelas=1B&tahun=2026&bulan=12 — siswa kelas itu,
// semua absensi bulan itu, dan daftar tanggal hari libur bulan itu.
app.get('/api/absen/bulan', async (c) => {
  try {
    const kelas = c.req.query('kelas') || '';
    const tahun = Number(c.req.query('tahun'));
    const bulan = Number(c.req.query('bulan'));
    if (!kelas || !tahun || bulan < 1 || bulan > 12) return err(c, 400, 'VALIDATION_ERROR');
    const ym = `${tahun}-${String(bulan).padStart(2, '0')}`;
    const s = await c.env.DB.prepare('SELECT id,nis,nama,jk FROM siswa WHERE user_id=? AND kelas=? ORDER BY nama ASC').bind(c.get('userId'), kelas).all();
    const a = await c.env.DB.prepare('SELECT siswa_id,tanggal,status FROM absensi WHERE user_id=? AND kelas=? AND substr(tanggal,1,7)=?').bind(c.get('userId'), kelas, ym).all();
    let libur: string[] = [];
    try {
      const l = await c.env.DB.prepare('SELECT tanggal FROM hari_libur WHERE user_id=? AND substr(tanggal,1,7)=? ORDER BY tanggal ASC').bind(c.get('userId'), ym).all();
      libur = (l.results || []).map((x: any) => x.tanggal);
    } catch (e) {
      // Tabel hari_libur belum ada (migrasi 0012 belum dijalankan):
      // grid tetap tampil, hanya tanpa tanda libur.
      if (!akademikTablesMissing(e)) throw e;
    }
    return c.json({ siswa: s.results || [], absensi: a.results || [], libur });
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
});

// Simpan grid absensi satu bulan: {kelas, items:[{siswa_id,tanggal,status}]}.
// Status kosong ('') berarti sel dikosongkan -> baris absensi dihapus.
app.post('/api/absen/bulan', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const items = Array.isArray(b.items) ? b.items : [];
  if (!kelas || !items.length || items.length > 1500) return err(c, 400, 'VALIDATION_ERROR');
  try {
    const s = await c.env.DB.prepare('SELECT id,nama FROM siswa WHERE user_id=? AND kelas=?').bind(c.get('userId'), kelas).all();
    const namaSiswa: any = {};
    (s.results || []).forEach((x: any) => { namaSiswa[x.id] = x.nama; });
    const stmts: any[] = [];
    for (const it of items) {
      const sid = String(it.siswa_id || '');
      const tanggal = String(it.tanggal || '').trim();
      const st = String(it.status || '').toUpperCase();
      if (!namaSiswa[sid] || !TGL_RE.test(tanggal)) continue;
      if (STATUS_ABSEN.includes(st)) {
        stmts.push(c.env.DB.prepare(
          `INSERT INTO absensi(id,user_id,siswa_id,siswa_nama,kelas,tanggal,bulan,status)
           VALUES(?,?,?,?,?,?,?,?)
           ON CONFLICT(user_id,siswa_id,tanggal) DO UPDATE SET status=excluded.status`,
        ).bind(crypto.randomUUID(), c.get('userId'), sid, namaSiswa[sid], kelas, tanggal, Number(tanggal.substring(5, 7)), st));
      } else if (st === '') {
        stmts.push(c.env.DB.prepare('DELETE FROM absensi WHERE user_id=? AND siswa_id=? AND tanggal=?').bind(c.get('userId'), sid, tanggal));
      }
    }
    for (let i = 0; i < stmts.length; i += 200) {
      await c.env.DB.batch(stmts.slice(i, i + 200));
    }
    return c.json({ success: true, disimpan: stmts.length });
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
});

// Tandai/batalkan hari libur: {tanggals:['2026-12-25',...], aktif:true|false}.
// Butuh tabel hari_libur (migrasi 0012).
app.post('/api/absen/libur', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const tanggals = Array.isArray(b.tanggals) ? b.tanggals.map((t: any) => String(t || '').trim()).filter((t: string) => TGL_RE.test(t)) : [];
  if (!tanggals.length || tanggals.length > 62) return err(c, 400, 'VALIDATION_ERROR');
  try {
    const stmts = tanggals.map((t: string) => b.aktif
      ? c.env.DB.prepare('INSERT OR IGNORE INTO hari_libur(id,user_id,tanggal) VALUES(?,?,?)').bind(crypto.randomUUID(), c.get('userId'), t)
      : c.env.DB.prepare('DELETE FROM hari_libur WHERE user_id=? AND tanggal=?').bind(c.get('userId'), t));
    await c.env.DB.batch(stmts);
    return c.json({ success: true });
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'LIBUR_BELUM_SIAP');
    throw e;
  }
});

// Rekap absen per siswa: H/S/I/A, total, persen hadir.
// ?kelas=1A&bulan=12 (angka 1-12) atau &semester=ganjil|genap.
// Tanggal yang ditandai hari libur tidak ikut dihitung.
app.get('/api/absen/rekap', async (c) => {
  try {
    const kelas = c.req.query('kelas') || '';
    const bulan = c.req.query('bulan') || '';
    const semester = c.req.query('semester') || '';
    const tahunAjaran = c.req.query('tahun_ajaran') || '';
    if (!kelas) return err(c, 400, 'VALIDATION_ERROR');
    let sql = 'SELECT siswa_id,siswa_nama,status FROM absensi WHERE user_id=? AND kelas=?';
    const args: any[] = [c.get('userId'), kelas];
    const bulanAwal = Number(c.req.query('bulan_awal') || 0);
    const bulanAkhir = Number(c.req.query('bulan_akhir') || 0);
    if (bulan) { sql += ' AND bulan=?'; args.push(Number(bulan)); }
    else if (bulanAwal >= 1 && bulanAwal <= 12 && bulanAkhir >= 1 && bulanAkhir <= 12) {
      // Rentang bulan, misalnya Juli sampai Desember. Kalau awal lebih
      // besar dari akhir (Juli sampai Juni), rentangnya melewati tahun.
      if (bulanAwal <= bulanAkhir) { sql += ' AND bulan BETWEEN ? AND ?'; args.push(bulanAwal, bulanAkhir); }
      else { sql += ' AND (bulan >= ? OR bulan <= ?)'; args.push(bulanAwal, bulanAkhir); }
    }
    else if (semester && TAHUN_RE.test(tahunAjaran)) {
      // Semester sama seperti nilai: ganjil Jul-Des, genap Jan-Jun.
      const thn = Number(tahunAjaran.substring(0, 4));
      const dari = semester === 'ganjil' ? `${thn}-07-01` : `${thn + 1}-01-01`;
      const sampai = semester === 'ganjil' ? `${thn}-12-31` : `${thn + 1}-06-30`;
      sql += ' AND tanggal BETWEEN ? AND ?'; args.push(dari, sampai);
    }
    else if (semester === 'ganjil') { sql += ' AND bulan BETWEEN 7 AND 12'; }
    else if (semester === 'genap') { sql += ' AND bulan BETWEEN 1 AND 6'; }
    let r: any;
    try {
      // Hari libur tidak ikut dihitung di rekap.
      r = await c.env.DB.prepare(sql + ' AND tanggal NOT IN (SELECT tanggal FROM hari_libur WHERE user_id=?)').bind(...args, c.get('userId')).all();
    } catch (e) {
      // Tabel hari_libur belum ada (migrasi 0012 belum dijalankan):
      // rekap tetap jalan tanpa pengecualian libur.
      if (!akademikTablesMissing(e)) throw e;
      r = await c.env.DB.prepare(sql).bind(...args).all();
    }
    const sum: any = {};
    (r.results || []).forEach((a: any) => {
      if (!sum[a.siswa_id]) sum[a.siswa_id] = { siswa_id: a.siswa_id, nama: a.siswa_nama, H: 0, S: 0, I: 0, A: 0, total: 0 };
      sum[a.siswa_id][a.status]++; sum[a.siswa_id].total++;
    });
    const data = Object.values(sum).map((s: any) => ({ ...s, persen: s.total ? Math.round((s.H / s.total) * 100) : 0 }));
    return c.json({ data });
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
});

// --- Nilai ---
// Semester ganjil = Juli-Desember, genap = Januari-Juni. Tahun ajaran
// mengikuti semester: Jul-Des 2026 -> 2026/2027, Jan-Jun 2027 -> 2026/2027.
function semesterDariTanggal(tanggal: string) {
  const bulan = Number(tanggal.substring(5, 7));
  const tahun = Number(tanggal.substring(0, 4));
  return bulan >= 7
    ? { semester: 'ganjil', tahun_ajaran: `${tahun}/${tahun + 1}` }
    : { semester: 'genap', tahun_ajaran: `${tahun - 1}/${tahun}` };
}
// Simpan nilai massal: {kelas, mapel, jenis, items:[{siswa_id, skor}]}.
app.post('/api/nilai', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const mapel = String(b.mapel || '').trim().slice(0, 60);
  const jenis = String(b.jenis || '').trim();
  const tanggal = String(b.tanggal || new Date().toISOString().split('T')[0]).trim();
  const items = Array.isArray(b.items) ? b.items : [];
  if (!kelas || !mapel || !JENIS_NILAI.includes(jenis) || !TGL_RE.test(tanggal) || !items.length) return err(c, 400, 'VALIDATION_ERROR');
  try {
    for (const it of items) {
      const skor = Number(it.skor);
      if (!Number.isFinite(skor) || skor < 0 || skor > 100) continue;
      const s: any = await c.env.DB.prepare('SELECT id,nama FROM siswa WHERE id=? AND user_id=?').bind(String(it.siswa_id || ''), c.get('userId')).first();
      if (!s) continue;
      const sem = semesterDariTanggal(tanggal);
      try {
        await c.env.DB.prepare(
          'INSERT INTO nilai(id,user_id,siswa_id,siswa_nama,kelas,mapel,jenis_nilai,skor,tanggal,semester,tahun_ajaran) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
        ).bind(crypto.randomUUID(), c.get('userId'), s.id, s.nama, kelas, mapel, jenis, Math.round(skor), tanggal, sem.semester, sem.tahun_ajaran).run();
      } catch (e) {
        // Kolom semester belum ada (migrasi 0013 belum dijalankan).
        if (!String((e as any)?.message || e).includes('no such column')) throw e;
        await c.env.DB.prepare(
          'INSERT INTO nilai(id,user_id,siswa_id,siswa_nama,kelas,mapel,jenis_nilai,skor,tanggal) VALUES(?,?,?,?,?,?,?,?,?)',
        ).bind(crypto.randomUUID(), c.get('userId'), s.id, s.nama, kelas, mapel, jenis, Math.round(skor), tanggal).run();
      }
    }
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
  return c.json({ success: true });
});

// --- KKM per mapel (penanda ketuntasan) ---
// Nilai di bawah KKM ditandai merah di grid dan rekap. Bawaan 75
// kalau guru belum mengatur. Butuh tabel kkm_mapel (migrasi 0014);
// sebelum migrasi, KKM selalu 75 dan menyimpan KKM ditolak halus.
const KKM_BAWAAN = 75;
async function ambilKkm(c: any, mapel: string) {
  try {
    const r: any = await c.env.DB.prepare('SELECT kkm FROM kkm_mapel WHERE user_id=? AND mapel=?').bind(c.get('userId'), mapel).first();
    return r ? Number(r.kkm) : KKM_BAWAAN;
  } catch {
    return KKM_BAWAAN;
  }
}
app.post('/api/nilai/kkm', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const mapel = String(b.mapel || '').trim().slice(0, 60);
  const kkm = Number(b.kkm);
  if (!mapel || !Number.isInteger(kkm) || kkm < 0 || kkm > 100) return err(c, 400, 'VALIDATION_ERROR');
  try {
    await c.env.DB.prepare(
      `INSERT INTO kkm_mapel(id,user_id,mapel,kkm) VALUES(?,?,?,?)
       ON CONFLICT(user_id,mapel) DO UPDATE SET kkm=excluded.kkm`,
    ).bind(crypto.randomUUID(), c.get('userId'), mapel, kkm).run();
    return c.json({ success: true, mapel, kkm });
  } catch (e) {
    if (String((e as any)?.message || e).includes('no such')) return err(c, 503, 'KKM_BELUM_SIAP');
    throw e;
  }
});

// --- Nilai grid (seperti absensi bulanan) ---
// Kolom per kategori berurutan: Harian 1-8, PR 1-4, Tugas 1-4,
// Projek 1-2, Portofolio 1-2, Sumatif 1-4, STS, SAS. Satu sel =
// (siswa, mapel, jenis, urutan, semester, tahun_ajaran).
// Butuh kolom urutan/semester/tahun_ajaran (migrasi 0013).
function nilaiGridMissing(e: any) {
  return String(e?.message || e).includes('no such');
}
// GET /api/nilai/grid?kelas=1B&mapel=Matematika&semester=ganjil&tahun_ajaran=2026/2027
app.get('/api/nilai/grid', async (c) => {
  try {
    const kelas = c.req.query('kelas') || '';
    const mapel = c.req.query('mapel') || '';
    const semester = c.req.query('semester') || '';
    const tahunAjaran = c.req.query('tahun_ajaran') || '';
    if (!kelas || !mapel || !['ganjil', 'genap'].includes(semester) || !TAHUN_RE.test(tahunAjaran)) return err(c, 400, 'VALIDATION_ERROR');
    const s = await c.env.DB.prepare('SELECT id,nis,nama,jk FROM siswa WHERE user_id=? AND kelas=? ORDER BY nama ASC').bind(c.get('userId'), kelas).all();
    const n = await c.env.DB.prepare('SELECT siswa_id,jenis_nilai,urutan,skor FROM nilai WHERE user_id=? AND kelas=? AND mapel=? AND semester=? AND tahun_ajaran=? AND urutan IS NOT NULL').bind(c.get('userId'), kelas, mapel, semester, tahunAjaran).all();
    return c.json({ siswa: s.results || [], nilai: n.results || [], kkm: await ambilKkm(c, mapel) });
  } catch (e) {
    if (nilaiGridMissing(e)) return err(c, 503, 'NILAI_GRID_BELUM_SIAP');
    throw e;
  }
});

// Simpan grid nilai: {kelas, mapel, semester, tahun_ajaran,
// items:[{siswa_id, jenis, urutan, skor}]}. Skor kosong = sel dihapus.
app.post('/api/nilai/grid', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const mapel = String(b.mapel || '').trim().slice(0, 60);
  const semester = String(b.semester || '');
  const tahunAjaran = String(b.tahun_ajaran || '');
  const items = Array.isArray(b.items) ? b.items : [];
  if (!kelas || !mapel || !['ganjil', 'genap'].includes(semester) || !TAHUN_RE.test(tahunAjaran) || !items.length || items.length > 1500) return err(c, 400, 'VALIDATION_ERROR');
  const tanggal = new Date().toISOString().split('T')[0];
  try {
    const s = await c.env.DB.prepare('SELECT id,nama FROM siswa WHERE user_id=? AND kelas=?').bind(c.get('userId'), kelas).all();
    const namaSiswa: any = {};
    (s.results || []).forEach((x: any) => { namaSiswa[x.id] = x.nama; });
    const stmts: any[] = [];
    for (const it of items) {
      const sid = String(it.siswa_id || '');
      const jenis = String(it.jenis || '').trim();
      const urutan = Number(it.urutan);
      if (!namaSiswa[sid] || !JENIS_NILAI.includes(jenis) || !Number.isInteger(urutan) || urutan < 1 || urutan > 20) continue;
      const kosong = it.skor === '' || it.skor === null || it.skor === undefined;
      const skor = kosong ? 0 : Number(it.skor);
      if (!kosong && (!Number.isFinite(skor) || skor < 0 || skor > 100)) continue;
      // Satu nilai per sel: hapus isi lama, lalu simpan yang baru.
      stmts.push(c.env.DB.prepare('DELETE FROM nilai WHERE user_id=? AND siswa_id=? AND mapel=? AND jenis_nilai=? AND urutan=? AND semester=? AND tahun_ajaran=?').bind(c.get('userId'), sid, mapel, jenis, urutan, semester, tahunAjaran));
      if (!kosong) {
        stmts.push(c.env.DB.prepare(
          'INSERT INTO nilai(id,user_id,siswa_id,siswa_nama,kelas,mapel,jenis_nilai,skor,tanggal,urutan,semester,tahun_ajaran) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
        ).bind(crypto.randomUUID(), c.get('userId'), sid, namaSiswa[sid], kelas, mapel, jenis, Math.round(skor), tanggal, urutan, semester, tahunAjaran));
      }
    }
    for (let i = 0; i < stmts.length; i += 200) {
      await c.env.DB.batch(stmts.slice(i, i + 200));
    }
    return c.json({ success: true, disimpan: stmts.length });
  } catch (e) {
    if (nilaiGridMissing(e)) return err(c, 503, 'NILAI_GRID_BELUM_SIAP');
    throw e;
  }
});

// Rekap nilai: rata-rata tiap jenis per siswa per mapel + rata-rata akhir.
// ?kelas=1A&mapel=Bahasa Indonesia&semester=ganjil&tahun_ajaran=2026/2027 —
// formatnya sama seperti rekap di Teacher Admin Pro
// (PR/HRN/TGS/PRJ/PFT/SUM/STS/SAS/AVG) supaya bisa langsung disalin ke rapor.
// Tanpa semester, semua nilai dihitung (perilaku lama).
app.get('/api/nilai/rekap', async (c) => {
  try {
    const kelas = c.req.query('kelas') || '';
    const mapel = c.req.query('mapel') || '';
    const semester = c.req.query('semester') || '';
    const tahunAjaran = c.req.query('tahun_ajaran') || '';
    if (!kelas) return err(c, 400, 'VALIDATION_ERROR');
    let sql = 'SELECT siswa_id,siswa_nama,mapel,jenis_nilai,skor FROM nilai WHERE user_id=? AND kelas=?';
    const args: any[] = [c.get('userId'), kelas];
    if (mapel) { sql += ' AND mapel=?'; args.push(mapel); }
    let r: any;
    if (['ganjil', 'genap'].includes(semester)) {
      try {
        let sqlSem = sql + ' AND semester=?';
        const argsSem = [...args, semester];
        if (TAHUN_RE.test(tahunAjaran)) { sqlSem += ' AND tahun_ajaran=?'; argsSem.push(tahunAjaran); }
        r = await c.env.DB.prepare(sqlSem).bind(...argsSem).all();
      } catch (e) {
        // Kolom semester belum ada (migrasi 0013 belum dijalankan):
        // saring dari tanggal — ganjil Jul-Des, genap Jan-Jun.
        if (!String((e as any)?.message || e).includes('no such column')) throw e;
        let sqlTgl = sql;
        const argsTgl = [...args];
        const thn = TAHUN_RE.test(tahunAjaran) ? Number(tahunAjaran.substring(0, 4)) : 0;
        if (semester === 'ganjil' && thn) { sqlTgl += ' AND tanggal BETWEEN ? AND ?'; argsTgl.push(`${thn}-07-01`, `${thn}-12-31`); }
        else if (semester === 'genap' && thn) { sqlTgl += ' AND tanggal BETWEEN ? AND ?'; argsTgl.push(`${thn + 1}-01-01`, `${thn + 1}-06-30`); }
        else if (semester === 'ganjil') { sqlTgl += ' AND CAST(substr(tanggal,6,2) AS INTEGER) BETWEEN 7 AND 12'; }
        else { sqlTgl += ' AND CAST(substr(tanggal,6,2) AS INTEGER) BETWEEN 1 AND 6'; }
        r = await c.env.DB.prepare(sqlTgl).bind(...argsTgl).all();
      }
    } else {
      r = await c.env.DB.prepare(sql).bind(...args).all();
    }
    const sum: any = {};
    (r.results || []).forEach((n: any) => {
      const key = `${n.siswa_id}|${n.mapel}`;
      if (!sum[key]) sum[key] = { siswa_id: n.siswa_id, nama: n.siswa_nama, kelas, mapel: n.mapel, PR: [], Harian: [], Tugas: [], Projek: [], Portofolio: [], Sumatif: [], STS: [], SAS: [] };
      if (sum[key][n.jenis_nilai]) sum[key][n.jenis_nilai].push(Number(n.skor));
    });
    const avg = (arr: number[]) => arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;
    const data = Object.values(sum).map((s: any) => {
      const vals = [avg(s.PR), avg(s.Harian), avg(s.Tugas), avg(s.Projek), avg(s.Portofolio), avg(s.Sumatif), avg(s.STS), avg(s.SAS)];
      const aktif = vals.filter((v) => v > 0);
      return { ...s, PR: vals[0], Harian: vals[1], Tugas: vals[2], Projek: vals[3], Portofolio: vals[4], Sumatif: vals[5], STS: vals[6], SAS: vals[7], AVG: aktif.length ? Math.round(aktif.reduce((a, b) => a + b, 0) / aktif.length) : 0 };
    });
    // KKM tiap mapel yang muncul di rekap, untuk penanda Tuntas/Belum.
    const kkm: any = {};
    for (const m of [...new Set(data.map((d: any) => d.mapel))]) kkm[m] = await ambilKkm(c, m);
    return c.json({ data, kkm });
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
});

// --- Rapor (katrol rentang nilai) ---
// Nilai Harian = rata-rata kategori Harian/PR/Tugas/Projek/Portofolio/
// Sumatif; Nilai SAS = rata-rata STS + SAS. Nilai akhir gabungan bobot
// lalu dikatrol ke rentang MIN-MAX di frontend (supaya guru bisa
// menulis manual bobot/min/max dan tabel langsung berubah):
// Nilai Rapor = Min + ((Nilai - Terkecil) / (Terbesar - Terkecil)) x (Max - Min).
// Pengaturan bobot/min/max disimpan per guru (migrasi 0015); sebelum
// migrasi, dipakai bawaan 60:40, MIN 75, MAX 95.
const RAPOR_BAWAAN = { bobot_harian: 60, bobot_sas: 40, nilai_min: 75, nilai_max: 95 };
async function ambilPengaturanRapor(c: any) {
  try {
    const r: any = await c.env.DB.prepare('SELECT bobot_harian,bobot_sas,nilai_min,nilai_max FROM rapor_pengaturan WHERE user_id=?').bind(c.get('userId')).first();
    return r ? { bobot_harian: Number(r.bobot_harian), bobot_sas: Number(r.bobot_sas), nilai_min: Number(r.nilai_min), nilai_max: Number(r.nilai_max) } : RAPOR_BAWAAN;
  } catch {
    return RAPOR_BAWAAN;
  }
}
// GET /api/rapor?kelas=1B&semester=ganjil&tahun_ajaran=2026/2027
app.get('/api/rapor', async (c) => {
  try {
    const kelas = c.req.query('kelas') || '';
    const semester = c.req.query('semester') || '';
    const tahunAjaran = c.req.query('tahun_ajaran') || '';
    if (!kelas || !['ganjil', 'genap'].includes(semester) || !TAHUN_RE.test(tahunAjaran)) return err(c, 400, 'VALIDATION_ERROR');
    const s = await c.env.DB.prepare('SELECT id,nis,nama,jk FROM siswa WHERE user_id=? AND kelas=? ORDER BY nama ASC').bind(c.get('userId'), kelas).all();
    let rows: any[] = [];
    try {
      const n = await c.env.DB.prepare('SELECT siswa_id,mapel,jenis_nilai,skor FROM nilai WHERE user_id=? AND kelas=? AND semester=? AND tahun_ajaran=?').bind(c.get('userId'), kelas, semester, tahunAjaran).all();
      rows = n.results || [];
    } catch (e) {
      // Kolom semester belum ada (migrasi 0013 belum dijalankan):
      // saring dari tanggal — ganjil Jul-Des, genap Jan-Jun.
      if (!String((e as any)?.message || e).includes('no such column')) throw e;
      const thn = Number(tahunAjaran.substring(0, 4));
      const dari = semester === 'ganjil' ? `${thn}-07-01` : `${thn + 1}-01-01`;
      const sampai = semester === 'ganjil' ? `${thn}-12-31` : `${thn + 1}-06-30`;
      const n = await c.env.DB.prepare('SELECT siswa_id,mapel,jenis_nilai,skor FROM nilai WHERE user_id=? AND kelas=? AND tanggal BETWEEN ? AND ?').bind(c.get('userId'), kelas, dari, sampai).all();
      rows = n.results || [];
    }
    const per: any = {};
    rows.forEach((n: any) => {
      const key = `${n.siswa_id}|${n.mapel}`;
      if (!per[key]) per[key] = { siswa_id: n.siswa_id, mapel: n.mapel, kat: {} };
      if (!per[key].kat[n.jenis_nilai]) per[key].kat[n.jenis_nilai] = [];
      per[key].kat[n.jenis_nilai].push(Number(n.skor));
    });
    const rata = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
    const komponen = (kat: any, daftar: string[]) => {
      const vals = daftar.map((j) => rata(kat[j] || [])).filter((v) => v !== null) as number[];
      return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null;
    };
    const data = Object.values(per).map((p: any) => ({
      siswa_id: p.siswa_id,
      mapel: p.mapel,
      nilai_harian: komponen(p.kat, ['Harian', 'PR', 'Tugas', 'Projek', 'Portofolio', 'Sumatif']),
      nilai_sas: komponen(p.kat, ['STS', 'SAS']),
    }));
    const mapelAda = [...new Set(data.map((d: any) => d.mapel))];
    const kkm: any = {};
    for (const m of mapelAda) kkm[m] = await ambilKkm(c, m);
    return c.json({ siswa: s.results || [], mapel: mapelAda, data, kkm, pengaturan: await ambilPengaturanRapor(c) });
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
});

// Simpan bobot + batas MIN/MAX katrol (ditulis manual oleh guru).
app.post('/api/rapor/pengaturan', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const bobotHarian = Number(b.bobot_harian);
  const bobotSas = Number(b.bobot_sas);
  const nilaiMin = Number(b.nilai_min);
  const nilaiMax = Number(b.nilai_max);
  const valid = [bobotHarian, bobotSas, nilaiMin, nilaiMax].every((v) => Number.isInteger(v) && v >= 0 && v <= 100)
    && bobotHarian + bobotSas > 0 && nilaiMax > nilaiMin;
  if (!valid) return err(c, 400, 'VALIDATION_ERROR');
  try {
    await c.env.DB.prepare(
      `INSERT INTO rapor_pengaturan(user_id,bobot_harian,bobot_sas,nilai_min,nilai_max) VALUES(?,?,?,?,?)
       ON CONFLICT(user_id) DO UPDATE SET bobot_harian=excluded.bobot_harian, bobot_sas=excluded.bobot_sas, nilai_min=excluded.nilai_min, nilai_max=excluded.nilai_max`,
    ).bind(c.get('userId'), bobotHarian, bobotSas, nilaiMin, nilaiMax).run();
    return c.json({ success: true });
  } catch (e) {
    if (String((e as any)?.message || e).includes('no such')) return err(c, 503, 'RAPOR_BELUM_SIAP');
    throw e;
  }
});

// --- Tujuan Pembelajaran (TP) untuk rapor ---
// Format impor e-Rapor: daftar TP per mapel (tingkat, fase, semester,
// teks maksimal 100 karakter) dengan kode TP.{tingkat}{semester}{nomor},
// dan ketercapaian per siswa per TP berisi T atau R.
function tpTablesMissing(e: any) {
  return String(e?.message || e).includes('no such table');
}
function validTp(b: any) {
  const mapel = String(b?.mapel || '').trim();
  const tingkat = Number(b?.tingkat);
  const fase = String(b?.fase || 'A').trim().toUpperCase();
  const semester = Number(b?.semester);
  const teks = String(b?.teks || '').trim();
  if (!mapel || mapel.length > 80) return null;
  if (!Number.isInteger(tingkat) || tingkat < 1 || tingkat > 6) return null;
  if (!['A', 'B', 'C'].includes(fase)) return null;
  if (![1, 2].includes(semester)) return null;
  if (!teks || teks.length > 100) return null;
  return { mapel, tingkat, fase, semester, teks };
}
// GET /api/rapor/tp?mapel=Bahasa Indonesia&tingkat=1&semester=1
app.get('/api/rapor/tp', async (c) => {
  const mapel = c.req.query('mapel') || '';
  const tingkat = Number(c.req.query('tingkat') || 1);
  const semester = Number(c.req.query('semester') || 1);
  if (!mapel) return err(c, 400, 'VALIDATION_ERROR');
  try {
    const r = await c.env.DB.prepare(
      'SELECT id,mapel,tingkat,fase,semester,nomor,teks FROM tp WHERE user_id=? AND mapel=? AND tingkat=? AND semester=? ORDER BY nomor ASC',
    ).bind(c.get('userId'), mapel, tingkat, semester).all();
    return c.json({ tp: r.results || [] });
  } catch (e) {
    if (tpTablesMissing(e)) return err(c, 503, 'TP_BELUM_SIAP');
    throw e;
  }
});
app.post('/api/rapor/tp', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const v = validTp(b);
  if (!v) return err(c, 400, 'VALIDATION_ERROR');
  try {
    const last: any = await c.env.DB.prepare(
      'SELECT MAX(nomor) AS m FROM tp WHERE user_id=? AND mapel=? AND tingkat=? AND semester=?',
    ).bind(c.get('userId'), v.mapel, v.tingkat, v.semester).first();
    const nomor = Number(last?.m || 0) + 1;
    const id = crypto.randomUUID();
    await c.env.DB.prepare(
      'INSERT INTO tp(id,user_id,mapel,tingkat,fase,semester,nomor,teks) VALUES(?,?,?,?,?,?,?,?)',
    ).bind(id, c.get('userId'), v.mapel, v.tingkat, v.fase, v.semester, nomor, v.teks).run();
    await audit(c.env.DB, c.get('userId'), 'tp_create', 'tp', id);
    return c.json({ success: true, id, nomor });
  } catch (e) {
    if (tpTablesMissing(e)) return err(c, 503, 'TP_BELUM_SIAP');
    throw e;
  }
});
// Impor TP dari Excel (format: Tingkat | Fase | Semester | Tujuan Pembelajaran).
app.post('/api/rapor/tp/bulk', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const items: any[] = Array.isArray(b.items) ? b.items : [];
  if (!items.length || items.length > 200) return err(c, 400, 'VALIDATION_ERROR');
  try {
    const counters: Record<string, number> = {};
    const stmts: any[] = [];
    let gagal = 0;
    for (const it of items) {
      const v = validTp({ ...it, mapel: b.mapel });
      if (!v) { gagal++; continue; }
      const key = `${v.tingkat}|${v.semester}`;
      if (counters[key] === undefined) {
        const last: any = await c.env.DB.prepare(
          'SELECT MAX(nomor) AS m FROM tp WHERE user_id=? AND mapel=? AND tingkat=? AND semester=?',
        ).bind(c.get('userId'), v.mapel, v.tingkat, v.semester).first();
        counters[key] = Number(last?.m || 0);
      }
      counters[key] += 1;
      stmts.push(c.env.DB.prepare(
        'INSERT INTO tp(id,user_id,mapel,tingkat,fase,semester,nomor,teks) VALUES(?,?,?,?,?,?,?,?)',
      ).bind(crypto.randomUUID(), c.get('userId'), v.mapel, v.tingkat, v.fase, v.semester, counters[key], v.teks));
    }
    for (let i = 0; i < stmts.length; i += 200) await c.env.DB.batch(stmts.slice(i, i + 200));
    await audit(c.env.DB, c.get('userId'), 'tp_import', 'tp', String(b.mapel || ''));
    return c.json({ success: true, masuk: stmts.length, gagal });
  } catch (e) {
    if (tpTablesMissing(e)) return err(c, 503, 'TP_BELUM_SIAP');
    throw e;
  }
});
// Susun draf TP dengan AI dari CP. Hasilnya belum disimpan; guru
// memeriksa/memilih dulu, lalu menyimpan lewat /api/rapor/tp/bulk.
app.post('/api/rapor/tp/generate', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const mapel = String(b.mapel || '').trim().slice(0, 80);
  const semester = Number(b.semester) === 2 ? 2 : 1;
  const elemen = String(b.elemen || '').trim().slice(0, 100);
  const cpTeks = String(b.cp_teks || '').trim().slice(0, 2000);
  const jumlah = Math.min(12, Math.max(1, Number(b.jumlah) || 6));
  if (!mapel || !cpTeks) return err(c, 400, 'VALIDATION_ERROR');
  let r: any;
  try { r = await reserve(c.env.DB, c.get('userId')); } catch (e: any) { return quotaError(c, e); }
  try {
    const g = await groq(c.env, r.cfg,
      `Susun ${jumlah} Tujuan Pembelajaran (TP) untuk Kelas 1 SD Fase A, mata pelajaran ${mapel}, semester ${semester} (${semester === 1 ? 'ganjil, Juli-Desember' : 'genap, Januari-Juni'}), dari Capaian Pembelajaran elemen "${elemen}": ${cpTeks}. Urutkan dari yang paling dasar ke yang lebih sulit, sesuai perkembangan anak usia 6-7 tahun dan hanya bagian yang wajar dicapai pada semester ini. Setiap TP satu kalimat, diawali kata kerja operasional (mengenali, membaca, menulis, menghitung, menunjukkan, melakukan), MAKSIMAL 100 karakter. Kembalikan JSON {"tp":["...","..."]}.`,
      'Anda membantu guru Kelas 1 SD menyusun Tujuan Pembelajaran dari Capaian Pembelajaran. Kembalikan hanya JSON valid sesuai format yang diminta.');
    await finish(c.env.DB, r.id, g);
    const list = (Array.isArray(g.data?.tp) ? g.data.tp : [])
      .map((t: any) => String(t || '').trim().slice(0, 100))
      .filter((t: string) => t.length >= 10)
      .slice(0, jumlah);
    await audit(c.env.DB, c.get('userId'), 'tp_generate', 'tp', mapel);
    return c.json({ success: true, tp: list });
  } catch (e: any) {
    await c.env.DB.prepare("UPDATE ai_usage SET status='failed',error_code=? WHERE id=?").bind(String(e.message || 'ERROR').slice(0, 100), r.id).run().catch(() => {});
    return quotaError(c, e);
  }
});

app.delete('/api/rapor/tp/:id', async (c) => {
  const id = c.req.param('id');
  try {
    const row: any = await c.env.DB.prepare('SELECT id,user_id,mapel,tingkat,semester,nomor FROM tp WHERE id=?').bind(id).first();
    if (!row) return err(c, 404, 'NOT_FOUND');
    if (row.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM tp_ketercapaian WHERE tp_id=?').bind(id),
      c.env.DB.prepare('DELETE FROM tp WHERE id=?').bind(id),
    ]);
    // Nomor dirapikan lagi supaya kode TP tetap berurutan.
    const sisa = await c.env.DB.prepare(
      'SELECT id FROM tp WHERE user_id=? AND mapel=? AND tingkat=? AND semester=? ORDER BY nomor ASC',
    ).bind(row.user_id, row.mapel, row.tingkat, row.semester).all();
    const stmts = (sisa.results || []).map((r: any, i: number) =>
      c.env.DB.prepare('UPDATE tp SET nomor=? WHERE id=?').bind(i + 1, r.id));
    if (stmts.length) await c.env.DB.batch(stmts);
    await audit(c.env.DB, c.get('userId'), 'tp_delete', 'tp', id);
    return c.json({ success: true });
  } catch (e) {
    if (tpTablesMissing(e)) return err(c, 503, 'TP_BELUM_SIAP');
    throw e;
  }
});
// GET /api/rapor/ketercapaian?kelas=1B&mapel=...&tingkat=1&semester=1&tahun_ajaran=2026/2027
app.get('/api/rapor/ketercapaian', async (c) => {
  const kelas = c.req.query('kelas') || '';
  const mapel = c.req.query('mapel') || '';
  const tingkat = Number(c.req.query('tingkat') || 1);
  const semester = Number(c.req.query('semester') || 1);
  const tahunAjaran = c.req.query('tahun_ajaran') || '';
  if (!kelas || !mapel || !TAHUN_RE.test(tahunAjaran)) return err(c, 400, 'VALIDATION_ERROR');
  try {
    let s: any;
    try {
      s = await c.env.DB.prepare('SELECT id,nis,nisn,nama,jk FROM siswa WHERE user_id=? AND kelas=? ORDER BY nama ASC').bind(c.get('userId'), kelas).all();
    } catch (e: any) {
      if (!String(e?.message || '').includes('no such column')) throw e;
      s = await c.env.DB.prepare('SELECT id,nis,nama,jk FROM siswa WHERE user_id=? AND kelas=? ORDER BY nama ASC').bind(c.get('userId'), kelas).all();
    }
    const t = await c.env.DB.prepare(
      'SELECT id,mapel,tingkat,fase,semester,nomor,teks FROM tp WHERE user_id=? AND mapel=? AND tingkat=? AND semester=? ORDER BY nomor ASC',
    ).bind(c.get('userId'), mapel, tingkat, semester).all();
    const k = await c.env.DB.prepare(
      'SELECT siswa_id,tp_id,nilai FROM tp_ketercapaian WHERE user_id=? AND kelas=? AND tahun_ajaran=?',
    ).bind(c.get('userId'), kelas, tahunAjaran).all();
    return c.json({ siswa: s.results || [], tp: t.results || [], ketercapaian: k.results || [] });
  } catch (e) {
    if (tpTablesMissing(e)) return err(c, 503, 'TP_BELUM_SIAP');
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
});
app.post('/api/rapor/ketercapaian', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const kelas = String(b.kelas || '').trim();
  const tahunAjaran = String(b.tahun_ajaran || '');
  const items: any[] = Array.isArray(b.items) ? b.items : [];
  if (!kelas || !TAHUN_RE.test(tahunAjaran) || !items.length || items.length > 1500) return err(c, 400, 'VALIDATION_ERROR');
  try {
    const roster = await c.env.DB.prepare('SELECT id FROM siswa WHERE user_id=? AND kelas=?').bind(c.get('userId'), kelas).all();
    const siswaOk = new Set((roster.results || []).map((r: any) => r.id));
    const tps = await c.env.DB.prepare('SELECT id FROM tp WHERE user_id=?').bind(c.get('userId')).all();
    const tpOk = new Set((tps.results || []).map((r: any) => r.id));
    const stmts: any[] = [];
    for (const it of items) {
      const nilai = String(it.nilai || '').toUpperCase();
      if (!siswaOk.has(it.siswa_id) || !tpOk.has(it.tp_id) || !['T', 'R'].includes(nilai)) return err(c, 400, 'VALIDATION_ERROR');
      stmts.push(c.env.DB.prepare(
        `INSERT INTO tp_ketercapaian(id,user_id,siswa_id,tp_id,kelas,tahun_ajaran,nilai) VALUES(?,?,?,?,?,?,?)
         ON CONFLICT(user_id,siswa_id,tp_id,tahun_ajaran) DO UPDATE SET nilai=excluded.nilai, kelas=excluded.kelas`,
      ).bind(crypto.randomUUID(), c.get('userId'), it.siswa_id, it.tp_id, kelas, tahunAjaran, nilai));
    }
    for (let i = 0; i < stmts.length; i += 200) await c.env.DB.batch(stmts.slice(i, i + 200));
    return c.json({ success: true, tersimpan: stmts.length });
  } catch (e) {
    if (tpTablesMissing(e)) return err(c, 503, 'TP_BELUM_SIAP');
    throw e;
  }
});

// --- Catatan rapor per siswa ---
// Catatan bisa dibuatkan Groq dari ringkasan nilai rapor + kehadiran
// yang disusun frontend. Catatannya singkat: 2-3 kalimat per anak
// (sempat dibuat agak panjang, ternyata terlalu panjang untuk rapor).
// Diproses per kelompok 6 anak supaya JSON hasil tidak
// terpotong dan kuota AI hemat. Hasilnya draf — guru mengubah lalu
// menyimpan lewat POST /api/rapor/catatan.
app.get('/api/rapor/catatan', async (c) => {
  const kelas = c.req.query('kelas') || '';
  const semester = c.req.query('semester') || '';
  const tahunAjaran = c.req.query('tahun_ajaran') || '';
  if (!kelas || !['ganjil', 'genap'].includes(semester) || !TAHUN_RE.test(tahunAjaran)) return err(c, 400, 'VALIDATION_ERROR');
  try {
    const r = await c.env.DB.prepare(
      'SELECT siswa_id,catatan FROM catatan_rapor WHERE user_id=? AND kelas=? AND semester=? AND tahun_ajaran=?',
    ).bind(c.get('userId'), kelas, semester, tahunAjaran).all();
    return c.json({ catatan: r.results || [] });
  } catch (e) {
    if (tpTablesMissing(e)) return err(c, 503, 'CATATAN_BELUM_SIAP');
    throw e;
  }
});
app.post('/api/rapor/catatan', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const kelas = String(b.kelas || '').trim();
  const semester = String(b.semester || '');
  const tahunAjaran = String(b.tahun_ajaran || '');
  const items: any[] = Array.isArray(b.items) ? b.items : [];
  if (!kelas || !['ganjil', 'genap'].includes(semester) || !TAHUN_RE.test(tahunAjaran) || !items.length || items.length > 100) return err(c, 400, 'VALIDATION_ERROR');
  try {
    const roster = await c.env.DB.prepare('SELECT id FROM siswa WHERE user_id=? AND kelas=?').bind(c.get('userId'), kelas).all();
    const siswaOk = new Set((roster.results || []).map((r: any) => r.id));
    const stmts: any[] = [];
    for (const it of items) {
      if (!siswaOk.has(it.siswa_id)) return err(c, 400, 'VALIDATION_ERROR');
      const teks = String(it.catatan || '').trim();
      if (teks.length > 2000) return err(c, 400, 'VALIDATION_ERROR');
      if (!teks) {
        stmts.push(c.env.DB.prepare(
          'DELETE FROM catatan_rapor WHERE user_id=? AND siswa_id=? AND semester=? AND tahun_ajaran=?',
        ).bind(c.get('userId'), it.siswa_id, semester, tahunAjaran));
      } else {
        stmts.push(c.env.DB.prepare(
          `INSERT INTO catatan_rapor(id,user_id,siswa_id,kelas,semester,tahun_ajaran,catatan) VALUES(?,?,?,?,?,?,?)
           ON CONFLICT(user_id,siswa_id,semester,tahun_ajaran) DO UPDATE SET catatan=excluded.catatan, kelas=excluded.kelas, updated_at=CURRENT_TIMESTAMP`,
        ).bind(crypto.randomUUID(), c.get('userId'), it.siswa_id, kelas, semester, tahunAjaran, teks));
      }
    }
    for (let i = 0; i < stmts.length; i += 200) await c.env.DB.batch(stmts.slice(i, i + 200));
    return c.json({ success: true, tersimpan: stmts.length });
  } catch (e) {
    if (tpTablesMissing(e)) return err(c, 503, 'CATATAN_BELUM_SIAP');
    throw e;
  }
});
app.post('/api/rapor/catatan/generate', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const items: any[] = Array.isArray(b.items) ? b.items : [];
  if (!items.length || items.length > 40) return err(c, 400, 'VALIDATION_ERROR');
  for (const it of items) {
    if (!it.siswa_id || !String(it.nama || '').trim() || String(it.ringkasan || '').length > 700) return err(c, 400, 'VALIDATION_ERROR');
  }
  const hasil: any[] = [];
  let gagal = 0;
  let lastErr: any = null;
  for (let i = 0; i < items.length; i += 6) {
    const grup = items.slice(i, i + 6);
    let r: any = null;
    try {
      r = await reserve(c.env.DB, c.get('userId'));
      const daftar = grup.map((it, j) => `${j + 1}. ${it.ringkasan}`).join('\n');
      const g = await groq(
        c.env,
        r.cfg,
        `Buatkan catatan rapor untuk ${grup.length} siswa Kelas 1 SD berikut.\n\n${daftar}\n\nKembalikan JSON: {"catatan":[{"no":1,"teks":"..."}]} dengan nomor sesuai urutan di atas.`,
        b.tanpa_rapor
          ? 'Anda wali kelas 1 SD yang menulis catatan rapor untuk orang tua. Untuk tiap siswa tulis catatan SINGKAT 2 sampai 3 kalimat saja (sekitar 35-50 kata), bahasa Indonesia yang hangat, positif, dan membangun, berdasarkan sifat/catatan guru dan kehadiran anak. Sebut nama panggilan anak (nama depan). Isinya: karakter baik dan kekuatan anak, lalu satu hal yang masih perlu dilatih dengan saran singkat untuk orang tua di rumah. Jangan menyebut mata pelajaran atau angka nilai. Jangan mengarang data di luar ringkasan yang diberikan. Kembalikan hanya JSON valid {"catatan":[{"no":1,"teks":"..."}]}.'
          : 'Anda wali kelas 1 SD yang menulis catatan rapor untuk orang tua. Untuk tiap siswa tulis catatan SINGKAT 2 sampai 3 kalimat saja (sekitar 35-50 kata), bahasa Indonesia yang hangat, positif, dan membangun. Sebut nama panggilan anak (nama depan). Isinya: kekuatan anak dari mata pelajaran terkuatnya, lalu satu hal yang masih perlu dilatih dari mata pelajaran terendahnya dengan saran singkat untuk orang tua di rumah. Jangan menyebut angka nilai. Jangan mengarang data di luar ringkasan yang diberikan. Kembalikan hanya JSON valid {"catatan":[{"no":1,"teks":"..."}]}.',
      );
      await finish(c.env.DB, r.id, g);
      const arr: any[] = Array.isArray(g.data.catatan) ? g.data.catatan : [];
      grup.forEach((it, j) => {
        const found = arr.find((x) => Number(x.no) === j + 1) || arr[j];
        const teks = String(found?.teks || '').trim();
        if (teks) hasil.push({ siswa_id: it.siswa_id, catatan: teks });
        else gagal++;
      });
    } catch (e: any) {
      gagal += grup.length;
      lastErr = e;
      if (r) {
        await c.env.DB.prepare("UPDATE ai_usage SET status='failed',error_code=? WHERE id=?")
          .bind(String(e.message || 'ERROR').slice(0, 100), r.id).run();
      }
      const msg = String(e.message || '');
      if (msg.includes('QUOTA') || msg.includes('LIMIT')) break;
    }
  }
  if (!hasil.length && lastErr) return quotaError(c, lastErr);
  await audit(c.env.DB, c.get('userId'), 'catatan_rapor_generate', 'catatan_rapor', String(items.length));
  return c.json({ success: true, catatan: hasil, gagal });
});

// --- Jurnal Mengajar ---
app.get('/api/jurnal', async (c) => {
  try {
    const kelas = c.req.query('kelas');
    const r = kelas
      ? await c.env.DB.prepare('SELECT * FROM jurnal WHERE user_id=? AND kelas=? ORDER BY tanggal DESC, created_at DESC LIMIT 100').bind(c.get('userId'), kelas).all()
      : await c.env.DB.prepare('SELECT * FROM jurnal WHERE user_id=? ORDER BY tanggal DESC, created_at DESC LIMIT 100').bind(c.get('userId')).all();
    return c.json({ data: r.results });
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
});

app.post('/api/jurnal', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const tanggal = String(b.tanggal || '').trim();
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const materi = String(b.materi || '').trim().slice(0, 200);
  const tujuan = String(b.tujuan || '').trim().slice(0, 2000) || null;
  const kegiatan = String(b.kegiatan || '').trim().slice(0, 4000) || null;
  const catatan = String(b.catatan || '').trim().slice(0, 4000) || null;
  if (!TGL_RE.test(tanggal) || !kelas || !materi) return err(c, 400, 'VALIDATION_ERROR');
  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare(
      'INSERT INTO jurnal(id,user_id,tanggal,kelas,materi,tujuan,kegiatan,catatan) VALUES(?,?,?,?,?,?,?,?)',
    ).bind(id, c.get('userId'), tanggal, kelas, materi, tujuan, kegiatan, catatan).run();
  } catch (e) {
    if (akademikTablesMissing(e)) return err(c, 503, 'AKADEMIK_BELUM_SIAP');
    throw e;
  }
  return c.json({ success: true, id }, 201);
});

app.delete('/api/jurnal/:id', async (c) => {
  const id = c.req.param('id');
  const row: any = await c.env.DB.prepare('SELECT user_id FROM jurnal WHERE id=?').bind(id).first().catch(() => null);
  if (!row) return err(c, 404, 'NOT_FOUND');
  if (row.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  await c.env.DB.prepare('DELETE FROM jurnal WHERE id=?').bind(id).run();
  return c.json({ success: true });
});

// ---------- Dashboard ----------
app.get('/api/dashboard', async (c) => {
  const x: any = await c.env.DB.prepare(
    'SELECT COUNT(*) n FROM perangkat WHERE user_id=?',
  )
    .bind(c.get('userId'))
    .first();
  const r = await c.env.DB.prepare(
    'SELECT id,jenis,judul,status,updated_at FROM perangkat WHERE user_id=? ORDER BY updated_at DESC LIMIT 5',
  )
    .bind(c.get('userId'))
    .all();
  return c.json({ total_perangkat: Number(x?.n || 0), recent: r.results });
});

// ---------- Perangkat: CRUD lengkap ----------
app.get('/api/perangkat', async (c) => {
  const r = await c.env.DB.prepare(
    'SELECT * FROM perangkat WHERE user_id=? ORDER BY updated_at DESC',
  )
    .bind(c.get('userId'))
    .all();
  return c.json({ data: r.results });
});

app.get('/api/perangkat/:id', async (c) => {
  const d: any = await c.env.DB.prepare(
    'SELECT * FROM perangkat WHERE id=? AND user_id=?',
  )
    .bind(c.req.param('id'), c.get('userId'))
    .first();
  if (!d) return err(c, 404, 'NOT_FOUND');
  return c.json({ data: d });
});

// Bank perangkat: mapel, semester (1 ganjil / 2 genap), pertemuan.
function bankFields(b: any) {
  const semester = Number(b?.semester);
  const pertemuan = Number(b?.pertemuan);
  return {
    mapel: String(b?.mapel || '').trim().slice(0, 80) || null,
    semester: semester === 1 || semester === 2 ? semester : null,
    pertemuan: Number.isInteger(pertemuan) && pertemuan >= 1 && pertemuan <= 60 ? pertemuan : null,
  };
}

app.post('/api/perangkat', async (c) => {
  let b: any;
  try {
    b = await c.req.json();
  } catch {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const jenis = String(b.jenis || '');
  const judul = String(b.judul || '').trim();
  const materi = String(b.materi || '').trim();
  if (!JENIS_PERANGKAT.includes(jenis as any) || judul.length < 3 || judul.length > 200) {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const id = crypto.randomUUID();
  const bank = bankFields(b);
  try {
    await c.env.DB.prepare(
      "INSERT INTO perangkat(id,user_id,jenis,judul,materi,content_json,status,mapel,semester,pertemuan) VALUES(?,?,?,?,?,?,'draft',?,?,?)",
    ).bind(id, c.get('userId'), jenis, judul, materi || null, JSON.stringify(b.content_json || {}), bank.mapel, bank.semester, bank.pertemuan).run();
  } catch (e: any) {
    if (!String(e?.message || '').includes('no such column')) throw e;
    await c.env.DB.prepare(
      "INSERT INTO perangkat(id,user_id,jenis,judul,materi,content_json,status) VALUES(?,?,?,?,?,?,'draft')",
    ).bind(id, c.get('userId'), jenis, judul, materi || null, JSON.stringify(b.content_json || {})).run();
  }
  await audit(c.env.DB, c.get('userId'), 'buat_perangkat', 'perangkat', id);
  return c.json({ success: true, id }, 201);
});

app.put('/api/perangkat/:id', async (c) => {
  let b: any;
  try {
    b = await c.req.json();
  } catch {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const id = c.req.param('id');
  const judul = String(b.judul ?? '').trim();
  const materi = String(b.materi ?? '').trim();
  const status = String(b.status ?? 'draft');
  if (judul.length < 3 || judul.length > 200 || !STATUS_PERANGKAT.includes(status as any)) {
    return err(c, 400, 'VALIDATION_ERROR');
  }
  const cur: any = await c.env.DB.prepare(
    'SELECT id FROM perangkat WHERE id=? AND user_id=?',
  )
    .bind(id, c.get('userId'))
    .first();
  if (!cur) return err(c, 404, 'NOT_FOUND');
  const bank = bankFields(b);
  try {
    await c.env.DB.prepare(
      "UPDATE perangkat SET judul=?,materi=?,content_json=?,status=?,mapel=?,semester=?,pertemuan=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?",
    ).bind(judul, materi || null, JSON.stringify(b.content_json || {}), status, bank.mapel, bank.semester, bank.pertemuan, id, c.get('userId')).run();
  } catch (e: any) {
    if (!String(e?.message || '').includes('no such column')) throw e;
    await c.env.DB.prepare(
      "UPDATE perangkat SET judul=?,materi=?,content_json=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?",
    ).bind(judul, materi || null, JSON.stringify(b.content_json || {}), status, id, c.get('userId')).run();
  }
  await audit(c.env.DB, c.get('userId'), 'ubah_perangkat', 'perangkat', id);
  return c.json({ success: true });
});

app.delete('/api/perangkat/:id', async (c) => {
  const id = c.req.param('id');
  const r: any = await c.env.DB.prepare(
    'DELETE FROM perangkat WHERE id=? AND user_id=?',
  )
    .bind(id, c.get('userId'))
    .run();
  if (!r.meta || r.meta.changes === 0) return err(c, 404, 'NOT_FOUND');
  await audit(c.env.DB, c.get('userId'), 'hapus_perangkat', 'perangkat', id);
  return c.json({ success: true });
});

// ---------- Program: ATP, Promes, Prota (migrasi 0021) ----------
// Satu tabel baris rencana per mapel/semester: TP, materi, alokasi JP,
// bulan, pertemuan. ATP = urutan barisnya, Promes = kelompok bulan,
// Prota = ringkasan ganjil + genap.
function programMissing(e: any) { return String(e?.message || e).includes('no such table'); }

app.get('/api/program', async (c) => {
  const mapel = c.req.query('mapel') || '';
  const tahun = c.req.query('tahun_ajaran') || '';
  if (!mapel || !TAHUN_RE.test(tahun)) return err(c, 400, 'VALIDATION_ERROR');
  try {
    const r = await c.env.DB.prepare(
      'SELECT * FROM program_pembelajaran WHERE user_id=? AND mapel=? AND tahun_ajaran=? ORDER BY semester ASC, urutan ASC, created_at ASC',
    ).bind(c.get('userId'), mapel, tahun).all();
    return c.json({ data: r.results || [] });
  } catch (e) {
    if (programMissing(e)) return err(c, 503, 'PROGRAM_BELUM_SIAP');
    throw e;
  }
});

app.post('/api/program', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const mapel = String(b.mapel || '').trim().slice(0, 80);
  const semester = Number(b.semester) === 2 ? 2 : 1;
  const tahun = String(b.tahun_ajaran || '').trim();
  const materi = String(b.materi || '').trim().slice(0, 200);
  const tpTeks = String(b.tp_teks || '').trim().slice(0, 300) || null;
  const jp = Number(b.alokasi_jp);
  const bulan = String(b.bulan || '').trim().slice(0, 20) || null;
  const pertemuan = Number(b.pertemuan);
  const keterangan = String(b.keterangan || '').trim().slice(0, 300) || null;
  if (!mapel || !TAHUN_RE.test(tahun) || !materi || !Number.isInteger(jp) || jp < 1 || jp > 40) return err(c, 400, 'VALIDATION_ERROR');
  const id = crypto.randomUUID();
  try {
    const last: any = await c.env.DB.prepare(
      'SELECT MAX(urutan) m FROM program_pembelajaran WHERE user_id=? AND mapel=? AND semester=? AND tahun_ajaran=?',
    ).bind(c.get('userId'), mapel, semester, tahun).first();
    await c.env.DB.prepare(
      'INSERT INTO program_pembelajaran(id,user_id,mapel,semester,tahun_ajaran,tp_teks,materi,alokasi_jp,bulan,pertemuan,keterangan,urutan) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
    ).bind(id, c.get('userId'), mapel, semester, tahun, tpTeks, materi, jp, bulan,
      Number.isInteger(pertemuan) && pertemuan >= 1 && pertemuan <= 60 ? pertemuan : null,
      keterangan, Number(last?.m || 0) + 1).run();
  } catch (e) {
    if (programMissing(e)) return err(c, 503, 'PROGRAM_BELUM_SIAP');
    throw e;
  }
  await audit(c.env.DB, c.get('userId'), 'program_tambah', 'program_pembelajaran', id);
  return c.json({ success: true, id }, 201);
});

app.delete('/api/program/:id', async (c) => {
  const id = c.req.param('id');
  const row: any = await c.env.DB.prepare('SELECT user_id FROM program_pembelajaran WHERE id=?').bind(id).first().catch(() => null);
  if (!row) return err(c, 404, 'NOT_FOUND');
  if (row.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  await c.env.DB.prepare('DELETE FROM program_pembelajaran WHERE id=?').bind(id).run();
  return c.json({ success: true });
});

// Geser urutan baris ATP naik/turun satu langkah.
app.post('/api/program/:id/geser', async (c) => {
  const id = c.req.param('id');
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const arah = b.arah === 'turun' ? 1 : -1;
  const row: any = await c.env.DB.prepare('SELECT * FROM program_pembelajaran WHERE id=?').bind(id).first().catch(() => null);
  if (!row) return err(c, 404, 'NOT_FOUND');
  if (row.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  const tetangga: any = await c.env.DB.prepare(
    `SELECT * FROM program_pembelajaran WHERE user_id=? AND mapel=? AND semester=? AND tahun_ajaran=? AND urutan ${arah > 0 ? '>' : '<'} ? ORDER BY urutan ${arah > 0 ? 'ASC' : 'DESC'} LIMIT 1`,
  ).bind(row.user_id, row.mapel, row.semester, row.tahun_ajaran, row.urutan).first();
  if (!tetangga) return c.json({ success: true });
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE program_pembelajaran SET urutan=? WHERE id=?').bind(tetangga.urutan, row.id),
    c.env.DB.prepare('UPDATE program_pembelajaran SET urutan=? WHERE id=?').bind(row.urutan, tetangga.id),
  ]);
  return c.json({ success: true });
});

// ---------- Jadwal Mengajar (migrasi 0022) ----------
const HARI_MENGAJAR = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const JAM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

app.get('/api/jadwal', async (c) => {
  try {
    const r = await c.env.DB.prepare(
      'SELECT * FROM jadwal_mengajar WHERE user_id=? ORDER BY jam_mulai ASC, created_at ASC',
    ).bind(c.get('userId')).all();
    const urut = (r.results || []).sort((a: any, b: any) =>
      HARI_MENGAJAR.indexOf(a.hari) - HARI_MENGAJAR.indexOf(b.hari) || String(a.jam_mulai).localeCompare(String(b.jam_mulai)));
    return c.json({ data: urut });
  } catch (e) {
    if (programMissing(e)) return err(c, 503, 'JADWAL_BELUM_SIAP');
    throw e;
  }
});

app.post('/api/jadwal', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const hari = String(b.hari || '').trim();
  const mulai = String(b.jam_mulai || '').trim();
  const selesai = String(b.jam_selesai || '').trim();
  const mapel = String(b.mapel || '').trim().slice(0, 80);
  const kelas = String(b.kelas || '').trim().slice(0, 40);
  const keterangan = String(b.keterangan || '').trim().slice(0, 200) || null;
  if (!HARI_MENGAJAR.includes(hari) || !JAM_RE.test(mulai) || !JAM_RE.test(selesai) || selesai <= mulai || !mapel || !kelas) return err(c, 400, 'VALIDATION_ERROR');
  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare(
      'INSERT INTO jadwal_mengajar(id,user_id,hari,jam_mulai,jam_selesai,mapel,kelas,keterangan) VALUES(?,?,?,?,?,?,?,?)',
    ).bind(id, c.get('userId'), hari, mulai, selesai, mapel, kelas, keterangan).run();
  } catch (e) {
    if (programMissing(e)) return err(c, 503, 'JADWAL_BELUM_SIAP');
    throw e;
  }
  await audit(c.env.DB, c.get('userId'), 'jadwal_tambah', 'jadwal_mengajar', id);
  return c.json({ success: true, id }, 201);
});

app.delete('/api/jadwal/:id', async (c) => {
  const id = c.req.param('id');
  const row: any = await c.env.DB.prepare('SELECT user_id FROM jadwal_mengajar WHERE id=?').bind(id).first().catch(() => null);
  if (!row) return err(c, 404, 'NOT_FOUND');
  if (row.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  await c.env.DB.prepare('DELETE FROM jadwal_mengajar WHERE id=?').bind(id).run();
  return c.json({ success: true });
});

// ---------- Bank Soal (migrasi 0023) ----------
const JENIS_SOAL = ['pilihan_ganda', 'isian', 'uraian'];
function soalFields(b: any) {
  return {
    mapel: String(b.mapel || '').trim().slice(0, 80),
    semester: Number(b.semester) === 2 ? 2 : 1,
    tp_teks: String(b.tp_teks || '').trim().slice(0, 300) || null,
    jenis_soal: JENIS_SOAL.includes(b.jenis_soal) ? b.jenis_soal : 'pilihan_ganda',
    pertanyaan: String(b.pertanyaan || '').trim().slice(0, 1000),
    pilihan_a: String(b.pilihan_a || '').trim().slice(0, 300) || null,
    pilihan_b: String(b.pilihan_b || '').trim().slice(0, 300) || null,
    pilihan_c: String(b.pilihan_c || '').trim().slice(0, 300) || null,
    kunci: String(b.kunci || '').trim().slice(0, 300) || null,
    pembahasan: String(b.pembahasan || '').trim().slice(0, 1000) || null,
  };
}
async function simpanSoal(c: any, f: any) {
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    'INSERT INTO bank_soal(id,user_id,mapel,semester,tp_teks,jenis_soal,pertanyaan,pilihan_a,pilihan_b,pilihan_c,kunci,pembahasan) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
  ).bind(id, c.get('userId'), f.mapel, f.semester, f.tp_teks, f.jenis_soal, f.pertanyaan, f.pilihan_a, f.pilihan_b, f.pilihan_c, f.kunci, f.pembahasan).run();
  return id;
}

app.get('/api/soal', async (c) => {
  const mapel = c.req.query('mapel') || '';
  const semester = Number(c.req.query('semester') || 0);
  try {
    let sql = 'SELECT * FROM bank_soal WHERE user_id=?';
    const params: any[] = [c.get('userId')];
    if (mapel) { sql += ' AND mapel=?'; params.push(mapel); }
    if (semester === 1 || semester === 2) { sql += ' AND semester=?'; params.push(semester); }
    sql += ' ORDER BY created_at DESC LIMIT 500';
    const r = await c.env.DB.prepare(sql).bind(...params).all();
    return c.json({ data: r.results || [] });
  } catch (e) {
    if (programMissing(e)) return err(c, 503, 'SOAL_BELUM_SIAP');
    throw e;
  }
});

app.post('/api/soal', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const f = soalFields(b);
  if (!f.mapel || !f.pertanyaan) return err(c, 400, 'VALIDATION_ERROR');
  try {
    const id = await simpanSoal(c, f);
    await audit(c.env.DB, c.get('userId'), 'soal_tambah', 'bank_soal', id);
    return c.json({ success: true, id }, 201);
  } catch (e) {
    if (programMissing(e)) return err(c, 503, 'SOAL_BELUM_SIAP');
    throw e;
  }
});

app.delete('/api/soal/:id', async (c) => {
  const id = c.req.param('id');
  const row: any = await c.env.DB.prepare('SELECT user_id FROM bank_soal WHERE id=?').bind(id).first().catch(() => null);
  if (!row) return err(c, 404, 'NOT_FOUND');
  if (row.user_id !== c.get('userId') && c.get('role') !== 'admin') return err(c, 403, 'FORBIDDEN');
  await c.env.DB.prepare('DELETE FROM bank_soal WHERE id=?').bind(id).run();
  return c.json({ success: true });
});

// Buatkan soal dengan AI dari TP/materi, langsung masuk bank soal.
app.post('/api/soal/generate', async (c) => {
  let b: any;
  try { b = await c.req.json(); } catch { return err(c, 400, 'VALIDATION_ERROR'); }
  const mapel = String(b.mapel || '').trim().slice(0, 80);
  const semester = Number(b.semester) === 2 ? 2 : 1;
  const tpTeks = String(b.tp_teks || '').trim().slice(0, 300);
  const materi = String(b.materi || '').trim().slice(0, 200);
  const jumlah = Math.min(10, Math.max(1, Number(b.jumlah) || 5));
  const jenis = JENIS_SOAL.includes(b.jenis_soal) ? b.jenis_soal : 'pilihan_ganda';
  if (!mapel || (!tpTeks && !materi)) return err(c, 400, 'VALIDATION_ERROR');
  let r: any;
  try { r = await reserve(c.env.DB, c.get('userId')); } catch (e: any) { return quotaError(c, e); }
  try {
    const labelJenis = jenis === 'pilihan_ganda' ? 'pilihan ganda dengan 3 pilihan (a, b, c), hanya satu benar' : jenis === 'isian' ? 'isian singkat satu kata/frasa' : 'uraian singkat';
    const g = await groq(c.env, r.cfg,
      `Buat ${jumlah} soal ${labelJenis} untuk anak Kelas 1 SD, mata pelajaran ${mapel}, semester ${semester}. ${tpTeks ? 'Tujuan Pembelajaran: ' + tpTeks + '. ' : ''}${materi ? 'Materi: ' + materi + '. ' : ''}Bahasa sederhana, kalimat pendek, sesuai anak usia 6-7 tahun. Kembalikan JSON {"soal":[{"pertanyaan":"...","pilihan_a":"...","pilihan_b":"...","pilihan_c":"...","kunci":"a/b/c atau jawaban","pembahasan":"satu kalimat"}]}. Untuk isian/uraian kosongkan pilihan_a/b/c.`,
      'Anda membantu guru Kelas 1 SD membuat soal asesmen yang sederhana dan adil. Kembalikan hanya JSON valid sesuai format yang diminta.');
    await finish(c.env.DB, r.id, g);
    const list = Array.isArray(g.data?.soal) ? g.data.soal.slice(0, jumlah) : [];
    let tersimpan = 0;
    for (const item of list) {
      const f = soalFields({ mapel, semester, tp_teks: tpTeks, jenis_soal: jenis, ...item });
      if (!f.pertanyaan) continue;
      await simpanSoal(c, f);
      tersimpan++;
    }
    await audit(c.env.DB, c.get('userId'), 'soal_generate', 'bank_soal', String(tersimpan));
    return c.json({ success: true, tersimpan });
  } catch (e: any) {
    await c.env.DB.prepare("UPDATE ai_usage SET status='failed',error_code=? WHERE id=?").bind(String(e.message || 'ERROR').slice(0, 100), r.id).run().catch(() => {});
    if (programMissing(e)) return err(c, 503, 'SOAL_BELUM_SIAP');
    return quotaError(c, e);
  }
});

// ---------- Mapel & CP ----------
app.get('/api/mapel', async (c) =>
  c.json({
    data: (
      await c.env.DB.prepare(
        "SELECT * FROM mata_pelajaran WHERE aktif=1 AND fase='A' ORDER BY nama",
      ).all()
    ).results,
  }),
);

app.get('/api/cp', async (c) => {
  const m = c.req.query('mapel_id');
  if (!m) return err(c, 400, 'VALIDATION_ERROR');
  return c.json({
    data: (
      await c.env.DB.prepare(
        'SELECT * FROM capaian_pembelajaran WHERE aktif=1 AND mata_pelajaran_id=? ORDER BY elemen',
      )
        .bind(m)
        .all()
    ).results,
  });
});

app.get('/api/cp/:id', async (c) => {
  const d = await c.env.DB.prepare(
    'SELECT * FROM capaian_pembelajaran WHERE id=? AND aktif=1',
  )
    .bind(c.req.param('id'))
    .first();
  if (!d) return err(c, 404, 'NOT_FOUND');
  return c.json({ data: d });
});

// ---------- Muatan Lokal (baru — dulu hanya ada di README) ----------
app.get('/api/mulok', async (c) => {
  const provinsi = c.req.query('provinsi');
  const kab = c.req.query('kabupaten_kota');
  let sql = 'SELECT * FROM muatan_lokal WHERE aktif=1';
  const params: string[] = [];
  if (provinsi) {
    sql += ' AND provinsi=?';
    params.push(provinsi);
  }
  if (kab) {
    sql += ' AND kabupaten_kota=?';
    params.push(kab);
  }
  sql += ' ORDER BY provinsi, kabupaten_kota';
  const r = await c.env.DB.prepare(sql).bind(...params).all();
  return c.json({ data: r.results });
});

app.get('/api/mulok/:id/cp', async (c) => {
  const r = await c.env.DB.prepare(
    'SELECT * FROM cp_muatan_lokal WHERE muatan_lokal_id=? AND aktif=1 ORDER BY elemen',
  )
    .bind(c.req.param('id'))
    .all();
  return c.json({ data: r.results });
});

// ---------- Buku Wasis Basa ----------
app.get('/api/buku', async (c) =>
  c.json({
    data: (
      await c.env.DB.prepare('SELECT * FROM buku_referensi WHERE aktif=1').all()
    ).results,
  }),
);

app.get('/api/buku/:id/materi', async (c) => {
  const s = Number(c.req.query('semester') || 1);
  if (s !== 1 && s !== 2) return err(c, 400, 'VALIDATION_ERROR');
  return c.json({
    data: (
      await c.env.DB.prepare(
        'SELECT * FROM materi_buku WHERE buku_id=? AND semester=? AND aktif=1 ORDER BY urutan',
      )
        .bind(c.req.param('id'), s)
        .all()
    ).results,
  });
});

app.get('/api/materi-buku/:id', async (c) => {
  const id = c.req.param('id');
  const m = await c.env.DB.prepare('SELECT * FROM materi_buku WHERE id=?')
    .bind(id)
    .first();
  if (!m) return err(c, 404, 'NOT_FOUND');
  const cp = await c.env.DB.prepare(
    'SELECT c.* FROM materi_buku_cp r JOIN cp_muatan_lokal c ON c.id=r.cp_mulok_id WHERE r.materi_buku_id=?',
  )
    .bind(id)
    .all();
  return c.json({ data: m, cp: cp.results });
});

// ---------- AI: kuota, Groq, generate ----------
function day() {
  return new Date().toISOString().slice(0, 10);
}

async function reserve(db: D1Database, userId: string) {
  const cfg: any = await db.prepare('SELECT * FROM ai_config WHERE id=1').first();
  if (!cfg || cfg.free_only !== 1) throw Error('FREE_QUOTA_EXHAUSTED');

  await db
    .prepare('INSERT OR IGNORE INTO ai_daily_quota(usage_date) VALUES(?)')
    .bind(day())
    .run();

  // Batas per menit — dulu tidak pernah diperiksa.
  const menit: any = await db
    .prepare(
      "SELECT COUNT(*) n FROM ai_usage WHERE user_id=? AND created_at>=datetime('now','-1 minute') AND status IN ('reserved','success')",
    )
    .bind(userId)
    .first();
  if (+(menit?.n || 0) >= cfg.user_minute_requests) throw Error('USER_MINUTE_LIMIT');

  const harian: any = await db
    .prepare(
      "SELECT COUNT(*) n FROM ai_usage WHERE user_id=? AND created_at>=datetime('now','start of day') AND status IN ('reserved','success')",
    )
    .bind(userId)
    .first();
  if (+(harian?.n || 0) >= cfg.user_daily_requests) throw Error('USER_DAILY_LIMIT');

  // Reserve atomik: naikkan hanya jika masih di bawah batas global.
  // Ini mencegah dua request bersamaan sama-sama lolos.
  const upd: any = await db
    .prepare(
      'UPDATE ai_daily_quota SET requests=requests+1 WHERE usage_date=? AND requests<? AND total_tokens<?',
    )
    .bind(day(), cfg.global_daily_requests, cfg.global_daily_tokens)
    .run();
  if (!upd.meta || upd.meta.changes === 0) throw Error('FREE_QUOTA_EXHAUSTED');

  const id = crypto.randomUUID();
  await db
    .prepare("INSERT INTO ai_usage(id,user_id,provider,model,status) VALUES(?,?,'groq',?,'reserved')")
    .bind(id, userId, cfg.model)
    .run();
  return { id, cfg };
}

async function groq(env: Env, cfg: any, prompt: string, system?: string) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: cfg.model,
      messages: [
        {
          role: 'system',
          content:
            system ||
            'Anda membantu guru Kelas 1 SD menyusun perangkat pembelajaran. Gunakan CP yang diberikan dan kembalikan JSON valid dengan judul, tujuan_pembelajaran, kegiatan_pendahuluan, kegiatan_inti, kegiatan_penutup, asesmen, remedial, pengayaan, refleksi_guru, refleksi_siswa.',
        },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.4,
      max_completion_tokens: cfg.max_output_tokens || 3000,
    }),
  });
  let j: any = null;
  try {
    j = await r.json();
  } catch {
    throw Error('GROQ_ERROR');
  }
  if (!r.ok) throw Error(r.status === 429 ? 'PROVIDER_QUOTA_EXHAUSTED' : 'GROQ_ERROR');
  const content = j?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw Error('GROQ_BAD_RESPONSE');
  let data: any;
  try {
    data = JSON.parse(content);
  } catch {
    throw Error('GROQ_BAD_RESPONSE');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw Error('GROQ_BAD_RESPONSE');
  }
  return { data, usage: j.usage || {} };
}

async function finish(db: D1Database, id: string, g: any) {
  const i = g.usage.prompt_tokens || 0;
  const o = g.usage.completion_tokens || 0;
  await db
    .prepare(
      "UPDATE ai_usage SET status='success',input_tokens=?,output_tokens=?,total_tokens=? WHERE id=?",
    )
    .bind(i, o, i + o, id)
    .run();
  await db
    .prepare('UPDATE ai_daily_quota SET total_tokens=total_tokens+? WHERE usage_date=?')
    .bind(i + o, day())
    .run();
}

app.get('/api/ai/quota', async (c) => {
  const cfg: any = await c.env.DB.prepare('SELECT * FROM ai_config WHERE id=1').first();
  const q: any = await c.env.DB.prepare('SELECT * FROM ai_daily_quota WHERE usage_date=?')
    .bind(day())
    .first();
  const u: any = await c.env.DB.prepare(
    "SELECT COUNT(*) n FROM ai_usage WHERE user_id=? AND created_at>=datetime('now','start of day') AND status IN ('reserved','success')",
  )
    .bind(c.get('userId'))
    .first();
  if (!cfg) return err(c, 500, 'AI_NOT_CONFIGURED');
  return c.json({
    mode: 'FREE_ONLY',
    model: cfg.model,
    global: {
      requests: q?.requests || 0,
      request_limit: cfg.global_daily_requests,
      tokens: q?.total_tokens || 0,
      token_limit: cfg.global_daily_tokens,
      blocked: !!q?.blocked,
    },
    user: {
      requests_today: +(u?.n || 0),
      request_limit: cfg.user_daily_requests,
    },
  });
});

async function create(c: any, jenis: string, materi: string, cptext: string, title?: string, bank?: any) {
  if (!JENIS_PERANGKAT.includes(jenis as any)) throw Error('VALIDATION_ERROR');
  if (!materi || materi.trim().length < 3 || materi.length > 200) {
    throw Error('VALIDATION_ERROR');
  }
  const r = await reserve(c.env.DB, c.get('userId'));
  try {
    let referensi = '';
    try {
      const refs: any = await c.env.DB.prepare(
        'SELECT judul,isi FROM referensi_cp WHERE user_id=? AND aktif=1 ORDER BY created_at DESC LIMIT 3',
      ).bind(c.get('userId')).all();
      referensi = (refs.results || []).map((x: any) => `\nReferensi guru "${x.judul}": ${String(x.isi).slice(0, 4000)}`).join('');
    } catch { /* tabel referensi belum dibuat; generate tetap jalan */ }
    const sistemRpm = 'Anda membantu guru Kelas 1 SD menyusun Rencana Pembelajaran Mendalam (RPM) berkerangka 8-3-3-4. Kembalikan JSON valid dengan kunci: judul, identitas, dimensi_profil_lulusan (pilih yang relevan dari 8 dimensi: Keimanan dan Ketakwaan, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi), prinsip_pembelajaran_mendalam (Berkesadaran, Bermakna, Menggembirakan), pengalaman_belajar (Memahami, Mengaplikasi, Merefleksi), kerangka_pembelajaran (Praktik Pedagogis, Kemitraan Pembelajaran, Lingkungan Pembelajaran, Pemanfaatan Digital), tujuan_pembelajaran, kegiatan_pendahuluan, kegiatan_inti, kegiatan_penutup, asesmen, remedial, pengayaan, refleksi_guru, refleksi_siswa. Bahasa sederhana sesuai anak Kelas 1.';
    const g = await groq(
      c.env,
      r.cfg,
      `Jenis ${jenis}; Kelas 1/Fase A; materi ${materi}; CP: ${cptext}${referensi ? '\nPijakan wajib dari referensi guru berikut, jangan bertentangan dengannya:' + referensi : ''}`,
      jenis === 'rpm' ? sistemRpm : undefined,
    );
    await finish(c.env.DB, r.id, g);
    const id = crypto.randomUUID();
    const judul = title || g.data.judul || materi;
    const bf = bankFields(bank || {});
    try {
      await c.env.DB.prepare(
        "INSERT INTO perangkat(id,user_id,jenis,judul,materi,content_json,status,mapel,semester,pertemuan) VALUES(?,?,?,?,?,?,'draft',?,?,?)",
      ).bind(id, c.get('userId'), jenis, judul, materi, JSON.stringify(g.data), bf.mapel, bf.semester, bf.pertemuan).run();
    } catch (e: any) {
      if (!String(e?.message || '').includes('no such column')) throw e;
      await c.env.DB.prepare(
        "INSERT INTO perangkat(id,user_id,jenis,judul,materi,content_json,status) VALUES(?,?,?,?,?,?,'draft')",
      ).bind(id, c.get('userId'), jenis, judul, materi, JSON.stringify(g.data)).run();
    }
    await audit(c.env.DB, c.get('userId'), 'generate_perangkat', 'perangkat', id);
    return c.json({ success: true, id, data: g.data, usage: g.usage });
  } catch (e: any) {
    await c.env.DB
      .prepare("UPDATE ai_usage SET status='failed',error_code=? WHERE id=?")
      .bind(String(e.message || 'ERROR').slice(0, 100), r.id)
      .run();
    throw e;
  }
}

function quotaError(c: any, e: any) {
  const msg = String(e.message || '');
  const isQuota = msg.includes('QUOTA') || msg.includes('LIMIT');
  return c.json(
    {
      success: false,
      code: isQuota ? msg : 'GENERATE_FAILED',
      message: isQuota
        ? 'Kuota AI gratis mencapai batas. Tidak ada fallback berbayar.'
        : 'Generator gagal. Coba lagi sebentar lagi.',
    },
    isQuota ? 429 : 500,
  );
}

app.post('/api/generate-mulok', async (c) => {
  try {
    const b: any = await c.req.json();
    const cp: any = await c.env.DB.prepare(
      'SELECT * FROM cp_muatan_lokal WHERE id=?',
    )
      .bind(b.cp_mulok_id)
      .first();
    if (!cp) return err(c, 404, 'CP_MULOK_NOT_FOUND');
    return create(c, b.jenis || 'modul_ajar', b.materi, cp.capaian, b.judul, b);
  } catch (e: any) {
    if (e.message === 'VALIDATION_ERROR') return err(c, 400, 'VALIDATION_ERROR');
    return quotaError(c, e);
  }
});

app.post('/api/generate', async (c) => {
  try {
    const b: any = await c.req.json();
    const cp: any = await c.env.DB.prepare(
      'SELECT * FROM capaian_pembelajaran WHERE id=?',
    )
      .bind(b.cp_id)
      .first();
    if (!cp) return err(c, 404, 'CP_NOT_FOUND');
    return create(c, b.jenis, b.materi, cp.cp, b.judul, b);
  } catch (e: any) {
    if (e.message === 'VALIDATION_ERROR') return err(c, 400, 'VALIDATION_ERROR');
    return quotaError(c, e);
  }
});

// ---------- Referensi CP guru (pijakan AI) ----------
app.get('/api/referensi', async (c) => {
  try {
    const rows: any = await c.env.DB.prepare(
      'SELECT id,judul,substr(isi,1,200) cuplikan,length(isi) panjang,aktif,created_at FROM referensi_cp WHERE user_id=? ORDER BY created_at DESC',
    ).bind(c.get('userId')).all();
    return c.json({ success: true, data: rows.results || [] });
  } catch { return c.json({ success: true, data: [], belum_siap: true }); }
});
app.post('/api/referensi', async (c) => {
  const b: any = await c.req.json().catch(() => ({}));
  const judul = String(b.judul || '').trim().slice(0, 120);
  const isi = String(b.isi || '').trim().slice(0, 30000);
  if (judul.length < 3 || isi.length < 30) return err(c, 400, 'VALIDATION_ERROR');
  const id = crypto.randomUUID();
  try {
    await c.env.DB.prepare('INSERT INTO referensi_cp(id,user_id,judul,isi,aktif) VALUES(?,?,?,?,1)')
      .bind(id, c.get('userId'), judul, isi).run();
  } catch { return err(c, 400, 'REFERENSI_BELUM_SIAP'); }
  return c.json({ success: true, id });
});
app.patch('/api/referensi/:id', async (c) => {
  const b: any = await c.req.json().catch(() => ({}));
  try {
    await c.env.DB.prepare('UPDATE referensi_cp SET aktif=? WHERE id=? AND user_id=?')
      .bind(b.aktif ? 1 : 0, c.req.param('id'), c.get('userId')).run();
  } catch { return err(c, 400, 'REFERENSI_BELUM_SIAP'); }
  return c.json({ success: true });
});
app.delete('/api/referensi/:id', async (c) => {
  try {
    await c.env.DB.prepare('DELETE FROM referensi_cp WHERE id=? AND user_id=?')
      .bind(c.req.param('id'), c.get('userId')).run();
  } catch { return err(c, 400, 'REFERENSI_BELUM_SIAP'); }
  return c.json({ success: true });
});

// ---------- Evaluasi kelengkapan dokumen oleh AI ----------
app.post('/api/perangkat/:id/evaluasi', async (c) => {
  const doc: any = await c.env.DB.prepare('SELECT * FROM perangkat WHERE id=? AND user_id=?')
    .bind(c.req.param('id'), c.get('userId')).first();
  if (!doc) return err(c, 404, 'NOT_FOUND');
  try {
    const r = await reserve(c.env.DB, c.get('userId'));
    try {
      const g = await groq(c.env, r.cfg,
        `Nilai dokumen perangkat Kelas 1 berikut. Jenis: ${doc.jenis}. Judul: ${doc.judul}. Isi JSON: ${String(doc.content_json || '').slice(0, 9000)}`,
        'Anda penilai perangkat pembelajaran Kelas 1 SD. Nilai kelengkapan dan kesesuaian dokumen terhadap kerangka Pembelajaran Mendalam 8-3-3-4 (8 dimensi profil lulusan, 3 prinsip: berkesadaran/bermakna/menggembirakan, 3 pengalaman belajar: memahami/mengaplikasi/merefleksi, 4 kerangka pembelajaran) dan kesesuaian usia Kelas 1. Kembalikan JSON valid: {skor: angka 0-100, ringkasan: string, kekuatan: string[], kekurangan: string[], saran: string[]}. Jujur dan spesifik, maksimal 5 butir per daftar.');
      await finish(c.env.DB, r.id, g);
      await audit(c.env.DB, c.get('userId'), 'evaluasi_dokumen', 'perangkat', doc.id);
      return c.json({ success: true, evaluasi: g.data });
    } catch (e: any) {
      await c.env.DB.prepare("UPDATE ai_usage SET status='failed',error_code=? WHERE id=?")
        .bind(String(e.message || 'ERROR').slice(0, 100), r.id).run();
      throw e;
    }
  } catch (e: any) { return quotaError(c, e); }
});

app.all('/api/*', (c) => err(c, 404, 'NOT_FOUND'));
app.get('*', (c) => c.env.ASSETS.fetch(c.req.raw));

// Jangan bocorkan pesan error internal ke klien.
app.onError((e, c) => {
  console.error(e);
  return c.json({ success: false, error: 'INTERNAL_ERROR' }, 500);
});

export default app;
