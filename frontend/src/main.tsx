import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Home, PlusCircle, FolderOpen, UserRound, BookOpen, LogOut, Sparkles,
  ChevronRight, ArrowLeft, Save, Trash2, Printer, Copy, Check, X,
  FileText, Search, Eye, Pencil, Clock, ShieldCheck, KeyRound, UserPlus, Heart,
  Users, CheckCircle, Award, Menu, GraduationCap, Library, Sun, Moon,
} from 'lucide-react';
import './styles.css';

// ============================================================
// PerangkatKelas1 — frontend (versi perbaikan)
// Satu entry point: main.tsx (index.html sudah diubah ke sini).
// Hapus main.jsx + style.css lama dari repo.
// Perbaikan tampilan: animasi masuk yang halus, skeleton saat
// memuat, kartu yang terangkat saat hover, transisi 0.25s,
// fokus keyboard yang jelas, dan tampilan HP yang rapi.
// Perbaikan fungsi: detail dokumen (buka/edit/hapus), edit
// profil, logout ke server, editor draf yang bisa disimpan.
// ============================================================

const API = (import.meta as any).env.VITE_API_URL || '';
type Any = Record<string, any>;

async function api(path: string, init: RequestInit = {}) {
  const token = localStorage.getItem('pk1_token');
  const r = await fetch(API + path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && localStorage.getItem('pk1_token')) {
    localStorage.removeItem('pk1_token');
    localStorage.removeItem('pk1_user');
    sessionStorage.setItem('pk1_sesi_habis', '1');
    location.reload();
  }
  if (!r.ok) throw Object.assign(new Error(j.message || j.error || 'Permintaan gagal'), { status: r.status, data: j });
  return j;
}

const JENIS_LABEL: Record<string, string> = {
  rpm: 'RPM Pembelajaran Mendalam', modul_ajar: 'Modul Ajar', atp: 'ATP', tujuan_pembelajaran: 'Tujuan Pembelajaran',
  lkpd: 'LKPD', asesmen: 'Asesmen', rubrik: 'Rubrik', bahan_ajar: 'Bahan Ajar',
};

function prettyKey(k: string) {
  return k.replaceAll('_', ' ');
}
function fmtDate(s?: string) {
  return String(s || '').slice(0, 10);
}

// ---------- Komponen kecil ----------
function Neo({ children, className = '', onClick, style }: { children: React.ReactNode; className?: string; onClick?: () => void; style?: React.CSSProperties }) {
  return <div onClick={onClick} style={style} className={'neo fade-up ' + className}>{children}</div>;
}
function Skeleton({ h = 18 }: { h?: number }) {
  return <div className="skeleton" style={{ height: h }} />;
}
function Toast({ msg }: { msg: string }) {
  if (!msg) return null;
  return <div className="toast"><Check size={17} /> {msg}</div>;
}

// ---------- Login ----------
function Login({ done }: { done: () => void }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(() => sessionStorage.getItem('pk1_sesi_habis') ? 'Sesi masuk sudah berakhir. Silakan masuk lagi.' : '');
  const [showPw, setShowPw] = useState(false);
  const [f, setF] = useState({ nama: '', sekolah: '', email: '', password: '' });
  useEffect(() => { sessionStorage.removeItem('pk1_sesi_habis'); }, []);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      if (register) await api('/api/auth/register', { method: 'POST', body: JSON.stringify(f) });
      const j = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: f.email, password: f.password }) });
      localStorage.setItem('pk1_token', j.token);
      localStorage.setItem('pk1_user', JSON.stringify(j.user));
      done();
    } catch (e: any) {
      setErr(e.message === 'EMAIL_EXISTS' ? 'Email ini sudah terdaftar. Silakan masuk.' : e.message === 'INVALID_CREDENTIALS' ? 'Email atau password salah.' : e.message === 'TOO_MANY_REQUESTS' ? 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' : e.message);
    } finally { setBusy(false); }
  }

  return (
    <main className="auth">
      <div className="loginTheme"><ThemeToggle /></div>
      <div className="authArt">
        <div className="brandMark">PK1</div>
        <h1>Perangkat<br />Kelas 1</h1>
        <p>Rencanakan pembelajaran Kelas 1 dengan lebih cepat, rapi, dan tetap berpijak pada CP.</p>
        <div className="authPoints">
          <span><Check size={16} /> CP Fase A resmi</span>
          <span><Check size={16} /> Wasis Basa Kelas 1</span>
          <span><Check size={16} /> AI gratis, tanpa kartu kredit</span>
        </div>
        <div className="orb one" /><div className="orb two" />
      </div>
      <form className="login neo" onSubmit={go}>
        <span className="eyebrow">RUANG KERJA GURU</span>
        <h2>{register ? 'Buat akun guru' : 'Sugeng Rawuh'}</h2>
        <p className="muted">{register ? 'Mulai menata perangkat pembelajaran.' : 'Masuk untuk melanjutkan pekerjaan Bapak/Ibu.'}</p>
        {register && <>
          <label>Nama lengkap<input value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="Nama Bapak/Ibu" autoComplete="name" /></label>
          <label>Sekolah<input value={f.sekolah} onChange={(e) => setF({ ...f, sekolah: e.target.value })} placeholder="Nama sekolah" autoComplete="organization" /></label>
        </>}
        <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="nama@sekolah.sch.id" autoComplete="email" /></label>
        <label>Password
          <span className="pwRow">
            <input type={showPw ? 'text' : 'password'} minLength={8} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="Minimal 8 karakter" autoComplete={register ? 'new-password' : 'current-password'} />
            <button type="button" className="pwToggle" onClick={() => setShowPw(!showPw)}>{showPw ? 'Sembunyi' : 'Lihat'}</button>
          </span>
        </label>
        {err && <div className="error">{err}</div>}
        <button className="primary" disabled={busy}>{busy ? 'Memproses…' : register ? 'Daftar & Masuk' : 'Masuk'}</button>
        <button type="button" className="linkBtn" onClick={() => { setRegister(!register); setErr(''); }}>{register ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}</button>
      </form>
    </main>
  );
}

// ---------- Navigasi ----------
function Nav({ page, setPage, logout }: { page: string; setPage: (p: string) => void; logout: () => void }) {
  const me: Any = useMemo(() => { try { return JSON.parse(localStorage.getItem('pk1_user') || '{}'); } catch { return {}; } }, []);
  const items: [string, any, string][] = [
    ['dashboard', Home, 'Beranda'],
    ['generator', PlusCircle, 'Buat'],
    ['documents', FolderOpen, 'Bank Modul'],
    ['perpustakaan', Library, 'CP & TP'],
    ['program', FileText, 'Program'],
    ['soal', Award, 'Bank Soal'],
    ['materi', BookOpen, 'Materi'],
    ['wali', Heart, 'Wali Kelas'],
    ['siswa', Users, 'Data Siswa'],
    ['absen', CheckCircle, 'Absensi'],
    ['nilai', Award, 'Nilai'],
    ['rapor', GraduationCap, 'Rapor'],
    ['jadwal', Clock, 'Jadwal'],
    ['jurnal', BookOpen, 'Jurnal'],
    ['profile', UserRound, 'Profil'],
    ...(me.role === 'admin' ? [['admin', ShieldCheck, 'Admin'] as [string, any, string][]] : []),
  ];
  // Desktop: sidebar. HP: bottom nav 5 menu utama (desain Figma
  // 2026-12-27) + Lainnya membuka sidebar drawer berisi semua menu.
  const [open, setOpen] = useState(false);
  return <>
    <button className="menuFab" onClick={() => setOpen(true)} aria-label="Buka menu"><Menu size={22} /></button>
    {open && <div className="backdrop" onClick={() => setOpen(false)} />}
    <aside className={`side${open ? ' open' : ''}`}>
      <div className="logo"><b>PK1</b><span>Perangkat<br />Kelas 1</span></div>
      <button className="sideClose" onClick={() => setOpen(false)} aria-label="Tutup menu"><X size={20} /></button>
      <nav>{items.map(([p, I, l]) => <button className={page === p ? 'active' : ''} onClick={() => { setPage(p); setOpen(false); }} key={p}><I size={21} /><span>{l}</span></button>)}</nav>
      <div className="sideUser"><span className="sideAvatar">{(me.nama || 'G').slice(0, 1)}</span><span>{me.nama || 'Guru'}</span></div>
      <button className="logout" onClick={logout}><LogOut size={19} />Keluar</button>
    </aside>
    <div className="themeCorner"><ThemeToggle /></div>
    {(() => {
      const bottomItems: [string, any, string][] = [['dashboard', Home, 'Beranda'], ['perpustakaan', Library, 'CP & TP'], ['generator', PlusCircle, 'Buat'], ['soal', Award, 'Bank Soal'], ['lainnya', Menu, 'Lainnya']];
      const idxAktif = Math.max(0, bottomItems.findIndex(([p]) => p === page || (p === 'lainnya' && !bottomItems.some(([q]) => q === page))));
      const IkonAktif = bottomItems[idxAktif][1];
      return (
        <nav className="bottomNav">
          <span className="liquidIndicator" style={{ transform: `translateX(calc(${idxAktif} * 100%))` }}>
            <span className="liquidCircle"><IkonAktif size={19} /></span>
          </span>
          {bottomItems.map(([p, I, l], i) => (
            <button key={p} className={i === idxAktif ? 'active' : ''} aria-label={l}
              onClick={() => { if (p === 'lainnya') setOpen(true); else { setPage(p); setOpen(false); } }}>
              <I size={21} className="bnIcon" /><span>{l}</span>
            </button>
          ))}
        </nav>
      );
    })()}
  </>;
}

// Saklar tema terang/gelap ala referensi: pill proporsional, knop
// matahari putih bergeser jadi bulan sabit bercahaya saat gelap.
function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  function toggle() {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('pk1_tema', next);
    setDark(!dark);
  }
  return (
    <button type="button" className={`themeToggle${dark ? ' dark' : ''}`} onClick={toggle}
      aria-label={dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'} aria-pressed={dark} title={dark ? 'Tema terang' : 'Tema gelap'}>
      <Sun size={15} className="sunIcon" />
      <Moon size={15} className="moonIcon" />
      <span className="knob">{dark ? <Moon size={15} /> : <Sun size={15} />}</span>
    </button>
  );
}

// ---------- Dashboard ----------
function Dashboard({ go, openDoc }: { go: (p: string) => void; openDoc: (d: Any) => void }) {
  const [d, setD] = useState<Any | null>(null);
  const [q, setQ] = useState<Any>(null);
  const user = useMemo(() => { try { return JSON.parse(localStorage.getItem('pk1_user') || '{}'); } catch { return {}; } }, []);
  const [w, setW] = useState<Any>(null);
  useEffect(() => {
    api('/api/dashboard').then(setD).catch(() => {});
    api('/api/ai/quota').then(setQ).catch(() => {});
    api('/api/wali/rekap').then(setW).catch(() => {});
  }, []);
  const pct = q ? Math.min(100, Math.round((q.user.requests_today / q.user.request_limit) * 100)) : 0;

  return (
    <section>
      <header className="top">
        <div><span className="eyebrow">DASHBOARD GURU</span><h1>Halo, {user.nama || 'Guru'}</h1><p className="muted">Siap menyiapkan pembelajaran yang bermakna hari ini?</p></div>
        <button className="avatar" title={user.nama || 'Guru'}>{(user.nama || 'G').slice(0, 1)}</button>
      </header>

      <Neo className="hero">
        <div><span className="pill">Kelas 1 • Fase A</span><h2>Perangkat pembelajaran, lebih ringan dikerjakan.</h2><p>Satu ruang kerja untuk CP, Wasis Basa, modul ajar, LKPD, asesmen, dan dokumen Bapak/Ibu.</p><button className="primary compact" onClick={() => go('generator')}><Sparkles size={18} /> Buat Perangkat</button></div>
        <div className="heroShape"><BookOpen size={64} /></div>
      </Neo>

      <div className="stats">
        <Neo><span className="statIcon violet"><FolderOpen /></span><b>{d ? d.total_perangkat : '–'}</b><small>Total perangkat</small></Neo>
        <Neo><span className="statIcon orange"><BookOpen /></span><b>6</b><small>Wulangan Wasis Basa</small></Neo>
        <Neo><span className="statIcon cyan"><Sparkles /></span><b>{q?.user?.requests_today ?? '–'}</b><small>Generate hari ini</small></Neo>
        <Neo className="clickable" onClick={() => go('wali')}><span className="statIcon rose"><Heart /></span><b>{w ? w.total_kelas : '–'}</b><small>Kelas perwalian • {w ? `${w.total_catatan} catatan` : 'Wali Kelas'}</small></Neo>
      </div>

      <div className="grid2">
        <Neo className="quota">
          <div className="row"><div><span className="eyebrow">AI GRATIS</span><h3>Groq Free • Free Only</h3></div><b>{pct}%</b></div>
          <div className="bar"><i style={{ width: `${pct}%` }} /></div>
          <p>{q ? `${q.user.requests_today} dari ${q.user.request_limit} pemakaian harian` : 'Memuat kuota…'}</p>
        </Neo>
        <Neo>
          <span className="eyebrow">PERANGKAT TERBARU</span>
          {!d && <><Skeleton /><Skeleton /><Skeleton /></>}
          {d && (d.recent?.length ? d.recent.slice(0, 3).map((x: Any) => (
            <button className="recentBtn" key={x.id} onClick={() => openDoc(x)}>
              <span>{x.judul}</span><small>{JENIS_LABEL[x.jenis] || x.jenis} • {fmtDate(x.updated_at)}</small>
            </button>
          )) : <p className="muted">Belum ada dokumen. Mulai dari satu perangkat sederhana.</p>)}
        </Neo>
      </div>
    </section>
  );
}

// Referensi CP guru: teks resmi yang jadi pijakan wajib AI saat generate.
function ReferensiCp() {
  const [refs, setRefs] = useState<Any[]>([]);
  const [belumSiap, setBelumSiap] = useState(false);
  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [msg, setMsg] = useState('');
  const muat = () => api('/api/referensi').then((j) => { setRefs(j.data || []); setBelumSiap(!!j.belum_siap); }).catch(() => {});
  useEffect(() => { muat(); }, []);
  async function simpan() {
    try {
      await api('/api/referensi', { method: 'POST', body: JSON.stringify({ judul, isi }) });
      setJudul(''); setIsi(''); setMsg('Referensi tersimpan dan aktif.'); muat();
    } catch (e: any) { setMsg(e.message === 'REFERENSI_BELUM_SIAP' ? 'Tabel referensi belum dibuat di database (SQL 0024).' : e.message); }
  }
  return (
    <details className="refBox">
      <summary>Referensi CP saya ({refs.filter((r) => r.aktif).length} aktif) — pijakan AI</summary>
      <p className="muted">Tempel teks CP/regulasi resmi atau unggah file teks (.txt/.md). Referensi aktif dipakai AI sebagai pijakan wajib setiap generate.</p>
      {belumSiap && <div className="error">Tabel referensi belum dibuat — jalankan SQL 0024 di D1 Console.</div>}
      {refs.map((r) => (
        <div className="refRow" key={r.id}>
          <div><b>{r.judul}</b><small>{r.panjang} karakter • {r.aktif ? 'aktif' : 'nonaktif'}</small></div>
          <button className="iconBtn" onClick={async () => { await api('/api/referensi/' + r.id, { method: 'PATCH', body: JSON.stringify({ aktif: !r.aktif }) }); muat(); }}>{r.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>
          <button className="dangerBtn" onClick={async () => { if (confirm(`Hapus referensi "${r.judul}"?`)) { await api('/api/referensi/' + r.id, { method: 'DELETE' }); muat(); } }}><Trash2 size={15} /></button>
        </div>
      ))}
      <label>Judul referensi<input value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Contoh: CP Matematika Fase A 2025" /></label>
      <label>Isi referensi<textarea rows={4} value={isi} onChange={(e) => setIsi(e.target.value)} placeholder="Tempel teks CP resmi di sini…" /></label>
      <label>atau unggah file teks<input type="file" accept=".txt,.md" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; f.text().then((t) => { setIsi(t.slice(0, 30000)); if (!judul) setJudul(f.name.replace(/\.(txt|md)$/i, '')); }); }} /></label>
      {msg && <p className="muted">{msg}</p>}
      <button className="primary compact" disabled={judul.trim().length < 3 || isi.trim().length < 30} onClick={simpan}><Save size={16} /> Simpan Referensi</button>
    </details>
  );
}

// Panel evaluasi kelengkapan dokumen (kerangka 8-3-3-4) oleh AI.
function EvaluasiPanel({ docId }: { docId: string }) {
  const [ev, setEv] = useState<Any>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!docId) return null;
  return (
    <div className="evalBox">
      <button className="iconBtn" disabled={busy} onClick={async () => {
        setBusy(true); setErr('');
        try { const j = await api(`/api/perangkat/${docId}/evaluasi`, { method: 'POST', body: '{}' }); setEv(j.evaluasi); }
        catch (e: any) { setErr(e.message); } finally { setBusy(false); }
      }}><Sparkles size={16} /> {busy ? 'Menilai…' : 'Evaluasi AI (8-3-3-4)'}</button>
      {err && <div className="error">{err}</div>}
      {ev && <div className="evalHasil">
        <b>Skor kelengkapan: {ev.skor}/100</b>
        <p>{ev.ringkasan}</p>
        {[['Kekuatan', ev.kekuatan], ['Kekurangan', ev.kekurangan], ['Saran perbaikan', ev.saran]].map(([l, arr]: any) => Array.isArray(arr) && arr.length ? (
          <div key={l}><b>{l}</b><ul>{arr.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul></div>
        ) : null)}
      </div>}
    </div>
  );
}

// ---------- Generator ----------
const FIELD_LABEL: Record<string, string> = {
  judul: 'Judul', tujuan_pembelajaran: 'Tujuan Pembelajaran', kegiatan_pendahuluan: 'Kegiatan Pendahuluan',
  kegiatan_inti: 'Kegiatan Inti', kegiatan_penutup: 'Kegiatan Penutup', asesmen: 'Asesmen',
  remedial: 'Remedial', pengayaan: 'Pengayaan', refleksi_guru: 'Refleksi Guru', refleksi_siswa: 'Refleksi Siswa',
  identitas: 'Identitas', dimensi_profil_lulusan: 'Dimensi Profil Lulusan (8)', prinsip_pembelajaran_mendalam: 'Prinsip Pembelajaran Mendalam (3)',
  pengalaman_belajar: 'Pengalaman Belajar 3M', kerangka_pembelajaran: 'Kerangka Pembelajaran (4)',
};

function Generator({ onSaved }: { onSaved: () => void }) {
  const [step, setStep] = useState(1);
  const [source, setSource] = useState('nasional');
  const [mapel, setMapel] = useState<Any[]>([]);
  const [selectedMapel, setSelectedMapel] = useState('');
  const [cps, setCps] = useState<Any[]>([]);
  const [cp, setCp] = useState('');
  const [cpDetail, setCpDetail] = useState<Any>(null);
  const [books, setBooks] = useState<Any[]>([]);
  const [materials, setMaterials] = useState<Any[]>([]);
  const [semester, setSemester] = useState(1);
  const [material, setMaterial] = useState<Any>(null);
  const [jenis, setJenis] = useState('modul_ajar');
  const [topic, setTopic] = useState('');
  const [pertemuan, setPertemuan] = useState('');
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<Any>(null);
  const [docId, setDocId] = useState('');
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    api('/api/mapel').then((j) => {
      setMapel(j.data || []);
      try {
        const preset = JSON.parse(sessionStorage.getItem('pk1_preset') || 'null');
        if (preset) {
          sessionStorage.removeItem('pk1_preset');
          if (preset.jenis) setJenis(preset.jenis);
          if (preset.materi) setTopic(preset.materi);
          if (preset.semester) setSemester(preset.semester);
          const m = (j.data || []).find((x: Any) => String(x.nama || '').toLowerCase() === String(preset.mapel || '').toLowerCase());
          if (m) setSelectedMapel(m.id);
          setStep(2);
        }
      } catch { /* preset rusak, abaikan */ }
    }).catch(() => {});
    api('/api/buku').then((j) => setBooks(j.data || [])).catch(() => {});
  }, []);
  useEffect(() => {
    if (selectedMapel) api('/api/cp?mapel_id=' + encodeURIComponent(selectedMapel)).then((j) => setCps(j.data || [])).catch(() => {});
  }, [selectedMapel]);
  useEffect(() => {
    if (cp) api('/api/cp/' + encodeURIComponent(cp)).then((j) => setCpDetail(j.data)).catch(() => {});
    else setCpDetail(null);
  }, [cp]);
  useEffect(() => {
    if (source === 'jawa' && books.length) api(`/api/buku/buku-wasis-basa-1/materi?semester=${semester}`).then((j) => setMaterials(j.data || [])).catch(() => {});
  }, [source, semester, books]);

  async function generate() {
    setBusy(true); setErr('');
    try {
      let j;
      if (source === 'jawa') {
        const detail = material ? await api('/api/materi-buku/' + material.id) : null;
        const cpId = detail?.cp?.[0]?.id;
        if (!cpId) throw new Error('CP materi belum tersedia');
        j = await api('/api/generate-mulok', { method: 'POST', body: JSON.stringify({ jenis, cp_mulok_id: cpId, materi: material.judul_materi, judul: `${JENIS_LABEL[jenis]} • ${material.judul_materi}`, mapel: 'Muatan Lokal Bahasa Jawa', semester, pertemuan: pertemuan ? Number(pertemuan) : null }) });
      } else {
        j = await api('/api/generate', { method: 'POST', body: JSON.stringify({ jenis, cp_id: cp, materi: topic, semester, alokasi_waktu: '2 JP', mapel: mapel.find((m) => m.id === selectedMapel)?.nama || '', pertemuan: pertemuan ? Number(pertemuan) : null }) });
      }
      setResult(j); setDocId(j.id || ''); setStep(4);
    } catch (e: any) {
      setErr(e.message === 'USER_DAILY_LIMIT' || e.message === 'USER_MINUTE_LIMIT' || e.message === 'FREE_QUOTA_EXHAUSTED' ? 'Kuota AI gratis sudah habis. Coba lagi besok, atau beberapa menit lagi.' : e.message);
    } finally { setBusy(false); }
  }

  // Simpan hasil edit draf ke server (PUT) — dulu tombol ini tidak berfungsi.
  async function saveDraft() {
    if (!docId || !result?.data) return;
    setSaving(true);
    try {
      await api('/api/perangkat/' + docId, { method: 'PUT', body: JSON.stringify({ judul: result.data.judul || 'Perangkat', materi: topic || material?.judul_materi || '', content_json: result.data, status: 'draft' }) });
      setToast('Draf tersimpan.'); onSaved();
      setTimeout(() => setToast(''), 2500);
    } catch (e: any) { setErr(e.message); } finally { setSaving(false); }
  }

  function setField(k: string, v: any) {
    setResult({ ...result, data: { ...result.data, [k]: v } });
  }
  function cetakHasil() {
    const data = result?.data || {};
    const win = window.open('', '_blank');
    if (!win) return;
    const isi = Object.entries(data).filter(([k]) => k !== 'judul').map(([k, v]: any) =>
      `<h2>${escHtml(FIELD_LABEL[k] || prettyKey(k))}</h2>` + (Array.isArray(v)
        ? `<ol>${v.map((a: any) => `<li>${escHtml(typeof a === 'string' ? a : JSON.stringify(a))}</li>`).join('')}</ol>`
        : `<p>${escHtml(String(v ?? ''))}</p>`)).join('');
    win.document.write(`<html><head><title>${escHtml(data.judul || JENIS_LABEL[jenis] || 'Perangkat Pembelajaran')}</title><style>@page{size:A4;margin:18mm 16mm}body{font-family:'Times New Roman',Times,serif;color:#000;line-height:1.55;font-size:12pt;margin:0;text-align:justify}h1{font-size:14pt;text-transform:uppercase;text-align:center;margin:0 0 4px}.sub{text-align:center;margin:0 0 14px;border-bottom:3px double #000;padding-bottom:8px}h2{font-size:12pt;margin:14px 0 4px;text-align:left}p{margin:4px 0}ol{margin:4px 0 4px 20px;padding:0}</style></head><body><h1>${escHtml(JENIS_LABEL[jenis] || 'Perangkat Pembelajaran')}</h1><p class="sub">${escHtml(data.judul || topic || '')}</p>${isi}<script>window.print();<\/script></body></html>`);
    win.document.close();
  }
  function copyText() {
    const text = Object.entries(result?.data || {}).map(([k, v]) => `${FIELD_LABEL[k] || prettyKey(k)}:\n${Array.isArray(v) ? v.join('\n- ') : String(v)}`).join('\n\n');
    navigator.clipboard?.writeText(text).then(() => { setToast('Disalin ke clipboard.'); setTimeout(() => setToast(''), 2000); }).catch(() => {});
  }

  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">GENERATOR</span><h1>Buat Perangkat Baru</h1><p className="muted">Pilih sumber, materi, lalu biarkan AI menyiapkan draf yang bisa diedit.</p></div></header>
      <div className="steps">{[1, 2, 3, 4].map((n) => <span className={step >= n ? 'on' : ''} key={n}>{n}</span>)}</div>

      {step === 1 && <Neo className="formCard"><h2>Pilih sumber pembelajaran</h2>
        <div className="choiceGrid">
          <button className={source === 'nasional' ? 'choice selected' : 'choice'} onClick={() => setSource('nasional')}><BookOpen /><b>Kurikulum Nasional</b><small>Matematika, Bahasa Indonesia, Pancasila, PJOK, Seni Rupa</small></button>
          <button className={source === 'jawa' ? 'choice selected' : 'choice'} onClick={() => setSource('jawa')}><BookOpen /><b>Bahasa Jawa</b><small>Muatan Lokal Jawa Timur • Wasis Basa Kelas 1</small></button>
        </div>
        <button className="primary next" onClick={() => setStep(2)}>Lanjut <ChevronRight size={18} /></button>
      </Neo>}

      {step === 2 && <Neo className="formCard"><button className="back" onClick={() => setStep(1)}><ArrowLeft /> Kembali</button>
        {source === 'jawa' ? <>
          <h2>Wasis Basa Kelas 1</h2>
          <div className="pasangan">
            <label>Semester<select value={semester} onChange={(e) => { setSemester(+e.target.value); setMaterial(null); }}><option value="1">Semester 1 (Ganjil)</option><option value="2">Semester 2 (Genap)</option></select></label>
            <label>Pertemuan ke-<input type="number" min={1} max={60} value={pertemuan} onChange={(e) => setPertemuan(e.target.value)} placeholder="Contoh: 3" /></label>
          </div>
          <div className="materialList">{materials.map((m) => <button onClick={() => setMaterial(m)} className={material?.id === m.id ? 'material selected' : 'material'} key={m.id}><div><b>{m.wulangan}</b><span>{m.judul_materi}</span></div><small>Hal. {m.halaman_mulai}{m.halaman_selesai !== m.halaman_mulai ? `–${m.halaman_selesai}` : ''}</small></button>)}</div>
        </> : <>
          <h2>Kurikulum Nasional</h2>
          <label>Mata pelajaran<select value={selectedMapel} onChange={(e) => { setSelectedMapel(e.target.value); setCp(''); }}><option value="">Pilih mata pelajaran</option>{mapel.map((m) => <option value={m.id} key={m.id}>{m.nama}</option>)}</select></label>
          <label>Capaian Pembelajaran<select value={cp} onChange={(e) => setCp(e.target.value)}><option value="">Pilih elemen / CP</option>{cps.map((x) => <option value={x.id} key={x.id}>{x.elemen}</option>)}</select></label>
          {cpDetail && <div className="cpPreview"><b>{cpDetail.elemen}</b><p>{cpDetail.cp}</p><small>Sumber: {cpDetail.sumber || '—'}</small></div>}
          <label>Materi<input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Contoh: Penjumlahan bilangan 1–10" /></label>
          <div className="pasangan">
            <label>Semester<select value={semester} onChange={(e) => setSemester(+e.target.value)}><option value={1}>1 (Ganjil)</option><option value={2}>2 (Genap)</option></select></label>
            <label>Pertemuan ke-<input type="number" min={1} max={60} value={pertemuan} onChange={(e) => setPertemuan(e.target.value)} placeholder="Contoh: 3" /></label>
          </div>
        </>}
        <button disabled={source === 'jawa' ? !material : (!cp || !topic.trim())} className="primary next" onClick={() => setStep(3)}>Lanjut <ChevronRight /></button>
      </Neo>}

      {step === 3 && <Neo className="formCard"><button className="back" onClick={() => setStep(2)}><ArrowLeft /> Kembali</button><h2>Pilih perangkat</h2>
        <div className="typeGrid">{Object.entries(JENIS_LABEL).map(([v, l]) => <button onClick={() => setJenis(v)} className={jenis === v ? 'type selected' : 'type'} key={v}>{l}</button>)}</div>
        {jenis === 'rpm' && <p className="muted">RPM disusun berkerangka Pembelajaran Mendalam 8-3-3-4: 8 dimensi profil lulusan, 3 prinsip, 3 pengalaman belajar, 4 kerangka pembelajaran.</p>}
        <ReferensiCp />
        {source === 'jawa' && material && <div className="summary"><b>{material.wulangan}</b><span>{material.judul_materi} • Hal. {material.halaman_mulai}–{material.halaman_selesai}</span></div>}
        {err && <div className="error">{err}</div>}
        <button className="primary generate" disabled={busy} onClick={generate}><Sparkles /> {busy ? 'Sedang membuat…' : 'Generate dengan AI Gratis'}</button>
      </Neo>}

      {step === 4 && result && <Neo className="editor">
        <div className="editorTop"><div><span className="eyebrow">DRAF AI — BISA DIEDIT</span><h2>{result?.data?.judul || 'Perangkat berhasil dibuat'}</h2></div>
          <div className="editorActions">
            <button className="iconBtn" onClick={copyText} title="Salin"><Copy size={17} /> Salin</button>
            <button className="iconBtn" onClick={cetakHasil} title="Cetak"><Printer size={17} /> Cetak</button>
            <button className="primary compact" onClick={saveDraft} disabled={saving}><Save size={17} /> {saving ? 'Menyimpan…' : 'Simpan Perubahan'}</button>
          </div>
        </div>
        <p className="muted">Periksa dan sesuaikan isi di bawah ini sebelum dipakai di kelas. Perubahan tersimpan ke dokumen yang sama.</p>
        <div className="doc">
          {Object.entries(result.data).map(([k, v]: any) => (
            <div className="docField" key={k}>
              <label>{FIELD_LABEL[k] || prettyKey(k)}</label>
              {Array.isArray(v)
                ? <textarea rows={Math.min(8, Math.max(3, v.length + 1))} value={v.join('\n')} onChange={(e) => setField(k, e.target.value.split('\n').filter(Boolean))} />
                : <textarea rows={3} value={String(v ?? '')} onChange={(e) => setField(k, e.target.value)} />}
            </div>
          ))}
        </div>
        <EvaluasiPanel docId={docId} />
        <button className="secondary" onClick={() => { setStep(1); setResult(null); setDocId(''); }}>Buat perangkat lain</button>
      </Neo>}
    </section>
  );
}

// ---------- Dokumen Saya (detail / edit / hapus) ----------
function Documents({ openDoc, setPage }: { openDoc: Any | null; setPage: (p: string) => void }) {
  const [docs, setDocs] = useState<Any[] | null>(null);
  const [sel, setSel] = useState<Any | null>(openDoc);
  const [detail, setDetail] = useState<Any>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [q, setQ] = useState('');
  const [fJenis, setFJenis] = useState('');
  const [fMapel, setFMapel] = useState('');
  const [fSemester, setFSemester] = useState('');

  useEffect(() => { setSel(openDoc); }, [openDoc]);
  useEffect(() => { api('/api/perangkat').then((j) => setDocs(j.data || [])).catch(() => setDocs([])); }, []);
  useEffect(() => {
    if (sel?.id) api('/api/perangkat/' + sel.id).then((j) => setDetail(j.data)).catch(() => {});
    else setDetail(null);
  }, [sel]);

  const mapelAda = [...new Set((docs || []).map((d) => d.mapel).filter(Boolean))].sort();
  const filtered = (docs || [])
    .filter((d) => (!q || (d.judul + ' ' + d.materi + ' ' + d.jenis + ' ' + (d.mapel || '')).toLowerCase().includes(q.toLowerCase()))
      && (!fJenis || d.jenis === fJenis) && (!fMapel || d.mapel === fMapel) && (!fSemester || String(d.semester || '') === fSemester))
    .sort((a, b) => (a.semester || 9) - (b.semester || 9) || (a.pertemuan || 99) - (b.pertemuan || 99));

  async function saveDetail() {
    if (!detail) return;
    setBusy(true);
    try {
      let content = {};
      try { content = JSON.parse(detail.content_json || '{}'); } catch { content = {}; }
      await api('/api/perangkat/' + detail.id, { method: 'PUT', body: JSON.stringify({ judul: detail.judul, materi: detail.materi, content_json: content, status: detail.status, mapel: detail.mapel || '', semester: detail.semester ? Number(detail.semester) : null, pertemuan: detail.pertemuan ? Number(detail.pertemuan) : null }) });
      setToast('Perubahan tersimpan.'); setDocs((docs || []).map((d) => d.id === detail.id ? { ...d, judul: detail.judul, status: detail.status, mapel: detail.mapel, semester: detail.semester, pertemuan: detail.pertemuan } : d));
      setTimeout(() => setToast(''), 2500);
    } finally { setBusy(false); }
  }
  async function hapus() {
    if (!detail || !confirm(`Hapus "${detail.judul}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    await api('/api/perangkat/' + detail.id, { method: 'DELETE' });
    setDocs((docs || []).filter((d) => d.id !== detail.id)); setSel(null); setDetail(null);
  }

  if (sel && detail) {
    let content: Any = {};
    try { content = JSON.parse(detail.content_json || '{}'); } catch { content = {}; }
    return (
      <section>
        <Toast msg={toast} />
        <button className="back" onClick={() => { setSel(null); setDetail(null); }}><ArrowLeft /> Semua Dokumen</button>
        <Neo className="editor">
          <span className="pill">{JENIS_LABEL[detail.jenis] || detail.jenis}</span>
          <label className="docTitleLabel">Judul<input className="docTitle" value={detail.judul} onChange={(e) => setDetail({ ...detail, judul: e.target.value })} /></label>
          <label>Materi<input value={detail.materi || ''} onChange={(e) => setDetail({ ...detail, materi: e.target.value })} /></label>
          <div className="pasangan">
            <label>Mata pelajaran<select value={detail.mapel || ''} onChange={(e) => setDetail({ ...detail, mapel: e.target.value })}><option value="">— Belum diisi —</option>{MAPEL_LIST.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
            <label>Status<select value={detail.status} onChange={(e) => setDetail({ ...detail, status: e.target.value })}><option value="draft">Draft</option><option value="selesai">Selesai</option><option value="arsip">Arsip</option></select></label>
          </div>
          <div className="pasangan">
            <label>Semester<select value={detail.semester || ''} onChange={(e) => setDetail({ ...detail, semester: e.target.value })}><option value="">— Belum diisi —</option><option value={1}>1 (Ganjil)</option><option value={2}>2 (Genap)</option></select></label>
            <label>Pertemuan ke-<input type="number" min={1} max={60} value={detail.pertemuan || ''} onChange={(e) => setDetail({ ...detail, pertemuan: e.target.value })} /></label>
          </div>
          <div className="doc">{Object.entries(content).map(([k, v]: any) => (
            <details open key={k}><summary>{FIELD_LABEL[k] || prettyKey(k)}</summary><div>{Array.isArray(v) ? <ul>{v.map((a: any, i: number) => <li key={i}>{typeof a === 'string' ? a : JSON.stringify(a)}</li>)}</ul> : typeof v === 'object' ? <pre>{JSON.stringify(v, null, 2)}</pre> : String(v)}</div></details>
          ))}</div>
          <EvaluasiPanel docId={detail.id} />
          <div className="editorActions">
            <button className="primary compact" onClick={saveDetail} disabled={busy}><Save size={17} /> {busy ? 'Menyimpan…' : 'Simpan'}</button>
            <button className="dangerBtn" onClick={hapus}><Trash2 size={17} /> Hapus</button>
          </div>
        </Neo>
      </section>
    );
  }

  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">BANK PERANGKAT</span><h1>Bank Modul &amp; LKPD</h1><p className="muted">Semua modul ajar, LKPD, dan perangkat lain tersusun per mapel, semester, dan pertemuan. Klik untuk membuka, mengedit, atau mencetak.</p></div></header>
      <div className="searchBar"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul, materi, mapel…" /></div>
      <Neo className="formCard" style={{ marginBottom: 16 }}>
        <div className="pasangan">
          <label>Jenis<select value={fJenis} onChange={(e) => setFJenis(e.target.value)}><option value="">Semua jenis</option>{Object.entries(JENIS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label>Mata pelajaran<select value={fMapel} onChange={(e) => setFMapel(e.target.value)}><option value="">Semua mapel</option>{mapelAda.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
        </div>
        <label>Semester<select value={fSemester} onChange={(e) => setFSemester(e.target.value)}><option value="">Ganjil &amp; Genap</option><option value={1}>1 (Ganjil)</option><option value={2}>2 (Genap)</option></select></label>
        <p className="muted" style={{ marginTop: 8 }}>{filtered.length} perangkat tampil, urut semester lalu pertemuan. Dokumen lama yang belum punya mapel/semester bisa dilengkapi lewat tombol buka lalu Simpan.</p>
      </Neo>
      {!docs && <><Skeleton h={90} /><Skeleton h={90} /><Skeleton h={90} /></>}
      <div className="docs">
        {filtered.map((d) => (
          <Neo key={d.id} className="docCard" onClick={() => setSel(d)}>
            <span className="pill">{JENIS_LABEL[d.jenis] || d.jenis}</span>
            {d.mapel && <span className="pill" style={{ marginLeft: 6 }}>{d.mapel}</span>}
            {d.semester && <span className="pill" style={{ marginLeft: 6 }}>Sem. {d.semester}{d.pertemuan ? ` • Pert. ${d.pertemuan}` : ''}</span>}
            <h3>{d.judul}</h3><p>{d.materi}</p>
            <small><Clock size={13} /> {d.status} • {fmtDate(d.updated_at || d.created_at)}</small>
            <span className="docOpen"><Eye size={16} /> Buka</span>
          </Neo>
        ))}
      </div>
      {docs && !filtered.length && <Neo><p className="muted">{q || fJenis || fMapel || fSemester ? 'Tidak ada perangkat yang cocok dengan saringan.' : 'Belum ada perangkat tersimpan.'}</p><button className="primary compact" onClick={() => setPage('generator')}><PlusCircle size={17} /> Buat Perangkat Pertama</button></Neo>}
    </section>
  );
}

// ---------- Profil (bisa diedit) ----------
function Profile() {
  const [p, setP] = useState<Any>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [err, setErr] = useState('');
  const [pw, setPw] = useState({ lama: '', baru: '', ulang: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [cadBusy, setCadBusy] = useState(false);
  useEffect(() => { api('/api/profile').then((j) => setP(j.user)).catch(() => {}); }, []);

  async function gantiPassword(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    if (pw.baru.length < 8) { setErr('Password baru minimal 8 karakter.'); return; }
    if (pw.baru !== pw.ulang) { setErr('Password baru dan ulangannya tidak sama.'); return; }
    setPwBusy(true);
    try {
      await api('/api/profile/password', { method: 'POST', body: JSON.stringify({ password_lama: pw.lama, password_baru: pw.baru }) });
      setPw({ lama: '', baru: '', ulang: '' });
      setToast('Password sudah diganti. Sesi di perangkat lain tidak berlaku lagi.'); setTimeout(() => setToast(''), 3500);
    } catch (e: any) {
      setErr(e.message === 'PASSWORD_LAMA_SALAH' ? 'Password lama salah.' : e.message === 'TOO_MANY_REQUESTS' ? 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' : e.message);
    } finally { setPwBusy(false); }
  }

  async function unduhCadangan() {
    setCadBusy(true); setErr('');
    try {
      const j = await api('/api/cadangan');
      const blob = new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `cadangan-perangkatkelas1-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      setToast('File cadangan data terunduh. Simpan di tempat aman.'); setTimeout(() => setToast(''), 3500);
    } catch (e: any) { setErr(e.message); } finally { setCadBusy(false); }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const j = await api('/api/profile', { method: 'PATCH', body: JSON.stringify({ nama: p.nama, sekolah: p.sekolah, nip: p.nip, mapel: p.mapel, jabatan: p.jabatan, telepon: p.telepon }) });
      setP(j.user); localStorage.setItem('pk1_user', JSON.stringify(j.user));
      setToast('Profil tersimpan.'); setTimeout(() => setToast(''), 2500);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">PROFIL</span><h1>Profil Guru</h1></div></header>
      <Neo className="profileCard">
        {!p && <><Skeleton h={90} /><Skeleton /><Skeleton /></>}
        {p && <form onSubmit={save}>
          <div className="bigAvatar">{p.nama?.[0]}</div>
          <label>Nama lengkap<input value={p.nama || ''} onChange={(e) => setP({ ...p, nama: e.target.value })} /></label>
          <label>Sekolah<input value={p.sekolah || ''} onChange={(e) => setP({ ...p, sekolah: e.target.value })} /></label>
          <label>NIP<input value={p.nip || ''} onChange={(e) => setP({ ...p, nip: e.target.value })} placeholder="Nomor Induk Pegawai" /></label>
          <label>Mata Pelajaran<input value={p.mapel || ''} onChange={(e) => setP({ ...p, mapel: e.target.value })} placeholder="Contoh: Bahasa Indonesia" /></label>
          <label>Jabatan<select value={p.jabatan || 'Guru Mapel'} onChange={(e) => setP({ ...p, jabatan: e.target.value })}><option>Guru Mapel</option><option>Wali Kelas</option><option>Guru BK</option><option>Kepala Sekolah</option><option>Wakil Kepala</option><option>Staff TU</option></select></label>
          <label>No. Telepon / WA<input value={p.telepon || ''} onChange={(e) => setP({ ...p, telepon: e.target.value })} placeholder="08xxxxxxxxxx" /></label>
          <p className="muted">{p.email}</p>
          <span className="pill">{p.role}</span>
          {err && <div className="error">{err}</div>}
          <button className="primary" disabled={busy} style={{ marginTop: 18 }}><Save size={17} /> {busy ? 'Menyimpan…' : 'Simpan Profil'}</button>
        </form>}
      </Neo>
      {p && <Neo className="profileCard" style={{ marginTop: 22 }}>
        <form onSubmit={gantiPassword}>
          <h3 style={{ margin: '4px 0 6px', textAlign: 'left' }}>Ganti Password</h3>
          <p className="muted" style={{ textAlign: 'left', margin: 0 }}>Setelah diganti, sesi masuk di perangkat lain tidak berlaku lagi.</p>
          <label>Password lama<input type="password" required value={pw.lama} onChange={(e) => setPw({ ...pw, lama: e.target.value })} autoComplete="current-password" /></label>
          <label>Password baru<input type="password" required minLength={8} value={pw.baru} onChange={(e) => setPw({ ...pw, baru: e.target.value })} placeholder="Minimal 8 karakter" autoComplete="new-password" /></label>
          <label>Ulangi password baru<input type="password" required minLength={8} value={pw.ulang} onChange={(e) => setPw({ ...pw, ulang: e.target.value })} autoComplete="new-password" /></label>
          <button className="primary" disabled={pwBusy} style={{ marginTop: 14 }}><KeyRound size={17} /> {pwBusy ? 'Mengganti…' : 'Ganti Password'}</button>
        </form>
      </Neo>}
      {p && <Neo className="profileCard" style={{ marginTop: 22 }}>
        <div style={{ textAlign: 'left' }}>
          <h3 style={{ margin: '4px 0 6px' }}>Cadangan Data</h3>
          <p className="muted" style={{ margin: 0 }}>Unduh semua data milik Bapak/Ibu — siswa, absensi, nilai, jurnal, catatan wali, TP, dan catatan rapor — dalam satu file JSON untuk disimpan di luar aplikasi.</p>
          <button className="primary" disabled={cadBusy} onClick={unduhCadangan} style={{ marginTop: 14 }}><Save size={17} /> {cadBusy ? 'Menyiapkan…' : 'Unduh Cadangan Data'}</button>
        </div>
      </Neo>}
    </section>
  );
}

// ---------- Super Admin: kelola pengguna ----------
function AdminUsers() {
  const [users, setUsers] = useState<Any[] | null>(null);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState({ nama: '', sekolah: '', email: '', password: '', role: 'guru', nip: '', mapel: '', jabatan: 'Guru Mapel', telepon: '' });
  const me: Any = useMemo(() => { try { return JSON.parse(localStorage.getItem('pk1_user') || '{}'); } catch { return {}; } }, []);

  function load() {
    api('/api/admin/users').then((j) => setUsers(j.data || [])).catch((e: any) => setErr(e.message));
  }
  useEffect(load, []);

  const filtered = (users || []).filter((u) => !q || (u.nama + ' ' + u.email + ' ' + (u.sekolah || '')).toLowerCase().includes(q.toLowerCase()));
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }

  async function createUser(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try {
      await api('/api/admin/users', { method: 'POST', body: JSON.stringify(f) });
      setF({ nama: '', sekolah: '', email: '', password: '', role: 'guru', nip: '', mapel: '', jabatan: 'Guru Mapel', telepon: '' });
      setShowForm(false); load(); say('Akun baru dibuat.');
    } catch (e: any) { setErr(e.message === 'EMAIL_EXISTS' ? 'Email ini sudah terdaftar.' : e.message); }
  }
  async function resetPw(u: Any) {
    const pw = prompt(`Password baru untuk ${u.nama} (${u.email}). Minimal 8 karakter, sesi lamanya langsung mati.`);
    if (!pw) return;
    if (pw.length < 8) { setErr('Password baru minimal 8 karakter.'); return; }
    try {
      await api(`/api/admin/users/${u.id}/reset-password`, { method: 'POST', body: JSON.stringify({ password: pw }) });
      say(`Password ${u.nama} sudah direset. Beritahu password barunya ke guru itu lewat jalur aman, jangan di grup umum.`);
    } catch (e: any) { setErr(e.message); }
  }
  async function toggleRole(u: Any) {
    const role = u.role === 'admin' ? 'guru' : 'admin';
    if (!confirm(`Ubah ${u.nama} menjadi ${role}?`)) return;
    try { await api(`/api/admin/users/${u.id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }); load(); say('Peran diubah.'); }
    catch (e: any) { setErr(e.message === 'LAST_ADMIN' ? 'Tidak bisa: ini admin terakhir.' : e.message === 'CANNOT_DEMOTE_SELF' ? 'Tidak bisa menurunkan peran diri sendiri.' : e.message); }
  }
  async function hapus(u: Any) {
    if (!confirm(`Hapus akun ${u.nama} (${u.email}) beserta semua perangkatnya? Tindakan ini tidak bisa dibatalkan.`)) return;
    try { await api(`/api/admin/users/${u.id}`, { method: 'DELETE' }); load(); say('Akun dihapus.'); }
    catch (e: any) { setErr(e.message === 'LAST_ADMIN' ? 'Tidak bisa: ini admin terakhir.' : e.message === 'CANNOT_DELETE_SELF' ? 'Tidak bisa menghapus diri sendiri.' : e.message); }
  }

  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">SUPER ADMIN</span><h1>Kelola Pengguna</h1><p className="muted">{users ? `${users.length} akun terdaftar` : 'Memuat…'} • Hanya admin yang bisa membuka halaman ini.</p></div>
        <button className="primary compact" onClick={() => setShowForm(!showForm)}><UserPlus size={17} /> {showForm ? 'Tutup Form' : 'Buat Akun'}</button>
      </header>

      {showForm && <Neo className="formCard" >
        <h2>Buat akun baru</h2>
        <form onSubmit={createUser}>
          <label>Nama lengkap<input required value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></label>
          <label>Sekolah<input value={f.sekolah} onChange={(e) => setF({ ...f, sekolah: e.target.value })} /></label>
          <label>Email<input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label>Password awal<input required type="password" minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="Minimal 8 karakter" /></label>
          <label>NIP<input value={f.nip} onChange={(e) => setF({ ...f, nip: e.target.value })} /></label>
          <label>Mata Pelajaran<input value={f.mapel} onChange={(e) => setF({ ...f, mapel: e.target.value })} /></label>
          <label>Jabatan<select value={f.jabatan} onChange={(e) => setF({ ...f, jabatan: e.target.value })}><option>Guru Mapel</option><option>Wali Kelas</option><option>Guru BK</option><option>Kepala Sekolah</option><option>Wakil Kepala</option><option>Staff TU</option></select></label>
          <label>No. Telepon / WA<input value={f.telepon} onChange={(e) => setF({ ...f, telepon: e.target.value })} /></label>
          <label>Peran<select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="guru">Guru</option><option value="admin">Admin</option></select></label>
          <button className="primary">Buat Akun</button>
        </form>
      </Neo>}

      <div className="searchBar"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, email, atau sekolah…" /></div>
      {err && <div className="error">{err}</div>}
      {!users && <><Skeleton h={70} /><Skeleton h={70} /></>}
      <div className="adminList">
        {filtered.map((u) => (
          <Neo key={u.id} className="adminRow">
            <div className="adminInfo">
              <b>{u.nama} {u.id === me.id && <span className="pill">Anda</span>}</b>
              <span>{u.email}</span>
              <small>{u.sekolah || 'Sekolah belum diisi'} • {u.total_perangkat || 0} perangkat • sejak {fmtDate(u.created_at)}</small>
              {(u.nip || u.mapel || u.jabatan) && <small>{[u.jabatan, u.mapel, u.nip ? `NIP ${u.nip}` : '', u.telepon].filter(Boolean).join(' • ')}</small>}
            </div>
            <div className="adminActions">
              <span className={u.role === 'admin' ? 'pill adminPill' : 'pill'}>{u.role === 'admin' ? 'Admin' : 'Guru'}</span>
              <button className="iconBtn" onClick={() => resetPw(u)} title="Reset password"><KeyRound size={16} /> Reset Password</button>
              <button className="iconBtn" onClick={() => toggleRole(u)} title="Ubah peran"><ShieldCheck size={16} /> {u.role === 'admin' ? 'Jadi Guru' : 'Jadi Admin'}</button>
              {u.id !== me.id && <button className="dangerBtn" onClick={() => hapus(u)} title="Hapus akun"><Trash2 size={16} /> Hapus</button>}
            </div>
          </Neo>
        ))}
      </div>
      {users && !filtered.length && <Neo><p className="muted">Tidak ada pengguna yang cocok.</p></Neo>}
    </section>
  );
}

// ---------- Wali Kelas (fitur dari Teacher Admin Pro) ----------
// Diambil: penugasan wali, catatan wali/bimbingan, kunjungan rumah, rekap & cetak.
// Tidak diambil: absensi, nilai, jurnal — aplikasi ini tidak punya data siswa/nilai.
function WaliKelas() {
  const [tab, setTab] = useState<'ringkasan' | 'catatan' | 'kunjungan'>('ringkasan');
  const [wali, setWali] = useState<Any[]>([]);
  const [catatan, setCatatan] = useState<Any[]>([]);
  const [kunjungan, setKunjungan] = useState<Any[]>([]);
  const [rekap, setRekap] = useState<Any | null>(null);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [notReady, setNotReady] = useState(false);
  const [fWali, setFWali] = useState({ kelas: '', tahun_ajaran: '2025/2026' });
  const [fCat, setFCat] = useState({ siswa_nama: '', kelas: '', tanggal: new Date().toISOString().split('T')[0], kategori: 'Akademik', isi: '', tindak_lanjut: '' });
  const [fKun, setFKun] = useState({ siswa_nama: '', kelas: '', tanggal: new Date().toISOString().split('T')[0], hasil: '', tindak_lanjut: '' });
  const me: Any = useMemo(() => { try { return JSON.parse(localStorage.getItem('pk1_user') || '{}'); } catch { return {}; } }, []);

  function load() {
    api('/api/wali').then((j) => setWali(j.data || [])).catch((e: any) => { if (e.message === 'WALI_BELUM_SIAP') setNotReady(true); else setErr(e.message); });
    api('/api/wali/catatan').then((j) => setCatatan(j.data || [])).catch(() => {});
    api('/api/wali/kunjungan').then((j) => setKunjungan(j.data || [])).catch(() => {});
    api('/api/wali/rekap').then(setRekap).catch(() => {});
  }
  useEffect(load, []);
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }

  async function tambahWali(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { await api('/api/wali', { method: 'POST', body: JSON.stringify(fWali) }); setFWali({ kelas: '', tahun_ajaran: fWali.tahun_ajaran }); load(); say('Penugasan wali ditambahkan.'); }
    catch (e: any) { setErr(e.message === 'WALI_SUDAH_ADA' ? 'Kelas ini sudah menjadi perwalian Anda di tahun ajaran itu.' : e.message); }
  }
  async function tambahCatatan(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { await api('/api/wali/catatan', { method: 'POST', body: JSON.stringify(fCat) }); setFCat({ ...fCat, siswa_nama: '', isi: '', tindak_lanjut: '' }); load(); say('Catatan wali tersimpan.'); }
    catch (e: any) { setErr(e.message); }
  }
  async function tambahKunjungan(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { await api('/api/wali/kunjungan', { method: 'POST', body: JSON.stringify(fKun) }); setFKun({ ...fKun, siswa_nama: '', hasil: '', tindak_lanjut: '' }); load(); say('Kunjungan rumah tersimpan.'); }
    catch (e: any) { setErr(e.message); }
  }
  async function hapus(url: string) {
    if (!confirm('Hapus data ini? Tindakan ini tidak bisa dibatalkan.')) return;
    try { await api(url, { method: 'DELETE' }); load(); } catch (e: any) { setErr(e.message); }
  }

  function cetakLaporan() {
    const win = window.open('', '_blank');
    if (!win) return;
    const rows = (rekap?.per_kelas || []).map((r: Any) => `<tr><td>${r.kelas}</td><td style="text-align:center">${r.catatan}</td><td style="text-align:center">${r.kunjungan}</td></tr>`).join('');
    win.document.write(`<html><head><title>Laporan Wali Kelas</title><style>@page{size:A4;margin:18mm 16mm}body{font-family:'Times New Roman',Times,serif;color:#000;line-height:1.45;font-size:12pt;margin:0}.header{text-align:center;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:16px}.school-name{font-size:15pt;font-weight:bold;margin:0;text-transform:uppercase;letter-spacing:.5px}.header p{margin:2px 0 0;font-size:11pt}h1{text-align:center;font-size:13pt;text-transform:uppercase;text-decoration:underline;margin:14px 0 12px}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #000;padding:4px 6px;font-size:11pt;text-align:left;vertical-align:top}th{text-align:center;font-weight:bold}td.num,th.num{text-align:center}.footer{margin-top:36px;display:flex;justify-content:space-between;font-size:12pt}.sign-box{text-align:center;width:240px}.sign-space{height:64px}.sign-name{font-weight:bold;text-decoration:underline}</style></head><body><div class="header"><h2 class="school-name">${me.sekolah || 'Sekolah'}</h2><p>Laporan Wali Kelas — ${me.nama || ''}</p></div><h1>Rekap Wali Kelas</h1><table><thead><tr><th>Kelas Perwalian</th><th>Catatan Wali</th><th>Kunjungan Rumah</th></tr></thead><tbody>${rows || '<tr><td colspan="3">Belum ada kelas perwalian.</td></tr>'}</tbody></table><p>Total catatan: ${rekap?.total_catatan ?? 0} • Total kunjungan: ${rekap?.total_kunjungan ?? 0}</p><div class="footer"><div class="sign-box">Mengetahui,<br>Kepala Sekolah<br><div class="sign-space"></div><span class="sign-name">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></div><div class="sign-box">Dicetak pada ${new Date().toLocaleDateString('id-ID')},<br>Wali Kelas<br><div class="sign-space"></div><span class="sign-name">${me.nama || ''}</span><br>NIP: ${me.nip || '-'}</div></div><script>window.print();<\/script></body></html>`);
    win.document.close();
  }

  if (notReady) return (<section><header className="top"><div><span className="eyebrow">WALI KELAS</span><h1>Wali Kelas</h1></div></header><Neo><p className="muted">Fitur Wali Kelas belum siap: migrasi <b>0010_guru_wali.sql</b> belum dijalankan di D1. Jalankan migrasi, lalu buka lagi halaman ini.</p></Neo></section>);

  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">WALI KELAS</span><h1>Wali Kelas</h1><p className="muted">Penugasan wali, catatan bimbingan, dan kunjungan rumah — dari Teacher Admin Pro.</p></div>
        <button className="primary compact" onClick={cetakLaporan}><Printer size={17} /> Cetak Laporan</button>
      </header>
      {err && <div className="error">{err}</div>}
      <div className="waliTabs">
        <button className={tab === 'ringkasan' ? 'active' : ''} onClick={() => setTab('ringkasan')}>Ringkasan</button>
        <button className={tab === 'catatan' ? 'active' : ''} onClick={() => setTab('catatan')}>Catatan Wali</button>
        <button className={tab === 'kunjungan' ? 'active' : ''} onClick={() => setTab('kunjungan')}>Kunjungan Rumah</button>
      </div>

      {tab === 'ringkasan' && <>
        <div className="stats">
          <Neo><span className="statIcon violet"><ShieldCheck /></span><b>{rekap?.total_kelas ?? wali.length}</b><small>Kelas perwalian</small></Neo>
          <Neo><span className="statIcon orange"><Heart /></span><b>{rekap?.total_catatan ?? catatan.length}</b><small>Catatan wali</small></Neo>
          <Neo><span className="statIcon cyan"><Home /></span><b>{rekap?.total_kunjungan ?? kunjungan.length}</b><small>Kunjungan rumah</small></Neo>
        </div>
        <Neo className="formCard">
          <h2>Tambah kelas perwalian</h2>
          <form onSubmit={tambahWali}>
            <label>Kelas<input required value={fWali.kelas} onChange={(e) => setFWali({ ...fWali, kelas: e.target.value })} placeholder="Contoh: 1A" /></label>
            <label>Tahun ajaran<input required value={fWali.tahun_ajaran} onChange={(e) => setFWali({ ...fWali, tahun_ajaran: e.target.value })} placeholder="2025/2026" /></label>
            <button className="primary">Tambah Perwalian</button>
          </form>
        </Neo>
        <div className="adminList">
          {wali.map((w) => (
            <Neo key={w.id} className="adminRow">
              <div className="adminInfo"><b>Kelas {w.kelas}</b><span>Tahun ajaran {w.tahun_ajaran}</span><small>{(rekap?.per_kelas || []).find((r: Any) => r.kelas === w.kelas)?.catatan ?? 0} catatan • {(rekap?.per_kelas || []).find((r: Any) => r.kelas === w.kelas)?.kunjungan ?? 0} kunjungan</small></div>
              <div className="adminActions"><button className="dangerBtn" onClick={() => hapus(`/api/wali/${w.id}`)}><Trash2 size={16} /> Cabut</button></div>
            </Neo>
          ))}
          {!wali.length && <Neo><p className="muted">Belum ada kelas perwalian. Tambahkan kelas yang Bapak/Ibu ampu sebagai wali.</p></Neo>}
        </div>
      </>}

      {tab === 'catatan' && <>
        <Neo className="formCard">
          <h2>Catat bimbingan / kejadian</h2>
          <form onSubmit={tambahCatatan}>
            <label>Nama siswa<input required value={fCat.siswa_nama} onChange={(e) => setFCat({ ...fCat, siswa_nama: e.target.value })} placeholder="Nama siswa" /></label>
            <label>Kelas<input required value={fCat.kelas} onChange={(e) => setFCat({ ...fCat, kelas: e.target.value })} placeholder="Contoh: 1A" /></label>
            <label>Tanggal<input required type="date" value={fCat.tanggal} onChange={(e) => setFCat({ ...fCat, tanggal: e.target.value })} /></label>
            <label>Kategori<select value={fCat.kategori} onChange={(e) => setFCat({ ...fCat, kategori: e.target.value })}><option>Akademik</option><option>Karakter</option><option>Disiplin</option><option>Kesehatan</option><option>Lainnya</option></select></label>
            <label>Catatan / masalah<textarea className="form-input-premium" required value={fCat.isi} onChange={(e) => setFCat({ ...fCat, isi: e.target.value })} placeholder="Hasil konseling / masalah yang dicatat" /></label>
            <label>Tindak lanjut<textarea className="form-input-premium" value={fCat.tindak_lanjut} onChange={(e) => setFCat({ ...fCat, tindak_lanjut: e.target.value })} placeholder="Solusi / tindak lanjut" /></label>
            <button className="primary">Simpan Catatan</button>
          </form>
        </Neo>
        <div className="adminList">
          {catatan.map((c) => (
            <Neo key={c.id} className="adminRow">
              <div className="adminInfo"><b>{c.siswa_nama} <span className="pill">{c.kategori}</span></b><span>{c.kelas} • {c.tanggal}</span><small>{c.isi}</small>{c.tindak_lanjut && <small><b>Tindak lanjut:</b> {c.tindak_lanjut}</small>}</div>
              <div className="adminActions"><button className="dangerBtn" onClick={() => hapus(`/api/wali/catatan/${c.id}`)}><Trash2 size={16} /> Hapus</button></div>
            </Neo>
          ))}
          {!catatan.length && <Neo><p className="muted">Belum ada catatan wali.</p></Neo>}
        </div>
      </>}

      {tab === 'kunjungan' && <>
        <Neo className="formCard">
          <h2>Catat kunjungan rumah</h2>
          <form onSubmit={tambahKunjungan}>
            <label>Nama siswa<input required value={fKun.siswa_nama} onChange={(e) => setFKun({ ...fKun, siswa_nama: e.target.value })} placeholder="Nama siswa" /></label>
            <label>Kelas<input required value={fKun.kelas} onChange={(e) => setFKun({ ...fKun, kelas: e.target.value })} placeholder="Contoh: 1A" /></label>
            <label>Tanggal<input required type="date" value={fKun.tanggal} onChange={(e) => setFKun({ ...fKun, tanggal: e.target.value })} /></label>
            <label>Hasil kunjungan<textarea className="form-input-premium" required value={fKun.hasil} onChange={(e) => setFKun({ ...fKun, hasil: e.target.value })} placeholder="Hasil kunjungan ke rumah siswa" /></label>
            <label>Tindak lanjut<textarea className="form-input-premium" value={fKun.tindak_lanjut} onChange={(e) => setFKun({ ...fKun, tindak_lanjut: e.target.value })} placeholder="Solusi / tindak lanjut" /></label>
            <button className="primary">Simpan Kunjungan</button>
          </form>
        </Neo>
        <div className="adminList">
          {kunjungan.map((k) => (
            <Neo key={k.id} className="adminRow">
              <div className="adminInfo"><b>{k.siswa_nama}</b><span>{k.kelas} • {k.tanggal}</span><small>{k.hasil}</small>{k.tindak_lanjut && <small><b>Tindak lanjut:</b> {k.tindak_lanjut}</small>}</div>
              <div className="adminActions"><button className="dangerBtn" onClick={() => hapus(`/api/wali/kunjungan/${k.id}`)}><Trash2 size={16} /> Hapus</button></div>
            </Neo>
          ))}
          {!kunjungan.length && <Neo><p className="muted">Belum ada kunjungan rumah.</p></Neo>}
        </div>
      </>}

    </section>
  );
}

// ---------- Akademik: Siswa, Absen, Nilai, Jurnal (dari Teacher Admin Pro) ----------
function AkademikShell({ title, sub, children, err, toast }: { title: string; sub: string; children: React.ReactNode; err: string; toast: string }) {
  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">AKADEMIK</span><h1>{title}</h1><p className="muted">{sub}</p></div></header>
      {err && <div className="error">{err}</div>}
      {children}
    </section>
  );
}
function AkademikNotReady() {
  return <Neo><p className="muted">Fitur ini belum siap: migrasi <b>0011_akademik.sql</b> belum dijalankan di D1. Jalankan migrasi, lalu buka lagi halaman ini.</p></Neo>;
}

// Muat SheetJS dari CDN saat dibutuhkan saja (tidak menambah
// dependency build). Dipakai untuk membaca file Excel dan membuat
// template .xlsx di browser.
let xlsxPromise: Promise<any> | null = null;
function loadXLSX(): Promise<any> {
  if ((window as any).XLSX) return Promise.resolve((window as any).XLSX);
  if (!xlsxPromise) {
    xlsxPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = () => resolve((window as any).XLSX);
      s.onerror = () => reject(new Error('Gagal memuat pustaka Excel. Periksa koneksi internet, lalu coba lagi.'));
      document.head.appendChild(s);
    });
  }
  return xlsxPromise;
}

function SiswaPage() {
  const [list, setList] = useState<Any[]>([]);
  const [kelas, setKelas] = useState('');
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [notReady, setNotReady] = useState(false);
  const [f, setF] = useState({ nis: '', nisn: '', nama: '', jk: 'L', kelas: '', tahun_ajaran: '2025/2026', nama_ayah: '', nama_ibu: '', no_wa_ortu: '', alamat: '' });
  const [q, setQ] = useState('');
  const [editId, setEditId] = useState('');
  const [ef, setEf] = useState<Any>({});
  const [impRows, setImpRows] = useState<Any[]>([]);
  const [impFile, setImpFile] = useState('');
  const [impBusy, setImpBusy] = useState(false);
  const [impResult, setImpResult] = useState<Any | null>(null);
  function load(k = kelas) {
    api('/api/siswa' + (k ? `?kelas=${encodeURIComponent(k)}` : '')).then((j) => setList(j.data || [])).catch((e: any) => { if (e.message === 'AKADEMIK_BELUM_SIAP') setNotReady(true); else setErr(e.message); });
  }
  useEffect(() => { load(''); }, []);
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }
  const daftarKelas = [...new Set(list.map((s) => s.kelas))];
  // Saran dropdown Kelas di form tambah siswa: kelas yang sudah ada +
  // pilihan bawaan. Tetap bisa mengetik kelas baru yang belum ada.
  const kelasSaran = [...new Set([...daftarKelas, '1A', '1B', '1C', '1D', '1E', '1F'])];
  async function tambah(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { await api('/api/siswa', { method: 'POST', body: JSON.stringify(f) }); setF({ ...f, nis: '', nisn: '', nama: '', nama_ayah: '', nama_ibu: '', no_wa_ortu: '', alamat: '' }); load(); say('Siswa ditambahkan.'); }
    catch (e: any) { setErr(e.message === 'SISWA_SUDAH_ADA' ? 'NIS ini sudah terdaftar di tahun ajaran itu.' : e.message); }
  }
  function mulaiEdit(s: Any) {
    setEditId(s.id);
    setEf({ nis: s.nis || '', nisn: s.nisn || '', nama: s.nama || '', jk: s.jk || 'L', kelas: s.kelas || '', tahun_ajaran: s.tahun_ajaran || '2025/2026', nama_ayah: s.nama_ayah || '', nama_ibu: s.nama_ibu || '', no_wa_ortu: s.no_wa_ortu || '', alamat: s.alamat || '' });
  }
  async function simpanEdit() {
    setErr('');
    try { await api(`/api/siswa/${editId}`, { method: 'PATCH', body: JSON.stringify(ef) }); setEditId(''); load(); say('Data siswa tersimpan.'); }
    catch (e: any) { setErr(e.message === 'SISWA_SUDAH_ADA' ? 'NIS ini sudah dipakai siswa lain di tahun ajaran itu.' : e.message); }
  }
  function waLink(no: string) {
    const d = String(no || '').replace(/[^0-9]/g, '');
    return 'https://wa.me/' + (d.startsWith('0') ? '62' + d.slice(1) : d);
  }
  async function hapus(s: Any) {
    if (!confirm(`Hapus ${s.nama}? Absensi dan nilainya ikut terhapus.`)) return;
    try { await api(`/api/siswa/${s.id}`, { method: 'DELETE' }); load(); } catch (e: any) { setErr(e.message); }
  }

  async function unduhTemplate() {
    try {
      const XLSX = await loadXLSX();
      const ws = XLSX.utils.aoa_to_sheet([
        ['NIS', 'NISN', 'Nama', 'JK', 'Kelas', 'Tahun Ajaran', 'Nama Ayah', 'Nama Ibu', 'No WA Orang Tua', 'Alamat'],
        ['101', '0123456789', 'Budi Santoso', 'L', '1A', '2025/2026', 'Santoso', 'Rina', '081234567890', 'Jl. Melati No. 1'],
        ['102', '0123456790', 'Siti Aminah', 'P', '1A', '2025/2026', 'Amin', 'Sari', '081298765432', 'Jl. Mawar No. 2'],
      ]);
      ws['!cols'] = [{ wch: 12 }, { wch: 16 }, { wch: 28 }, { wch: 6 }, { wch: 10 }, { wch: 14 }, { wch: 22 }, { wch: 22 }, { wch: 18 }, { wch: 30 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Siswa');
      XLSX.writeFile(wb, 'template-siswa.xlsx');
    } catch (e: any) { setErr(e.message); }
  }

  async function pilihFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr(''); setImpResult(null);
    try {
      const XLSX = await loadXLSX();
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const aoa: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      // Cari baris header (baris yang mengandung NIS dan Nama).
      let hIdx = -1; const col: Any = {};
      for (let i = 0; i < Math.min(aoa.length, 10); i++) {
        const cells = (aoa[i] || []).map((c: any) => String(c || '').trim().toLowerCase());
        const hasNis = cells.findIndex((c: string) => c.includes('nis') && !c.includes('nisn'));
        const hasNama = cells.findIndex((c: string) => c.includes('nama'));
        if (hasNis >= 0 && hasNama >= 0) {
          hIdx = i;
          col.nis = hasNis; col.nama = hasNama;
          col.nisn = cells.findIndex((c: string) => c.includes('nisn'));
          col.jk = cells.findIndex((c: string) => c === 'jk' || c.includes('jenis kelamin'));
          col.kelas = cells.findIndex((c: string) => c.includes('kelas'));
          col.tahun = cells.findIndex((c: string) => c.includes('tahun'));
          col.ayah = cells.findIndex((c: string) => c.includes('ayah'));
          col.ibu = cells.findIndex((c: string) => c.includes('ibu'));
          col.wa = cells.findIndex((c: string) => c.includes('wa') || c.includes('whatsapp') || c.includes('telepon') || c.includes('hp'));
          col.alamat = cells.findIndex((c: string) => c.includes('alamat'));
          break;
        }
      }
      if (hIdx < 0) { setErr('Header tidak ditemukan. Pastikan file Excel memakai kolom NIS, Nama, JK, Kelas, dan Tahun Ajaran — atau unduh template di atas.'); return; }
      const rows: Any[] = [];
      for (let i = hIdx + 1; i < aoa.length; i++) {
        const r = aoa[i] || [];
        const nis = String(r[col.nis] ?? '').trim();
        const nama = String(r[col.nama] ?? '').trim();
        const kelasV = col.kelas >= 0 ? String(r[col.kelas] ?? '').trim() : '';
        const jkV = col.jk >= 0 ? String(r[col.jk] ?? '').trim().toUpperCase() : 'L';
        const tahunV = col.tahun >= 0 ? String(r[col.tahun] ?? '').trim() : '2025/2026';
        if (!nis && !nama && !kelasV) continue;
        rows.push({ nis, nisn: col.nisn >= 0 ? String(r[col.nisn] ?? '').trim() : '', nama, jk: jkV.startsWith('P') ? 'P' : 'L', kelas: kelasV, tahun_ajaran: tahunV, nama_ayah: col.ayah >= 0 ? String(r[col.ayah] ?? '').trim() : '', nama_ibu: col.ibu >= 0 ? String(r[col.ibu] ?? '').trim() : '', no_wa_ortu: col.wa >= 0 ? String(r[col.wa] ?? '').trim() : '', alamat: col.alamat >= 0 ? String(r[col.alamat] ?? '').trim() : '', valid: !!(nis && nama && kelasV && /^\d{4}\/\d{4}$/.test(tahunV)) });
      }
      if (!rows.length) { setErr('Tidak ada baris siswa di file ini.'); return; }
      setImpRows(rows); setImpFile(file.name);
    } catch (e: any) { setErr(e.message || 'Gagal membaca file Excel.'); }
  }

  async function imporExcel() {
    const valid = impRows.filter((r) => r.valid);
    if (!valid.length) { setErr('Tidak ada baris yang valid untuk diimpor. Lengkapi NIS, Nama, Kelas, dan Tahun Ajaran (format 2025/2026).'); return; }
    setImpBusy(true); setErr('');
    let berhasil = 0, duplikat = 0, diperbarui = 0, gagal = impRows.length - valid.length;
    const errors: Any[] = impRows.filter((r) => !r.valid).map((r) => ({ nis: r.nis || '-', alasan: 'Data tidak lengkap' }));
    try {
      for (let i = 0; i < valid.length; i += 100) {
        const j = await api('/api/siswa/bulk', { method: 'POST', body: JSON.stringify({ items: valid.slice(i, i + 100) }) });
        berhasil += j.berhasil || 0; duplikat += j.duplikat || 0; diperbarui += j.diperbarui || 0; gagal += j.gagal || 0;
        errors.push(...(j.errors || []));
      }
      setImpResult({ berhasil, duplikat, diperbarui, gagal, errors: errors.slice(0, 20), total: impRows.length });
      setImpRows([]); load(); say(`Impor selesai: ${berhasil} berhasil, ${diperbarui} data orang tua dilengkapi, ${duplikat} duplikat, ${gagal} gagal.`);
    } catch (e: any) { setErr(e.message); } finally { setImpBusy(false); }
  }
  return (
    <AkademikShell title="Data Siswa" sub="Daftar siswa Bapak/Ibu — dipakai untuk absensi dan nilai." err={err} toast={toast}>
      {notReady ? <AkademikNotReady /> : <>
        <Neo className="formCard">
          <h2>Tambah siswa</h2>
          <form onSubmit={tambah}>
            <div className="pasangan">
              <label>NIS<input required value={f.nis} onChange={(e) => setF({ ...f, nis: e.target.value })} /></label>
              <label>NISN<input value={f.nisn} onChange={(e) => setF({ ...f, nisn: e.target.value })} placeholder="10 digit" inputMode="numeric" /></label>
            </div>
            <label>Nama lengkap<input required value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></label>
            <label>Jenis kelamin<select value={f.jk} onChange={(e) => setF({ ...f, jk: e.target.value })}><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></label>
            <label>Kelas<input required list="saran-kelas" value={f.kelas} onChange={(e) => setF({ ...f, kelas: e.target.value })} placeholder="Pilih dari daftar, atau ketik kelas baru" /></label>
            <datalist id="saran-kelas">{kelasSaran.map((k) => <option key={k} value={k} />)}</datalist>
            <label>Tahun ajaran<input required value={f.tahun_ajaran} onChange={(e) => setF({ ...f, tahun_ajaran: e.target.value })} /></label>
            <p className="grupLabel">Data orang tua</p>
            <div className="pasangan">
              <label>Nama ayah<input value={f.nama_ayah} onChange={(e) => setF({ ...f, nama_ayah: e.target.value })} /></label>
              <label>Nama ibu<input value={f.nama_ibu} onChange={(e) => setF({ ...f, nama_ibu: e.target.value })} /></label>
            </div>
            <label>No. WA orang tua<input value={f.no_wa_ortu} onChange={(e) => setF({ ...f, no_wa_ortu: e.target.value })} placeholder="08xxxxxxxxxx" inputMode="tel" /></label>
            <label>Alamat<input value={f.alamat} onChange={(e) => setF({ ...f, alamat: e.target.value })} /></label>
            <button className="primary">Tambah Siswa</button>
          </form>
        </Neo>
        <Neo className="formCard">
          <h2>Impor dari Excel</h2>
          <p className="muted">File Excel (.xlsx) dengan kolom <b>NIS, NISN, Nama, JK, Kelas, Tahun Ajaran, Nama Ayah, Nama Ibu, No WA Orang Tua, Alamat</b>. Impor ulang file yang sama aman: siswa yang sudah ada tidak digandakan, data orang tuanya dilengkapi dari file.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
            <button className="primary compact" onClick={unduhTemplate}><FileText size={17} /> Unduh Template Excel</button>
            <label className="primary compact" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <PlusCircle size={17} /> Pilih File Excel
              <input type="file" accept=".xlsx,.xls,.csv" onChange={pilihFile} style={{ display: 'none' }} />
            </label>
          </div>
          {impFile && <p className="muted" style={{ marginTop: 12 }}>File: <b>{impFile}</b> — {impRows.length} baris terbaca, {impRows.filter((r) => r.valid).length} valid.</p>}
          {impRows.length > 0 && <>
            <div className="rekapWrap" style={{ marginTop: 12 }}><table className="rekapTable"><thead><tr><th>NIS</th><th>Nama</th><th>JK</th><th>Kelas</th><th>Tahun</th><th>Status</th></tr></thead><tbody>{impRows.slice(0, 10).map((r, i) => <tr key={i} className={r.valid ? '' : 'tidakValid'}><td>{r.nis || '-'}</td><td className="nama">{r.nama || '-'}</td><td>{r.jk}</td><td>{r.kelas || '-'}</td><td>{r.tahun_ajaran}</td><td>{r.valid ? 'Siap' : 'Tidak lengkap'}</td></tr>)}</tbody></table></div>
            {impRows.length > 10 && <p className="muted">…dan {impRows.length - 10} baris lagi.</p>}
            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <button className="primary" onClick={imporExcel} disabled={impBusy}>{impBusy ? 'Mengimpor…' : `Impor ${impRows.filter((r) => r.valid).length} Siswa`}</button>
              <button className="primary compact" style={{ background: '#e6e2f5', color: '#44358d' }} onClick={() => { setImpRows([]); setImpFile(''); }}>Batal</button>
            </div>
          </>}
          {impResult && <div style={{ marginTop: 12 }}><p><b>Impor selesai:</b> {impResult.berhasil} berhasil • {impResult.diperbarui || 0} data orang tua dilengkapi • {impResult.duplikat} duplikat (dilewati) • {impResult.gagal} gagal, dari {impResult.total} baris.</p>{impResult.errors?.length > 0 && <ul style={{ marginTop: 8, fontSize: 13 }}>{impResult.errors.map((e: Any, i: number) => <li key={i}>NIS {e.nis}: {e.alasan}</li>)}</ul>}</div>}
        </Neo>
        <div className="searchBar"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama siswa atau orang tua…" /><select value={kelas} onChange={(e) => { setKelas(e.target.value); load(e.target.value); }} style={{ border: 'none', background: 'transparent', width: 'auto', boxShadow: 'none' }}><option value="">Semua kelas</option>{daftarKelas.map((k) => <option key={k} value={k}>{k}</option>)}</select></div>
        <div className="adminList">
          {list.filter((s) => !q || (s.nama + ' ' + (s.nama_ayah || '') + ' ' + (s.nama_ibu || '')).toLowerCase().includes(q.toLowerCase())).map((s) => (
            <Neo key={s.id} className="adminRow">
              <div className="adminInfo"><b>{s.nama}</b><span>NIS {s.nis}{s.nisn ? ` • NISN ${s.nisn}` : ''} • {s.jk === 'P' ? 'Perempuan' : 'Laki-laki'}</span><small>Kelas {s.kelas} • {s.tahun_ajaran}</small>
                {(s.nama_ayah || s.nama_ibu) && <small>Orang tua: {[s.nama_ayah, s.nama_ibu].filter(Boolean).join(' / ')}</small>}
                {s.alamat && <small>{s.alamat}</small>}
              </div>
              <div className="adminActions">
                {s.no_wa_ortu && <a className="iconBtn" href={waLink(s.no_wa_ortu)} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>WA Orang Tua</a>}
                <button className="iconBtn" onClick={() => editId === s.id ? setEditId('') : mulaiEdit(s)}>Ubah</button>
                <button className="dangerBtn" onClick={() => hapus(s)}><Trash2 size={16} /> Hapus</button>
              </div>
              {editId === s.id && <div style={{ flexBasis: '100%' }}>
                <div className="pasangan">
                  <label>NIS<input value={ef.nis} onChange={(e) => setEf({ ...ef, nis: e.target.value })} /></label>
                  <label>NISN<input value={ef.nisn} onChange={(e) => setEf({ ...ef, nisn: e.target.value })} placeholder="10 digit" inputMode="numeric" /></label>
                </div>
                <label>Nama lengkap<input value={ef.nama} onChange={(e) => setEf({ ...ef, nama: e.target.value })} /></label>
                <div className="pasangan">
                  <label>Jenis kelamin<select value={ef.jk} onChange={(e) => setEf({ ...ef, jk: e.target.value })}><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></label>
                  <label>Kelas<input value={ef.kelas} onChange={(e) => setEf({ ...ef, kelas: e.target.value })} /></label>
                </div>
                <label>Tahun ajaran<input value={ef.tahun_ajaran} onChange={(e) => setEf({ ...ef, tahun_ajaran: e.target.value })} /></label>
                <p className="grupLabel">Data orang tua</p>
                <div className="pasangan">
                  <label>Nama ayah<input value={ef.nama_ayah} onChange={(e) => setEf({ ...ef, nama_ayah: e.target.value })} /></label>
                  <label>Nama ibu<input value={ef.nama_ibu} onChange={(e) => setEf({ ...ef, nama_ibu: e.target.value })} /></label>
                </div>
                <label>No. WA orang tua<input value={ef.no_wa_ortu} onChange={(e) => setEf({ ...ef, no_wa_ortu: e.target.value })} placeholder="08xxxxxxxxxx" inputMode="tel" /></label>
                <label>Alamat<input value={ef.alamat} onChange={(e) => setEf({ ...ef, alamat: e.target.value })} /></label>
                <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                  <button className="primary compact" onClick={simpanEdit}><Save size={16} /> Simpan</button>
                  <button className="iconBtn" onClick={() => setEditId('')}>Batal</button>
                </div>
              </div>}
            </Neo>
          ))}
          {!list.length && <Neo><p className="muted">Belum ada data siswa. Tambahkan siswa dulu sebelum mengisi absen atau nilai.</p></Neo>}
        </div>
      </>}
    </AkademikShell>
  );
}

// Cetak rekap ke jendela baru (dipakai Absensi & Nilai): kop sekolah,
// tabel rekap, dan kolom tanda tangan Kepala Sekolah + Wali Kelas.
// Polanya sama seperti Cetak Laporan di halaman Wali Kelas.
function escHtml(v: any) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Mg', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb'];
// Daftar mapel untuk dropdown Nilai (Kelas 1 Fase A + mapel umum SD/MI).
const MAPEL_LIST = ['Bahasa Indonesia', 'Matematika', 'Pendidikan Pancasila', 'Pendidikan Agama Islam', 'PJOK', 'Seni Rupa', 'Muatan Lokal Bahasa Jawa', 'Bahasa Inggris'];
// Kolom grid nilai per kategori (Harian 1-8, PR 1-4, dst.) + warna
// kepala kolomnya supaya kelompoknya mudah dibedakan saat menggeser.
const KOLOM_NILAI = [
  { jenis: 'Harian', jumlah: 8, warna: '#e2f5ec' },
  { jenis: 'PR', jumlah: 4, warna: '#fdf3d7' },
  { jenis: 'Tugas', jumlah: 4, warna: '#e3edfd' },
  { jenis: 'Projek', jumlah: 2, warna: '#f3e8fd' },
  { jenis: 'Portofolio', jumlah: 2, warna: '#ffe9f0' },
  { jenis: 'Sumatif', jumlah: 4, warna: '#ffe8d9' },
  { jenis: 'STS', jumlah: 1, warna: '#e8e4fb' },
  { jenis: 'SAS', jumlah: 1, warna: '#e8e4fb' },
];
// Pilihan dropdown Kelas: dari kelas yang sudah ada di Data Siswa;
// kalau Data Siswa masih kosong, pakai pilihan bawaan 1A-1F.
function useKelasOptions() {
  const [daftarKelas, setDaftarKelas] = useState<string[]>([]);
  useEffect(() => {
    api('/api/siswa').then((j) => setDaftarKelas([...new Set<string>((j.data || []).map((s: Any) => s.kelas))])).catch(() => {});
  }, []);
  return daftarKelas.length ? daftarKelas : ['1A', '1B', '1C', '1D', '1E', '1F'];
}
function KelasSelect({ value, onChange, semua, required, className, style }: { value: string; onChange: (v: string) => void; semua?: boolean; required?: boolean; className?: string; style?: React.CSSProperties }) {
  const options = useKelasOptions();
  const opts = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <select value={value} required={required} className={className} style={style} onChange={(e) => onChange(e.target.value)}>
      <option value="">{semua ? 'Semua kelas' : 'Pilih kelas'}</option>
      {opts.map((k) => <option key={k} value={k}>{k}</option>)}
    </select>
  );
}
function cetakLaporanJendela(judul: string, sub: string, thead: string, tbody: string, me: Any) {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;
  win.document.write(`<html><head><title>${escHtml(judul)}</title><style>@page{size:A4;margin:18mm 16mm}body{font-family:'Times New Roman',Times,serif;color:#000;line-height:1.45;font-size:12pt;margin:0}.header{text-align:center;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:16px}.school-name{font-size:15pt;font-weight:bold;margin:0;text-transform:uppercase;letter-spacing:.5px}.header p{margin:2px 0 0;font-size:11pt}h1{text-align:center;font-size:13pt;text-transform:uppercase;text-decoration:underline;margin:14px 0 12px}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #000;padding:4px 6px;font-size:11pt;text-align:left;vertical-align:top}th{text-align:center;font-weight:bold}td.num,th.num{text-align:center}.footer{margin-top:36px;display:flex;justify-content:space-between;font-size:12pt}.sign-box{text-align:center;width:240px}.sign-space{height:64px}.sign-name{font-weight:bold;text-decoration:underline}</style></head><body><div class="header"><h2 class="school-name">${escHtml(me.sekolah || 'Sekolah')}</h2><p>${escHtml(sub)}</p></div><h1>${escHtml(judul)}</h1><table><thead>${thead}</thead><tbody>${tbody}</tbody></table><div class="footer"><div class="sign-box">Mengetahui,<br>Kepala Sekolah<br><div class="sign-space"></div><span class="sign-name">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></div><div class="sign-box">Dicetak pada ${new Date().toLocaleDateString('id-ID')},<br>Wali Kelas<br><div class="sign-space"></div><span class="sign-name">${escHtml(me.nama || '')}</span><br>NIP: ${escHtml(me.nip || '-')}</div></div><script>window.print();<\/script></body></html>`);
  win.document.close();
}

function AbsenPage() {
  const [tab, setTab] = useState<'input' | 'rekap'>('input');
  const [kelas, setKelas] = useState('');
  const now = new Date();
  const [bulanTahun, setBulanTahun] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [siswaGrid, setSiswaGrid] = useState<Any[]>([]);
  const [grid, setGrid] = useState<Record<string, string>>({});
  const [libur, setLibur] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(false);
  const [loadedKey, setLoadedKey] = useState('');
  const [rekap, setRekap] = useState<Any[]>([]);
  // Rekap per rentang bulan, bawaannya semester ganjil Juli-Desember.
  const [bulanAwal, setBulanAwal] = useState('7');
  const [bulanAkhir, setBulanAkhir] = useState('12');
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [notReady, setNotReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const me: Any = useMemo(() => { try { return JSON.parse(localStorage.getItem('pk1_user') || '{}'); } catch { return {}; } }, []);
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }

  // Tanggal-tanggal dalam bulan yang dipilih.
  const [thn, bln] = bulanTahun.split('-').map(Number);
  const dates = Array.from({ length: new Date(thn, bln, 0).getDate() }, (_, i) => {
    const hari = i + 1;
    return { hari, tgl: `${thn}-${String(bln).padStart(2, '0')}-${String(hari).padStart(2, '0')}`, dow: new Date(thn, bln - 1, hari).getDay() };
  });

  async function loadBulan() {
    if (!kelas || !bulanTahun) return;
    try {
      const j = await api(`/api/absen/bulan?kelas=${encodeURIComponent(kelas)}&tahun=${thn}&bulan=${bln}`);
      setSiswaGrid(j.siswa || []);
      const g: Record<string, string> = {};
      (j.absensi || []).forEach((a: Any) => { g[`${a.siswa_id}|${a.tanggal}`] = a.status; });
      setGrid(g);
      setLibur(new Set<string>(j.libur || []));
      setDirty(false);
    } catch (e: any) { if (e.message === 'AKADEMIK_BELUM_SIAP') setNotReady(true); else setErr(e.message); }
  }
  // Muat grid otomatis saat kelas/bulan berubah (klik bulan -> tanggal muncul).
  useEffect(() => {
    const key = `${kelas}|${bulanTahun}`;
    if (tab === 'input' && kelas && key !== loadedKey) { setLoadedKey(key); loadBulan(); }
  }, [kelas, bulanTahun, tab]);

  function gantiKelas(v: string) {
    if (dirty && !confirm('Ada perubahan absensi yang belum disimpan. Pindah kelas?')) return;
    setKelas(v);
  }
  function gantiBulan(v: string) {
    if (!v) return;
    if (dirty && !confirm('Ada perubahan absensi yang belum disimpan. Pindah bulan?')) return;
    setBulanTahun(v);
  }
  function setCell(sid: string, tgl: string, v: string) {
    setGrid((g) => ({ ...g, [`${sid}|${tgl}`]: v }));
    setDirty(true);
  }
  // Hadir Semua: isi sel yang masih kosong dengan H (S/I/A tidak ditimpa,
  // tanggal libur dilewati).
  function hadirSemua() {
    const g = { ...grid };
    let n = 0;
    siswaGrid.forEach((s) => dates.forEach((d) => {
      const key = `${s.id}|${d.tgl}`;
      if (!libur.has(d.tgl) && !g[key]) { g[key] = 'H'; n++; }
    }));
    setGrid(g);
    if (n) { setDirty(true); say(`${n} sel kosong diisi Hadir. Jangan lupa klik Simpan.`); }
    else say('Semua sel sudah terisi.');
  }
  async function setLiburDates(tanggals: string[], aktif: boolean) {
    try {
      await api('/api/absen/libur', { method: 'POST', body: JSON.stringify({ tanggals, aktif }) });
      setLibur((prev) => { const s = new Set(prev); tanggals.forEach((t) => aktif ? s.add(t) : s.delete(t)); return s; });
      say(aktif ? 'Tanggal ditandai hari libur.' : 'Tanda hari libur dibatalkan.');
    } catch (e: any) {
      if (e.message === 'LIBUR_BELUM_SIAP') setErr('Fitur hari libur butuh migrasi 0012. Jalankan SQL migrasi 0012 di D1 Console dulu.');
      else setErr(e.message);
    }
  }
  function tandaiMingguLibur() {
    const minggu = dates.filter((d) => d.dow === 0 && !libur.has(d.tgl)).map((d) => d.tgl);
    if (!minggu.length) { say('Semua hari Minggu bulan ini sudah ditandai libur.'); return; }
    setLiburDates(minggu, true);
  }
  async function simpanBulan() {
    if (!siswaGrid.length) return;
    setBusy(true); setErr('');
    const items: Any[] = [];
    siswaGrid.forEach((s) => dates.forEach((d) => {
      if (libur.has(d.tgl)) return;
      items.push({ siswa_id: s.id, tanggal: d.tgl, status: grid[`${s.id}|${d.tgl}`] || '' });
    }));
    try {
      await api('/api/absen/bulan', { method: 'POST', body: JSON.stringify({ kelas, items }) });
      setDirty(false); say('Absensi bulan ini tersimpan.');
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  function loadRekap() {
    if (!kelas) return;
    api(`/api/absen/rekap?kelas=${encodeURIComponent(kelas)}&bulan_awal=${bulanAwal}&bulan_akhir=${bulanAkhir}`).then((j) => setRekap(j.data || [])).catch((e: any) => { if (e.message === 'AKADEMIK_BELUM_SIAP') setNotReady(true); else setErr(e.message); });
  }
  function cetakRekap() {
    if (!rekap.length) return;
    const periode = bulanAwal === '1' && bulanAkhir === '12'
      ? 'Semua bulan'
      : bulanAwal === bulanAkhir
        ? NAMA_BULAN[Number(bulanAwal) - 1]
        : `${NAMA_BULAN[Number(bulanAwal) - 1]} – ${NAMA_BULAN[Number(bulanAkhir) - 1]}`;
    const thead = '<tr><th>No</th><th>Nama</th><th class="num">H</th><th class="num">S</th><th class="num">I</th><th class="num">A</th><th class="num">Jml</th><th class="num">Hadir %</th></tr>';
    const tbody = rekap.map((r, i) => `<tr><td>${i + 1}</td><td>${escHtml(r.nama)}</td><td class="num">${r.H}</td><td class="num">${r.S}</td><td class="num">${r.I}</td><td class="num">${r.A}</td><td class="num">${r.total}</td><td class="num">${r.persen}%</td></tr>`).join('');
    cetakLaporanJendela('Rekap Absensi', `Kelas ${kelas} • ${periode}`, thead, tbody, me);
  }
  return (
    <AkademikShell title="Absensi" sub="Absen bulanan per kelas: pilih bulan, isi H/S/I/A per tanggal." err={err} toast={toast}>
      {notReady ? <AkademikNotReady /> : <>
        <div className="waliTabs">
          <button className={tab === 'input' ? 'active' : ''} onClick={() => setTab('input')}>Input Bulanan</button>
          <button className={tab === 'rekap' ? 'active' : ''} onClick={() => { setTab('rekap'); loadRekap(); }}>Rekap &amp; Cetak</button>
        </div>
        {tab === 'input' && <>
          <Neo className="formCard">
            <div className="grid2">
              <label>Kelas<KelasSelect value={kelas} onChange={gantiKelas} /></label>
              <label>Bulan<input type="month" value={bulanTahun} onChange={(e) => gantiBulan(e.target.value)} /></label>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <button className="primary compact" onClick={hadirSemua} disabled={!siswaGrid.length}><CheckCircle size={17} /> Hadir Semua</button>
              <button className="primary compact" onClick={tandaiMingguLibur} disabled={!siswaGrid.length}>Tandai Minggu Libur</button>
              <button className="primary compact" onClick={simpanBulan} disabled={busy || !siswaGrid.length}><Save size={17} /> {busy ? 'Menyimpan…' : 'Simpan Absensi'}</button>
            </div>
            <p className="muted" style={{ marginTop: 10 }}>Klik tanggal di kepala tabel untuk menandai/membatalkan <b>hari libur</b>. <b>Hadir Semua</b> mengisi sel yang masih kosong (tidak menimpa S/I/A). H = Hadir, S = Sakit, I = Izin, A = Alpa. Nama siswa tetap terlihat saat tabel digeser ke samping.</p>
          </Neo>
          {!kelas && <Neo><p className="muted">Pilih kelas dulu, lalu tabel absensi satu bulan akan muncul.</p></Neo>}
          {kelas && !siswaGrid.length && <Neo><p className="muted">Tidak ada siswa di kelas {kelas}. Tambahkan dulu di menu Data Siswa.</p></Neo>}
          {siswaGrid.length > 0 && <Neo>
            <div className="gridAbsenWrap">
              <table className="gridAbsen">
                <thead><tr>
                  <th className="noCol">No</th>
                  <th className="namaCol">Nama Siswa</th>
                  {dates.map((d) => (
                    <th key={d.tgl} className={libur.has(d.tgl) ? 'libur' : ''} onClick={() => setLiburDates([d.tgl], !libur.has(d.tgl))} title="Klik untuk tandai/batalkan hari libur">
                      {d.hari}<small>{HARI[d.dow]}</small>
                    </th>
                  ))}
                </tr></thead>
                <tbody>
                  {siswaGrid.map((s, i) => (
                    <tr key={s.id}>
                      <td className="noCol">{i + 1}</td>
                      <td className="namaCol"><b>{s.nama}</b><small>NIS {s.nis}</small></td>
                      {dates.map((d) => {
                        const isLibur = libur.has(d.tgl);
                        const v = grid[`${s.id}|${d.tgl}`] || '';
                        return (
                          <td key={d.tgl} className={isLibur ? 'libur' : ''}>
                            {isLibur ? <span className="liburMark">—</span> : (
                              <select className={`absSel ${v.toLowerCase()}`} value={v} onChange={(e) => setCell(s.id, d.tgl, e.target.value)}>
                                <option value="">–</option><option value="H">H</option><option value="S">S</option><option value="I">I</option><option value="A">A</option>
                              </select>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {dirty && <p className="muted" style={{ marginTop: 10 }}>Ada perubahan yang belum disimpan — klik <b>Simpan Absensi</b>.</p>}
          </Neo>}
        </>}
        {tab === 'rekap' && <>
          <Neo className="formCard">
            <div className="grid2">
              <label style={{ gridColumn: '1 / -1' }}>Kelas<KelasSelect value={kelas} onChange={setKelas} /></label>
            </div>
            <p className="grupLabel">Rentang bulan</p>
            <div className="pasangan">
              <label>Bulan Awal<select value={bulanAwal} onChange={(e) => setBulanAwal(e.target.value)}>{NAMA_BULAN.map((b, i) => <option key={b} value={i + 1}>{b}</option>)}</select></label>
              <label>Bulan Akhir<select value={bulanAkhir} onChange={(e) => setBulanAkhir(e.target.value)}>{NAMA_BULAN.map((b, i) => <option key={b} value={i + 1}>{b}</option>)}</select></label>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
              <button className="iconBtn" onClick={() => { setBulanAwal('7'); setBulanAkhir('12'); }}>Semester Ganjil (Jul–Des)</button>
              <button className="iconBtn" onClick={() => { setBulanAwal('1'); setBulanAkhir('6'); }}>Semester Genap (Jan–Jun)</button>
              <button className="iconBtn" onClick={() => { setBulanAwal('1'); setBulanAkhir('12'); }}>Semua Bulan</button>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
              <button className="primary compact" onClick={loadRekap} disabled={!kelas}>Tampilkan Rekap</button>
              <button className="primary compact" onClick={cetakRekap} disabled={!rekap.length}><Printer size={17} /> Cetak Rekap</button>
            </div>
          </Neo>
          {rekap.length > 0 && <Neo><div className="rekapWrap"><table className="rekapTable"><thead><tr><th className="num">No</th><th>Nama</th><th className="num">H</th><th className="num">S</th><th className="num">I</th><th className="num">A</th><th className="num">Jml</th><th className="num">Hadir %</th></tr></thead><tbody>{rekap.map((r, i) => <tr key={r.siswa_id}><td className="num">{i + 1}</td><td className="nama">{r.nama}</td><td className="num">{r.H}</td><td className="num">{r.S}</td><td className="num">{r.I}</td><td className="num">{r.A}</td><td className="num">{r.total}</td><td className="num kuat">{r.persen}%</td></tr>)}</tbody></table></div></Neo>}
        </>}
      </>}
    </AkademikShell>
  );
}

function NilaiPage() {
  const now = new Date();
  const bulanNow = now.getMonth() + 1;
  // Semester ganjil = Juli-Desember, genap = Januari-Juni.
  const taNow = bulanNow >= 7 ? `${now.getFullYear()}/${now.getFullYear() + 1}` : `${now.getFullYear() - 1}/${now.getFullYear()}`;
  const [tab, setTab] = useState<'input' | 'rekap'>('input');
  const [kelas, setKelas] = useState('');
  const [mapel, setMapel] = useState('');
  const [semester, setSemester] = useState(bulanNow >= 7 ? 'ganjil' : 'genap');
  const [tahunAjaran, setTahunAjaran] = useState(taNow);
  const [siswaGrid, setSiswaGrid] = useState<Any[]>([]);
  const [grid, setGrid] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [loadedKey, setLoadedKey] = useState('');
  const [kkm, setKkm] = useState(75);
  const [kkmMap, setKkmMap] = useState<Record<string, number>>({});
  const [rekap, setRekap] = useState<Any[]>([]);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [notReady, setNotReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const me: Any = useMemo(() => { try { return JSON.parse(localStorage.getItem('pk1_user') || '{}'); } catch { return {}; } }, []);
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }
  useEffect(() => { if (me.mapel) setMapel(me.mapel); }, []);
  // Mapel dari profil yang tidak ada di daftar tetap bisa dipilih.
  const mapelOptions = !mapel || MAPEL_LIST.includes(mapel) ? MAPEL_LIST : [mapel, ...MAPEL_LIST];
  const taAwal = Number(taNow.substring(0, 4));
  const taOptions = [taAwal - 2, taAwal - 1, taAwal, taAwal + 1].map((y) => `${y}/${y + 1}`);
  const kolom: { jenis: string; urutan: number; jumlah: number; warna: string }[] = [];
  KOLOM_NILAI.forEach((k) => { for (let i = 1; i <= k.jumlah; i++) kolom.push({ jenis: k.jenis, urutan: i, jumlah: k.jumlah, warna: k.warna }); });

  function jagaDirty(aksi: () => void) {
    if (dirty && !confirm('Ada perubahan nilai yang belum disimpan. Lanjut pindah?')) return;
    aksi();
  }
  async function loadGrid() {
    if (!kelas || !mapel) return;
    try {
      const j = await api(`/api/nilai/grid?kelas=${encodeURIComponent(kelas)}&mapel=${encodeURIComponent(mapel)}&semester=${semester}&tahun_ajaran=${encodeURIComponent(tahunAjaran)}`);
      setSiswaGrid(j.siswa || []);
      const g: Record<string, string> = {};
      (j.nilai || []).forEach((n: Any) => { g[`${n.siswa_id}|${n.jenis_nilai}|${n.urutan}`] = String(n.skor); });
      setGrid(g);
      if (typeof j.kkm === 'number') setKkm(j.kkm);
      setDirty(false);
    } catch (e: any) {
      if (e.message === 'AKADEMIK_BELUM_SIAP') setNotReady(true);
      else if (e.message === 'NILAI_GRID_BELUM_SIAP') setErr('Grid nilai butuh migrasi 0013. Jalankan SQL migrasi 0013 di D1 Console dulu.');
      else setErr(e.message);
    }
  }
  // Muat grid otomatis saat kelas/mapel/semester/tahun ajaran berubah.
  useEffect(() => {
    const key = `${kelas}|${mapel}|${semester}|${tahunAjaran}`;
    if (tab === 'input' && kelas && mapel && key !== loadedKey) { setLoadedKey(key); loadGrid(); }
  }, [kelas, mapel, semester, tahunAjaran, tab]);
  function setCell(sid: string, jenis: string, urutan: number, v: string) {
    if (v !== '' && (!/^\d{1,3}$/.test(v) || Number(v) > 100)) return;
    setGrid((g) => ({ ...g, [`${sid}|${jenis}|${urutan}`]: v }));
    setDirty(true);
  }
  async function simpanGrid() {
    if (!siswaGrid.length) return;
    setBusy(true); setErr('');
    const items: Any[] = [];
    siswaGrid.forEach((s) => kolom.forEach((k) => {
      items.push({ siswa_id: s.id, jenis: k.jenis, urutan: k.urutan, skor: grid[`${s.id}|${k.jenis}|${k.urutan}`] ?? '' });
    }));
    try {
      await api('/api/nilai/grid', { method: 'POST', body: JSON.stringify({ kelas, mapel, semester, tahun_ajaran: tahunAjaran, items }) });
      setDirty(false); say('Nilai tersimpan.');
    } catch (e: any) {
      if (e.message === 'NILAI_GRID_BELUM_SIAP') setErr('Grid nilai butuh migrasi 0013. Jalankan SQL migrasi 0013 di D1 Console dulu.');
      else setErr(e.message);
    } finally { setBusy(false); }
  }
  function loadRekap() {
    if (!kelas) return;
    api(`/api/nilai/rekap?kelas=${encodeURIComponent(kelas)}${mapel ? `&mapel=${encodeURIComponent(mapel)}` : ''}&semester=${semester}&tahun_ajaran=${encodeURIComponent(tahunAjaran)}`).then((j) => { setRekap(j.data || []); setKkmMap(j.kkm || {}); }).catch((e: any) => { if (e.message === 'AKADEMIK_BELUM_SIAP') setNotReady(true); else setErr(e.message); });
  }
  // KKM mapel yang sedang dipilih; disimpan saat kolomnya ditinggalkan.
  async function simpanKkm(v: string) {
    const n = Number(v);
    if (!mapel || !Number.isInteger(n) || n < 0 || n > 100 || n === kkm) return;
    try {
      await api('/api/nilai/kkm', { method: 'POST', body: JSON.stringify({ mapel, kkm: n }) });
      setKkm(n);
      say(`KKM ${mapel} disimpan: ${n}. Nilai di bawahnya ditandai merah.`);
    } catch (e: any) {
      if (e.message === 'KKM_BELUM_SIAP') setErr('Pengaturan KKM butuh migrasi 0014. Jalankan SQL migrasi 0014 di D1 Console dulu.');
      else setErr(e.message);
    }
  }
  function salinRapor() {
    const head = ['Nama', 'Mapel', 'PR', 'Harian', 'Tugas', 'Projek', 'Portofolio', 'Sumatif', 'STS', 'SAS', 'Rata-rata'];
    const lines = [head.join('\t'), ...rekap.map((r) => [r.nama, r.mapel, r.PR, r.Harian, r.Tugas, r.Projek, r.Portofolio, r.Sumatif, r.STS, r.SAS, r.AVG].join('\t'))];
    const text = lines.join('\n');
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2500); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    else fallbackCopy(text, done);
  }
  function fallbackCopy(text: string, done: () => void) {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch { setErr('Gagal menyalin. Coba lagi.'); }
    document.body.removeChild(ta);
  }
  function cetakRekap() {
    if (!rekap.length) return;
    const thead = '<tr><th>No</th><th>Nama</th><th>Mapel</th><th class="num">PR</th><th class="num">HRN</th><th class="num">TGS</th><th class="num">PRJ</th><th class="num">PFT</th><th class="num">SUM</th><th class="num">STS</th><th class="num">SAS</th><th class="num">AVG</th><th class="num">Ket.</th></tr>';
    const tbody = rekap.map((r, i) => { const kk = kkmMap[r.mapel] ?? 75; const ket = r.AVG === 0 ? '–' : r.AVG >= kk ? 'Tuntas' : 'Belum Tuntas'; return `<tr><td>${i + 1}</td><td>${escHtml(r.nama)}</td><td>${escHtml(r.mapel)}</td><td class="num">${r.PR}</td><td class="num">${r.Harian}</td><td class="num">${r.Tugas}</td><td class="num">${r.Projek}</td><td class="num">${r.Portofolio}</td><td class="num">${r.Sumatif}</td><td class="num">${r.STS}</td><td class="num">${r.SAS}</td><td class="num">${r.AVG}</td><td class="num">${ket}</td></tr>`; }).join('');
    cetakLaporanJendela('Rekap Nilai', `Kelas ${kelas}${mapel ? ` • ${mapel}` : ''} • Semester ${semester === 'ganjil' ? 'Ganjil (Jul–Des)' : 'Genap (Jan–Jun)'} ${tahunAjaran}`, thead, tbody, me);
  }
  return (
    <AkademikShell title="Nilai" sub="Input nilai per semester: Harian, PR, Tugas, Projek, Portofolio, Sumatif, STS, SAS — rekapnya bisa langsung disalin untuk rapor." err={err} toast={toast}>
      {notReady ? <AkademikNotReady /> : <>
        <div className="waliTabs">
          <button className={tab === 'input' ? 'active' : ''} onClick={() => setTab('input')}>Input Nilai</button>
          <button className={tab === 'rekap' ? 'active' : ''} onClick={() => { setTab('rekap'); loadRekap(); }}>Rekap, Salin &amp; Cetak</button>
        </div>
        {tab === 'input' && <>
          <Neo className="formCard">
            <div className="grid2">
              <label>Kelas<KelasSelect value={kelas} onChange={(v) => jagaDirty(() => setKelas(v))} /></label>
              <label>Mata Pelajaran<select value={mapel} onChange={(e) => jagaDirty(() => setMapel(e.target.value))}><option value="">Pilih mata pelajaran</option>{mapelOptions.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
              <label>Semester<select value={semester} onChange={(e) => jagaDirty(() => setSemester(e.target.value))}><option value="ganjil">Ganjil (Juli–Desember)</option><option value="genap">Genap (Januari–Juni)</option></select></label>
              <label>Tahun Ajaran<select value={tahunAjaran} onChange={(e) => jagaDirty(() => setTahunAjaran(e.target.value))}>{taOptions.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
              <label>KKM {mapel ? `(${mapel})` : ''}<input type="number" min={0} max={100} inputMode="numeric" defaultValue={kkm} key={`${mapel}|${kkm}`} disabled={!mapel} onBlur={(e) => simpanKkm(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></label>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <button className="primary compact" onClick={simpanGrid} disabled={busy || !siswaGrid.length}><Save size={17} /> {busy ? 'Menyimpan…' : 'Simpan Nilai'}</button>
            </div>
            <p className="muted" style={{ marginTop: 10 }}>Isi angka 0–100 di tiap kolom: <b>Harian 1–8, PR 1–4, Tugas 1–4, Projek 1–2, Portofolio 1–2, Sumatif 1–4, STS, SAS</b>. Sel kosong berarti belum ada nilai. Nilai <b>di bawah KKM otomatis berwarna merah</b> — itu yang perlu remedial. Nilai semester ganjil dan genap tersimpan terpisah. Nama siswa tetap terlihat saat tabel digeser ke samping.</p>
          </Neo>
          {(!kelas || !mapel) && <Neo><p className="muted">Pilih kelas dan mata pelajaran dulu, lalu tabel nilai akan muncul.</p></Neo>}
          {kelas && mapel && !siswaGrid.length && <Neo><p className="muted">Tidak ada siswa di kelas {kelas}. Tambahkan dulu di menu Data Siswa.</p></Neo>}
          {siswaGrid.length > 0 && <Neo>
            <div className="gridAbsenWrap">
              <table className="gridAbsen gridNilai">
                <thead><tr>
                  <th className="noCol">No</th>
                  <th className="namaCol">Nama Siswa</th>
                  {kolom.map((k) => (
                    <th key={`${k.jenis}|${k.urutan}`} style={{ background: k.warna }}>
                      {k.jumlah > 1 ? <><span className="kolJenis">{k.jenis}</span><span className="kolNo">{k.urutan}</span></> : <span className="kolNo">{k.jenis}</span>}
                    </th>
                  ))}
                </tr></thead>
                <tbody>
                  {siswaGrid.map((s, i) => (
                    <tr key={s.id}>
                      <td className="noCol">{i + 1}</td>
                      <td className="namaCol"><b>{s.nama}</b><small>NIS {s.nis}</small></td>
                      {kolom.map((k) => {
                        const v = grid[`${s.id}|${k.jenis}|${k.urutan}`] ?? '';
                        const kurang = v !== '' && Number(v) < kkm;
                        return (
                          <td key={`${k.jenis}|${k.urutan}`}>
                            <input type="number" min={0} max={100} inputMode="numeric" className={`skorSel${kurang ? ' kurang' : ''}`} placeholder="–" value={v} onChange={(e) => setCell(s.id, k.jenis, k.urutan, e.target.value)} />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {dirty && <p className="muted" style={{ marginTop: 10 }}>Ada perubahan yang belum disimpan — klik <b>Simpan Nilai</b>.</p>}
          </Neo>}
        </>}
        {tab === 'rekap' && <>
          <Neo className="formCard">
            <div className="grid2">
              <label>Kelas<KelasSelect value={kelas} onChange={(v) => jagaDirty(() => setKelas(v))} /></label>
              <label>Mata Pelajaran<select value={mapel} onChange={(e) => jagaDirty(() => setMapel(e.target.value))}><option value="">Semua mapel</option>{mapelOptions.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
              <label>Semester<select value={semester} onChange={(e) => jagaDirty(() => setSemester(e.target.value))}><option value="ganjil">Ganjil (Juli–Desember)</option><option value="genap">Genap (Januari–Juni)</option></select></label>
              <label>Tahun Ajaran<select value={tahunAjaran} onChange={(e) => jagaDirty(() => setTahunAjaran(e.target.value))}>{taOptions.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="primary compact" onClick={loadRekap} disabled={!kelas}>Tampilkan Rekap</button>
              <button className="primary compact" onClick={salinRapor} disabled={!rekap.length}><Copy size={17} /> {copied ? 'Tersalin!' : 'Salin untuk Rapor'}</button>
              <button className="primary compact" onClick={cetakRekap} disabled={!rekap.length}><Printer size={17} /> Cetak Rekap</button>
            </div>
            <p className="muted" style={{ marginTop: 10 }}>Tombol salin menyalin tabel sebagai teks bertab — tempel langsung ke spreadsheet atau aplikasi rapor.</p>
          </Neo>
          {rekap.length > 0 && <Neo>
            <p className="muted" style={{ marginBottom: 10 }}>
              {(() => { const belum = rekap.filter((r) => r.AVG > 0 && r.AVG < (kkmMap[r.mapel] ?? 75)).length; return belum ? <><b style={{ color: '#b02a35' }}>{belum} dari {rekap.length} belum mencapai KKM</b> — perlu remedial. Angka merah di bawah KKM mapelnya.</> : <>Semua sudah mencapai KKM. Angka merah berarti di bawah KKM mapelnya.</>; })()}
            </p>
            <div className="rekapWrap"><table className="rekapTable"><thead><tr><th>Siswa</th><th>Mapel</th><th className="num">PR</th><th className="num">HRN</th><th className="num">TGS</th><th className="num">PRJ</th><th className="num">PFT</th><th className="num">SUM</th><th className="num">STS</th><th className="num">SAS</th><th className="num">AVG</th><th className="num">Ket.</th></tr></thead><tbody>{rekap.map((r) => { const kk = kkmMap[r.mapel] ?? 75; const merah = (v: number) => v > 0 && v < kk ? { color: '#b02a35' } : undefined; return <tr key={r.siswa_id + r.mapel}><td className="nama">{r.nama}</td><td>{r.mapel}</td><td className="num" style={merah(r.PR)}>{r.PR}</td><td className="num" style={merah(r.Harian)}>{r.Harian}</td><td className="num" style={merah(r.Tugas)}>{r.Tugas}</td><td className="num" style={merah(r.Projek)}>{r.Projek}</td><td className="num" style={merah(r.Portofolio)}>{r.Portofolio}</td><td className="num" style={merah(r.Sumatif)}>{r.Sumatif}</td><td className="num" style={merah(r.STS)}>{r.STS}</td><td className="num" style={merah(r.SAS)}>{r.SAS}</td><td className="num kuat" style={merah(r.AVG)}>{r.AVG}</td><td className="num">{r.AVG === 0 ? <span className="muted">–</span> : r.AVG >= kk ? <span className="badgeTuntas">Tuntas</span> : <span className="badgeBelum">Belum Tuntas</span>}</td></tr>; })}</tbody></table></div>
          </Neo>}
        </>}
      </>}
    </AkademikShell>
  );
}

// Menu Rapor: katrol rentang nilai. Nilai Harian (Harian/PR/Tugas/
// Projek/Portofolio/Sumatif) dan Nilai SAS (STS+SAS) digabung dengan
// bobot, lalu dikatrol ke rentang MIN-MAX:
// Nilai Rapor = Min + ((Nilai - Terkecil) / (Terbesar - Terkecil)) x (Max - Min).
// Bobot dan MIN/MAX ditulis manual oleh guru; tabel langsung berubah
// saat angka diubah, dan bisa disimpan supaya awet.
function RaporPage() {
  const now = new Date();
  const bulanNow = now.getMonth() + 1;
  const taNow = bulanNow >= 7 ? `${now.getFullYear()}/${now.getFullYear() + 1}` : `${now.getFullYear() - 1}/${now.getFullYear()}`;
  const [kelas, setKelas] = useState('');
  const [semester, setSemester] = useState(bulanNow >= 7 ? 'ganjil' : 'genap');
  const [tahunAjaran, setTahunAjaran] = useState(taNow);
  const [siswaList, setSiswaList] = useState<Any[]>([]);
  const [mapelList, setMapelList] = useState<string[]>([]);
  const [dataMap, setDataMap] = useState<Record<string, Any>>({});
  const [kkmMap, setKkmMap] = useState<Record<string, number>>({});
  const [bobotHarian, setBobotHarian] = useState('60');
  const [bobotSas, setBobotSas] = useState('40');
  const [nilaiMin, setNilaiMin] = useState('75');
  const [nilaiMax, setNilaiMax] = useState('95');
  const [tab, setTab] = useState('leger');
  const [loadedKey, setLoadedKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [notReady, setNotReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const me: Any = useMemo(() => { try { return JSON.parse(localStorage.getItem('pk1_user') || '{}'); } catch { return {}; } }, []);
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }
  const taAwal = Number(taNow.substring(0, 4));
  const taOptions = [taAwal - 2, taAwal - 1, taAwal, taAwal + 1].map((y) => `${y}/${y + 1}`);

  async function load() {
    if (!kelas) return;
    try {
      const j = await api(`/api/rapor?kelas=${encodeURIComponent(kelas)}&semester=${semester}&tahun_ajaran=${encodeURIComponent(tahunAjaran)}`);
      setSiswaList(j.siswa || []);
      const ada: string[] = j.mapel || [];
      setMapelList([...MAPEL_LIST.filter((m) => ada.includes(m)), ...ada.filter((m) => !MAPEL_LIST.includes(m))]);
      const dm: Record<string, Any> = {};
      (j.data || []).forEach((d: Any) => { dm[`${d.siswa_id}|${d.mapel}`] = d; });
      setDataMap(dm);
      setKkmMap(j.kkm || {});
      if (j.pengaturan) {
        setBobotHarian(String(j.pengaturan.bobot_harian));
        setBobotSas(String(j.pengaturan.bobot_sas));
        setNilaiMin(String(j.pengaturan.nilai_min));
        setNilaiMax(String(j.pengaturan.nilai_max));
      }
    } catch (e: any) { if (e.message === 'AKADEMIK_BELUM_SIAP') setNotReady(true); else setErr(e.message); }
  }
  useEffect(() => {
    const key = `${kelas}|${semester}|${tahunAjaran}`;
    if (kelas && key !== loadedKey) { setLoadedKey(key); load(); }
  }, [kelas, semester, tahunAjaran]);

  const bH = Number(bobotHarian), bS = Number(bobotSas), vMin = Number(nilaiMin), vMax = Number(nilaiMax);
  const pengaturanValid = [bH, bS, vMin, vMax].every((v) => Number.isFinite(v) && v >= 0 && v <= 100) && bH + bS > 0 && vMax > vMin;
  function nilaiAkhir(d: Any) {
    if (!d) return null;
    const adaH = d.nilai_harian !== null && d.nilai_harian !== undefined;
    const adaS = d.nilai_sas !== null && d.nilai_sas !== undefined;
    if (!adaH && !adaS) return null;
    if (adaH && adaS) return (d.nilai_harian * bH + d.nilai_sas * bS) / (bH + bS);
    return adaH ? d.nilai_harian : d.nilai_sas;
  }
  const rentang: Record<string, { min: number; max: number }> = {};
  mapelList.forEach((m) => {
    const vals = siswaList.map((s) => nilaiAkhir(dataMap[`${s.id}|${m}`])).filter((v) => v !== null) as number[];
    if (vals.length) rentang[m] = { min: Math.min(...vals), max: Math.max(...vals) };
  });
  function nilaiRapor(sid: string, m: string) {
    const akhir = nilaiAkhir(dataMap[`${sid}|${m}`]);
    if (akhir === null) return null;
    if (!pengaturanValid) return Math.round(akhir);
    const r = rentang[m];
    if (!r || r.max === r.min) return Math.round(Math.min(vMax, Math.max(vMin, akhir)));
    const hasil = vMin + ((akhir - r.min) / (r.max - r.min)) * (vMax - vMin);
    return Math.round(Math.min(vMax, Math.max(vMin, hasil)));
  }
  function rataRapor(sid: string) {
    const vals = mapelList.map((m) => nilaiRapor(sid, m)).filter((v) => v !== null) as number[];
    return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null;
  }
  async function simpanPengaturan() {
    if (!pengaturanValid) { setErr('Periksa lagi bobot dan batasnya: bobot tidak boleh dua-duanya 0, dan Nilai MAX harus lebih besar dari Nilai MIN.'); return; }
    setBusy(true); setErr('');
    try {
      await api('/api/rapor/pengaturan', { method: 'POST', body: JSON.stringify({ bobot_harian: bH, bobot_sas: bS, nilai_min: vMin, nilai_max: vMax }) });
      say('Pengaturan katrol tersimpan.');
    } catch (e: any) {
      if (e.message === 'RAPOR_BELUM_SIAP') setErr('Menyimpan pengaturan butuh migrasi 0015. Jalankan SQL migrasi 0015 di D1 Console dulu. Tabelnya tetap bisa dipakai dengan angka yang ditulis manual.');
      else setErr(e.message);
    } finally { setBusy(false); }
  }
  function salinLeger() {
    const head = ['No', 'Nama', ...mapelList, 'Rata-rata'];
    const lines = [head.join('\t'), ...siswaList.map((s, i) => [i + 1, s.nama, ...mapelList.map((m) => nilaiRapor(s.id, m) ?? ''), rataRapor(s.id) ?? ''].join('\t'))];
    const text = lines.join('\n');
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2500); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    else fallbackCopy(text, done);
  }
  function fallbackCopy(text: string, done: () => void) {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch { setErr('Gagal menyalin. Coba lagi.'); }
    document.body.removeChild(ta);
  }
  function cetakLeger() {
    if (!siswaList.length || !mapelList.length) return;
    const thead = `<tr><th>No</th><th>Nama</th>${mapelList.map((m) => `<th class="num">${escHtml(m)}</th>`).join('')}<th class="num">Rata-rata</th></tr>`;
    const tbody = siswaList.map((s, i) => `<tr><td>${i + 1}</td><td>${escHtml(s.nama)}</td>${mapelList.map((m) => `<td class="num">${nilaiRapor(s.id, m) ?? '–'}</td>`).join('')}<td class="num">${rataRapor(s.id) ?? '–'}</td></tr>`).join('');
    cetakLaporanJendela('Leger Nilai Rapor', `Kelas ${kelas} • Semester ${semester === 'ganjil' ? 'Ganjil (Jul–Des)' : 'Genap (Jan–Jun)'} ${tahunAjaran} • Bobot Harian:SAS ${bH}:${bS} • Rentang ${vMin}–${vMax}`, thead, tbody, me);
  }
  return (
    <AkademikShell title="Rapor" sub="Leger nilai rapor hasil katrol rentang MIN–MAX, dari nilai yang sudah diisi di menu Nilai." err={err} toast={toast}>
      {notReady ? <AkademikNotReady /> : <>
        <div className="waliTabs">
          <button className={tab === 'leger' ? 'active' : ''} onClick={() => setTab('leger')}>Leger &amp; Katrol</button>
          <button className={tab === 'tp' ? 'active' : ''} onClick={() => setTab('tp')}>Input TP</button>
          <button className={tab === 'ekspor' ? 'active' : ''} onClick={() => setTab('ekspor')}>Ekspor Nilai Rapor</button>
          <button className={tab === 'catatan' ? 'active' : ''} onClick={() => setTab('catatan')}>Catatan Siswa</button>
        </div>
        {tab === 'tp' && <TpTab say={say} setErr={setErr} />}
        {tab === 'ekspor' && <EksporRaporTab kelas={kelas} setKelas={setKelas} semester={semester} setSemester={setSemester} tahunAjaran={tahunAjaran} setTahunAjaran={setTahunAjaran} taOptions={taOptions} nilaiRapor={nilaiRapor} say={say} setErr={setErr} />}
        {tab === 'catatan' && <CatatanTab kelas={kelas} setKelas={setKelas} semester={semester} setSemester={setSemester} tahunAjaran={tahunAjaran} setTahunAjaran={setTahunAjaran} taOptions={taOptions} siswaList={siswaList} mapelList={mapelList} nilaiRapor={nilaiRapor} rataRapor={rataRapor} me={me} say={say} setErr={setErr} />}
        {tab === 'leger' && <>
        <Neo className="formCard">
          <div className="grid2">
            <label>Kelas<KelasSelect value={kelas} onChange={setKelas} /></label>
            <label>Semester<select value={semester} onChange={(e) => setSemester(e.target.value)}><option value="ganjil">Ganjil (Juli–Desember)</option><option value="genap">Genap (Januari–Juni)</option></select></label>
            <label style={{ gridColumn: '1 / -1' }}>Tahun Ajaran<select value={tahunAjaran} onChange={(e) => setTahunAjaran(e.target.value)}>{taOptions.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
          </div>
          <p className="grupLabel">Bobot nilai</p>
          <div className="pasangan">
            <label>Bobot Nilai Harian<input type="number" min={0} max={100} inputMode="numeric" value={bobotHarian} onChange={(e) => setBobotHarian(e.target.value)} /></label>
            <label>Bobot Nilai SAS<input type="number" min={0} max={100} inputMode="numeric" value={bobotSas} onChange={(e) => setBobotSas(e.target.value)} /></label>
          </div>
          <p className="grupLabel">Batas katrol</p>
          <div className="pasangan">
            <label>Nilai MIN<input type="number" min={0} max={100} inputMode="numeric" value={nilaiMin} onChange={(e) => setNilaiMin(e.target.value)} /></label>
            <label>Nilai MAX<input type="number" min={0} max={100} inputMode="numeric" value={nilaiMax} onChange={(e) => setNilaiMax(e.target.value)} /></label>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            <button className="primary compact" onClick={simpanPengaturan} disabled={busy}><Save size={17} /> Simpan Pengaturan</button>
            <button className="primary compact" onClick={salinLeger} disabled={!siswaList.length || !mapelList.length}><Copy size={17} /> {copied ? 'Tersalin!' : 'Salin Leger'}</button>
            <button className="primary compact" onClick={cetakLeger} disabled={!siswaList.length || !mapelList.length}><Printer size={17} /> Cetak Leger</button>
          </div>
          <p className="muted" style={{ marginTop: 10 }}>Bobot dan batas MIN/MAX <b>ditulis manual</b> — tabel langsung berubah saat angka diubah. <b>Nilai Harian</b> dari Harian, PR, Tugas, Projek, Portofolio, Sumatif; <b>Nilai SAS</b> dari STS dan SAS. Nilai akhir digabung sesuai bobot, lalu dikatrol: nilai terkecil di kelas menjadi MIN, terbesar menjadi MAX, yang lain sebanding di antaranya. Angka kecil di bawah nilai rapor adalah nilai akhir sebelum katrol. Nilai rapor di bawah KKM mapelnya berwarna merah.</p>
          {!pengaturanValid && <p className="muted" style={{ marginTop: 6, color: '#b02a35' }}>Pengaturan belum pas: bobot tidak boleh dua-duanya 0, dan Nilai MAX harus lebih besar dari Nilai MIN. Selama belum pas, tabel menampilkan nilai akhir apa adanya.</p>}
        </Neo>
        {!kelas && <Neo><p className="muted">Pilih kelas dulu, lalu leger nilai rapor akan muncul.</p></Neo>}
        {kelas && !siswaList.length && <Neo><p className="muted">Tidak ada siswa di kelas {kelas}. Tambahkan dulu di menu Data Siswa.</p></Neo>}
        {kelas && siswaList.length > 0 && !mapelList.length && <Neo><p className="muted">Belum ada nilai untuk kelas {kelas} semester ini. Isi dulu di menu Nilai.</p></Neo>}
        {siswaList.length > 0 && mapelList.length > 0 && <Neo>
          <div className="gridAbsenWrap">
            <table className="gridAbsen gridNilai">
              <thead><tr>
                <th className="noCol">No</th>
                <th className="namaCol">Nama Siswa</th>
                {mapelList.map((m) => <th key={m}><span className="kolJenis">{m}</span></th>)}
                <th><span className="kolJenis">Rata-rata</span></th>
              </tr></thead>
              <tbody>
                {siswaList.map((s, i) => (
                  <tr key={s.id}>
                    <td className="noCol">{i + 1}</td>
                    <td className="namaCol"><b>{s.nama}</b><small>NIS {s.nis}</small></td>
                    {mapelList.map((m) => {
                      const rapor = nilaiRapor(s.id, m);
                      const akhir = nilaiAkhir(dataMap[`${s.id}|${m}`]);
                      const kurang = rapor !== null && rapor < (kkmMap[m] ?? 75);
                      return (
                        <td key={m}>
                          {rapor === null ? <span className="liburMark">–</span> : <>
                            <span className={`raporVal${kurang ? ' kurang' : ''}`}>{rapor}</span>
                            {akhir !== null && <small className="raporAsli">asli {Math.round(akhir)}</small>}
                          </>}
                        </td>
                      );
                    })}
                    <td><span className="raporVal">{rataRapor(s.id) ?? '–'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Neo>}
        </>}
      </>}
    </AkademikShell>
  );
}

// Tab Input TP: daftar Tujuan Pembelajaran per mapel (format impor
// e-Rapor). Tambah manual atau impor Excel (Tingkat | Fase | Semester |
// Tujuan Pembelajaran maksimal 100 karakter). Kode TP otomatis:
// TP.{tingkat}{semester}{nomor}, misalnya TP.111.
function TpTab({ say, setErr }: { say: (m: string) => void; setErr: (m: string) => void }) {
  const [mapel, setMapel] = useState('Bahasa Indonesia');
  const [tingkat, setTingkat] = useState('1');
  const [fase, setFase] = useState('A');
  const [semesterTp, setSemesterTp] = useState('1');
  const [teks, setTeks] = useState('');
  const [list, setList] = useState<Any[]>([]);
  const [preview, setPreview] = useState<Any[]>([]);
  const [tpNotReady, setTpNotReady] = useState(false);
  const [busy, setBusy] = useState(false);
  async function load() {
    try {
      const j = await api(`/api/rapor/tp?mapel=${encodeURIComponent(mapel)}&tingkat=${tingkat}&semester=${semesterTp}`);
      setList(j.tp || []);
    } catch (e: any) { if (e.message === 'TP_BELUM_SIAP') setTpNotReady(true); else setErr(e.message); }
  }
  useEffect(() => { load(); }, [mapel, tingkat, semesterTp]);
  async function tambah(ev: any) {
    ev.preventDefault();
    if (!teks.trim()) return;
    if (teks.trim().length > 100) { setErr('Teks TP maksimal 100 karakter.'); return; }
    setBusy(true); setErr('');
    try {
      await api('/api/rapor/tp', { method: 'POST', body: JSON.stringify({ mapel, tingkat: Number(tingkat), fase, semester: Number(semesterTp), teks: teks.trim() }) });
      setTeks(''); say('TP ditambahkan.'); load();
    } catch (e: any) { if (e.message === 'TP_BELUM_SIAP') setTpNotReady(true); else setErr(e.message); }
    finally { setBusy(false); }
  }
  async function hapus(t: Any) {
    if (!confirm(`Hapus TP.${t.tingkat}${t.semester}${t.nomor}?\n\n${t.teks}\n\nKetercapaian siswa untuk TP ini ikut terhapus dan nomor TP sesudahnya bergeser.`)) return;
    try { await api(`/api/rapor/tp/${t.id}`, { method: 'DELETE' }); say('TP dihapus.'); load(); }
    catch (e: any) { setErr(e.message); }
  }
  async function pilihFile(ev: any) {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    setErr('');
    try {
      const XLSX = await loadXLSX();
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const aoa: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      const headIdx = aoa.findIndex((row) => row.some((c) => String(c).toUpperCase().includes('TUJUAN PEMBELAJARAN')));
      if (headIdx < 0) { setErr('Format tidak dikenali: kepala tabel "TUJUAN PEMBELAJARAN" tidak ditemukan.'); return; }
      const head = aoa[headIdx].map((c) => String(c).toUpperCase());
      const colTingkat = head.findIndex((h) => h.includes('TINGKAT'));
      const colFase = head.findIndex((h) => h.includes('FASE'));
      const colSemester = head.findIndex((h) => h.includes('SEMESTER'));
      const colTeks = head.findIndex((h) => h.includes('TUJUAN'));
      const items = aoa.slice(headIdx + 1)
        .map((row) => ({
          tingkat: Number(row[colTingkat]) || Number(tingkat),
          fase: String(row[colFase] || fase).trim().toUpperCase() || fase,
          semester: Number(row[colSemester]) || Number(semesterTp),
          teks: String(row[colTeks] || '').trim(),
        }))
        .filter((it) => it.teks);
      if (!items.length) { setErr('Tidak ada baris TP di file itu.'); return; }
      setPreview(items);
    } catch (e: any) { setErr('Gagal membaca file: ' + e.message); }
  }
  async function impor() {
    setBusy(true); setErr('');
    try {
      const j = await api('/api/rapor/tp/bulk', { method: 'POST', body: JSON.stringify({ mapel, items: preview }) });
      setPreview([]);
      say(`Impor selesai: ${j.masuk} TP masuk${j.gagal ? `, ${j.gagal} gagal (periksa teks maksimal 100 karakter)` : ''}.`);
      load();
    } catch (e: any) { if (e.message === 'TP_BELUM_SIAP') setTpNotReady(true); else setErr(e.message); }
    finally { setBusy(false); }
  }
  if (tpNotReady) return <Neo><p className="muted">Fitur TP butuh migrasi <b>0016</b>. Jalankan SQL migrasi 0016 di D1 Console dulu, lalu buka lagi tab ini.</p></Neo>;
  return <>
    <Neo className="formCard">
      <div className="grid2">
        <label>Mata Pelajaran<select value={mapel} onChange={(e) => setMapel(e.target.value)}>{MAPEL_LIST.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
        <label>Tingkat<select value={tingkat} onChange={(e) => setTingkat(e.target.value)}>{[1, 2, 3, 4, 5, 6].map((t) => <option key={t} value={t}>Kelas {t}</option>)}</select></label>
        <label>Fase<select value={fase} onChange={(e) => setFase(e.target.value)}><option value="A">A</option><option value="B">B</option><option value="C">C</option></select></label>
        <label>Semester<select value={semesterTp} onChange={(e) => setSemesterTp(e.target.value)}><option value="1">1 (Ganjil)</option><option value="2">2 (Genap)</option></select></label>
      </div>
      <form onSubmit={tambah}>
        <label>Tujuan Pembelajaran <span className="muted">({teks.trim().length}/100 karakter)</span>
          <input value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Contoh: Membaca dan menulis suku kata yang diawali dengan huruf 'k'." />
        </label>
        <button className="primary compact" disabled={busy || !teks.trim()}><PlusCircle size={17} /> Tambah TP</button>
      </form>
      <p className="muted" style={{ marginTop: 14 }}>Atau impor dari Excel dengan format <b>Tingkat | Fase | Semester | Tujuan Pembelajaran</b> — mapelnya mengikuti pilihan di atas.</p>
      <label className="primary compact" style={{ display: 'inline-flex', cursor: 'pointer', alignItems: 'center', gap: 7 }}>
        <FolderOpen size={17} /> Pilih File Excel TP
        <input type="file" accept=".xlsx,.xls,.csv" onChange={pilihFile} style={{ display: 'none' }} />
      </label>
      {preview.length > 0 && <>
        <p className="muted" style={{ marginTop: 12 }}><b>{preview.length} TP</b> siap diimpor ke {mapel}:</p>
        <div className="gridAbsenWrap" style={{ maxHeight: 260 }}>
          <table className="gridAbsen gridNilai">
            <thead><tr><th>Tingkat</th><th>Fase</th><th>Semester</th><th style={{ textAlign: 'left' }}>Tujuan Pembelajaran</th></tr></thead>
            <tbody>{preview.map((p, i) => <tr key={i}><td>{p.tingkat}</td><td>{p.fase}</td><td>{p.semester}</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>{p.teks}{p.teks.length > 100 && <span style={{ color: '#b02a35', fontWeight: 800 }}> ({p.teks.length} karakter, akan gagal)</span>}</td></tr>)}</tbody>
          </table>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
          <button className="primary compact" onClick={impor} disabled={busy}><Check size={17} /> Impor {preview.length} TP</button>
          <button className="primary compact" onClick={() => setPreview([])}>Batal</button>
        </div>
      </>}
    </Neo>
    <Neo>
      <h3 style={{ marginTop: 0 }}>TP {mapel} — Tingkat {tingkat}, Semester {semesterTp}</h3>
      {!list.length && <p className="muted">Belum ada TP untuk pilihan ini. Tambahkan manual atau impor dari Excel di atas.</p>}
      {list.map((t) => (
        <div key={t.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
          <span className="badgeTuntas">TP.{t.tingkat}{t.semester}{t.nomor}</span>
          <span style={{ flex: 1 }}>{t.teks}<small className="raporAsli">Fase {t.fase}</small></span>
          <button className="iconBtn" onClick={() => hapus(t)} title="Hapus TP"><Trash2 size={16} /></button>
        </div>
      ))}
    </Neo>
  </>;
}

// Tab Ekspor Nilai Rapor: nilai rapor hasil katrol + ketercapaian TP
// (T/R per siswa), diunduh sebagai Excel format impor e-Rapor.
function EksporRaporTab({ kelas, setKelas, semester, setSemester, tahunAjaran, setTahunAjaran, taOptions, nilaiRapor, say, setErr }: Any) {
  const [mapel, setMapel] = useState('Bahasa Indonesia');
  const [siswaList, setSiswaList] = useState<Any[]>([]);
  const [tpList, setTpList] = useState<Any[]>([]);
  const [ket, setKet] = useState<Record<string, string>>({});
  const [tpNotReady, setTpNotReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const semesterTp = semester === 'ganjil' ? 1 : 2;
  const tingkat = parseInt(kelas, 10) || 1;
  async function load() {
    if (!kelas) return;
    try {
      const j = await api(`/api/rapor/ketercapaian?kelas=${encodeURIComponent(kelas)}&mapel=${encodeURIComponent(mapel)}&tingkat=${tingkat}&semester=${semesterTp}&tahun_ajaran=${encodeURIComponent(tahunAjaran)}`);
      setSiswaList(j.siswa || []);
      setTpList(j.tp || []);
      const km: Record<string, string> = {};
      (j.ketercapaian || []).forEach((k: Any) => { km[`${k.siswa_id}|${k.tp_id}`] = k.nilai; });
      setKet(km);
    } catch (e: any) { if (e.message === 'TP_BELUM_SIAP') setTpNotReady(true); else setErr(e.message); }
  }
  useEffect(() => { load(); }, [kelas, mapel, semester, tahunAjaran]);
  function nilaiKet(sid: string, tpid: string) { return ket[`${sid}|${tpid}`] || 'T'; }
  // Salin untuk ditempel ke file Excel dari Dapodik: hanya kolom
  // Nilai Rapor dan ketercapaian TP (T/R) sesuai TP yang sudah diisi,
  // urutan baris siswa dan kolom TP sama seperti tabel di bawah.
  function salinUntukDapodik() {
    const text = siswaList
      .map((s) => [nilaiRapor(s.id, mapel) ?? '', ...tpList.map((t) => nilaiKet(s.id, t.id))].join('\t'))
      .join('\n');
    const done = () => say(`Tersalin: nilai rapor + ketercapaian ${tpList.length} TP untuk ${siswaList.length} siswa. Tempel di file Excel Dapodik mulai dari kolom Nilai Rapor baris siswa pertama.`);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackSalin(text, done));
    } else fallbackSalin(text, done);
  }
  function fallbackSalin(text: string, done: () => void) {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch { setErr('Gagal menyalin. Coba lagi.'); }
    document.body.removeChild(ta);
  }
  async function simpan() {
    setBusy(true); setErr('');
    try {
      const items = siswaList.flatMap((s) => tpList.map((t) => ({ siswa_id: s.id, tp_id: t.id, nilai: nilaiKet(s.id, t.id) })));
      await api('/api/rapor/ketercapaian', { method: 'POST', body: JSON.stringify({ kelas, tahun_ajaran: tahunAjaran, items }) });
      say('Ketercapaian TP tersimpan.');
    } catch (e: any) { if (e.message === 'TP_BELUM_SIAP') setTpNotReady(true); else setErr(e.message); }
    finally { setBusy(false); }
  }
  async function unduhExcel() {
    setErr('');
    try {
      const XLSX = await loadXLSX();
      const judul = `FORMAT IMPORT NILAI RAPOR ${mapel.toUpperCase()}, KELAS ${kelas.toUpperCase()}`;
      const aoa: any[][] = [
        [judul],
        [],
        ['NO', 'NISN', 'NAMA SISWA', 'NILAI RAPOR', 'TINGKAT KETERCAPAIAN TP', ...tpList.slice(1).map(() => ''), 'VALIDASI'],
        ['', '', '', '', ...tpList.map((t) => `TP.${t.tingkat}${t.semester}${t.nomor}`), 'NILAI'],
        ...siswaList.map((s, i) => {
          const rapor = nilaiRapor(s.id, mapel);
          return [i + 1, s.nisn || '', String(s.nama || '').toUpperCase(), rapor ?? '', ...tpList.map((t) => nilaiKet(s.id, t.id)), rapor === null ? '' : 'Valid'];
        }),
      ];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 5 + tpList.length } },
        { s: { r: 2, c: 4 }, e: { r: 2, c: 3 + tpList.length } },
      ];
      ws['!cols'] = [{ wch: 6 }, { wch: 16 }, { wch: 34 }, { wch: 13 }, ...tpList.map(() => ({ wch: 10 })), { wch: 12 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Nilai Rapor');
      const slug = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      XLSX.writeFile(wb, `format-import-nilai-rapor-${slug(mapel)}-${slug(kelas)}.xlsx`);
      say('File Excel nilai rapor diunduh.');
    } catch (e: any) { setErr('Gagal membuat file: ' + e.message); }
  }
  if (tpNotReady) return <Neo><p className="muted">Fitur TP butuh migrasi <b>0016</b>. Jalankan SQL migrasi 0016 di D1 Console dulu, lalu buka lagi tab ini.</p></Neo>;
  return <>
    <Neo className="formCard">
      <div className="grid2">
        <label>Kelas<KelasSelect value={kelas} onChange={setKelas} /></label>
        <label>Mata Pelajaran<select value={mapel} onChange={(e) => setMapel(e.target.value)}>{MAPEL_LIST.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
        <label>Semester<select value={semester} onChange={(e) => setSemester(e.target.value)}><option value="ganjil">Ganjil (Juli–Desember)</option><option value="genap">Genap (Januari–Juni)</option></select></label>
        <label>Tahun Ajaran<select value={tahunAjaran} onChange={(e) => setTahunAjaran(e.target.value)}>{taOptions.map((t: string) => <option key={t} value={t}>{t}</option>)}</select></label>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
        <button className="primary compact" onClick={simpan} disabled={busy || !siswaList.length || !tpList.length}><Save size={17} /> Simpan Ketercapaian</button>
        <button className="primary compact" onClick={salinUntukDapodik} disabled={!siswaList.length || !tpList.length}><Copy size={17} /> Salin untuk Excel Dapodik</button>
        <button className="primary compact" onClick={unduhExcel} disabled={!siswaList.length || !tpList.length}><FolderOpen size={17} /> Unduh Excel Format Impor</button>
      </div>
      <p className="muted" style={{ marginTop: 10 }}>Nilai rapor diambil dari hasil katrol di tab <b>Leger &amp; Katrol</b> dengan bobot dan batas yang sama. Ketercapaian tiap TP diisi <b>T</b> atau <b>R</b> per siswa, lalu klik Simpan. <b>Salin untuk Excel Dapodik</b> menyalin hanya kolom Nilai Rapor dan ketercapaian TP sesuai TP yang sudah diisi ({tpList.length} TP) — tempel di file Excel dari Dapodik mulai dari kolom Nilai Rapor baris siswa pertama. Kolom NISN pada file unduhan mengambil NIS dari Data Siswa — kalau masih kosong, bisa diisi menyusul di file Excel-nya.</p>
    </Neo>
    {!kelas && <Neo><p className="muted">Pilih kelas dulu.</p></Neo>}
    {kelas && !tpList.length && <Neo><p className="muted">Belum ada TP {mapel} tingkat {tingkat} semester {semesterTp}. Isi dulu di tab <b>Input TP</b>.</p></Neo>}
    {kelas && tpList.length > 0 && !siswaList.length && <Neo><p className="muted">Tidak ada siswa di kelas {kelas}.</p></Neo>}
    {siswaList.length > 0 && tpList.length > 0 && <Neo>
      <p className="grupLabel" style={{ marginTop: 0 }}>Daftar TP {mapel}</p>
      {tpList.map((t) => (
        <div key={t.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
          <span className="badgeTuntas">TP.{t.tingkat}{t.semester}{t.nomor}</span>
          <span style={{ flex: 1 }}>{t.teks}</span>
        </div>
      ))}
      <div className="gridAbsenWrap" style={{ marginTop: 14 }}>
        <table className="gridAbsen gridNilai">
          <thead><tr>
            <th className="noCol">No</th>
            <th className="namaCol">Nama Siswa</th>
            <th><span className="kolJenis">Nilai Rapor</span></th>
            {tpList.map((t) => <th key={t.id} title={t.teks}><span className="kolJenis">TP.{t.tingkat}{t.semester}{t.nomor}</span></th>)}
          </tr></thead>
          <tbody>
            {siswaList.map((s, i) => (
              <tr key={s.id}>
                <td className="noCol">{i + 1}</td>
                <td className="namaCol"><b>{s.nama}</b><small>{s.nisn ? `NISN ${s.nisn}` : `NIS ${s.nis} — NISN belum diisi`}</small></td>
                <td><span className="raporVal">{nilaiRapor(s.id, mapel) ?? '–'}</span></td>
                {tpList.map((t) => (
                  <td key={t.id}>
                    <select className={`ketSel ${nilaiKet(s.id, t.id)}`} value={nilaiKet(s.id, t.id)} onChange={(e) => setKet({ ...ket, [`${s.id}|${t.id}`]: e.target.value })}>
                      <option value="T">T</option>
                      <option value="R">R</option>
                    </select>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Neo>}
  </>;
}

// Tab Catatan Siswa: catatan rapor per anak, bisa dibuatkan AI
// (Groq) dari ringkasan nilai rapor hasil katrol + kehadiran semester
// ini. Catatannya singkat 2-3 kalimat. Hasil AI draf — guru
// mengubah dulu, lalu menyimpan.
function CatatanTab({ kelas, setKelas, semester, setSemester, tahunAjaran, setTahunAjaran, taOptions, siswaList, mapelList, nilaiRapor, rataRapor, me, say, setErr }: Any) {
  const [catatanMap, setCatatanMap] = useState<Record<string, string>>({});
  const [absenMap, setAbsenMap] = useState<Record<string, Any>>({});
  // Saklar sumber data: menyala = dari nilai rapor + kehadiran;
  // mati = tanpa data rapor, dari kata kunci sifat anak + kehadiran.
  const [pakaiRapor, setPakaiRapor] = useState(true);
  const [kataKunciMap, setKataKunciMap] = useState<Record<string, string>>({});
  const [catatanNotReady, setCatatanNotReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [busySatu, setBusySatu] = useState('');
  async function load() {
    if (!kelas) return;
    try {
      const j = await api(`/api/rapor/catatan?kelas=${encodeURIComponent(kelas)}&semester=${semester}&tahun_ajaran=${encodeURIComponent(tahunAjaran)}`);
      const cm: Record<string, string> = {};
      (j.catatan || []).forEach((x: Any) => { cm[x.siswa_id] = x.catatan; });
      setCatatanMap(cm);
    } catch (e: any) { if (e.message === 'CATATAN_BELUM_SIAP') setCatatanNotReady(true); else setErr(e.message); }
    try {
      const a = await api(`/api/absen/rekap?kelas=${encodeURIComponent(kelas)}&semester=${semester}&tahun_ajaran=${encodeURIComponent(tahunAjaran)}`);
      const am: Record<string, Any> = {};
      (a.data || []).forEach((x: Any) => { am[x.siswa_id] = x; });
      setAbsenMap(am);
    } catch { setAbsenMap({}); }
  }
  useEffect(() => { load(); }, [kelas, semester, tahunAjaran]);
  function ringkasan(s: Any) {
    const bagian = [`Nama: ${s.nama}`];
    if (pakaiRapor) {
      const nilai = mapelList
        .map((m: string) => ({ mapel: m, nilai: nilaiRapor(s.id, m) }))
        .filter((x: Any) => x.nilai !== null)
        .sort((a: Any, b: Any) => b.nilai - a.nilai);
      const rata = rataRapor(s.id);
      if (rata !== null) bagian.push(`rata-rata nilai rapor ${rata}`);
      if (nilai.length) {
        bagian.push(`terkuat: ${nilai.slice(0, 2).map((x: Any) => `${x.mapel} (${x.nilai})`).join(', ')}`);
        const terendah = nilai[nilai.length - 1];
        if (nilai.length > 2) bagian.push(`perlu ditingkatkan: ${terendah.mapel} (${terendah.nilai})`);
      }
    } else {
      const kk = (kataKunciMap[s.id] || '').trim();
      bagian.push(`sifat/catatan guru: ${kk || 'anak yang baik dan bersemangat belajar'}`);
    }
    const a = absenMap[s.id];
    if (a && a.total) bagian.push(`kehadiran: hadir ${a.persen}%, sakit ${a.S} hari, izin ${a.I} hari, alfa ${a.A} hari`);
    return bagian.join('; ');
  }
  async function generate(daftar: Any[]) {
    const items = daftar.map((s) => ({ siswa_id: s.id, nama: s.nama, ringkasan: ringkasan(s) }));
    const j = await api('/api/rapor/catatan/generate', { method: 'POST', body: JSON.stringify({ items, tanpa_rapor: !pakaiRapor }) });
    const cm = { ...catatanMap };
    (j.catatan || []).forEach((x: Any) => { cm[x.siswa_id] = x.catatan; });
    setCatatanMap(cm);
    return j;
  }
  async function buatkanSemua() {
    if (!siswaList.length) return;
    if (Object.values(catatanMap).some((t) => t.trim()) && !confirm('Catatan yang sudah ada akan diganti hasil AI yang baru. Lanjut?')) return;
    setBusy(true); setErr('');
    try {
      const j = await generate(siswaList);
      say(`Catatan dibuat untuk ${(j.catatan || []).length} siswa${j.gagal ? `, ${j.gagal} gagal — coba lagi` : ''}. Periksa dan ubah seperlunya, lalu klik Simpan Catatan.`);
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  }
  async function buatkanSatu(s: Any) {
    setBusySatu(s.id); setErr('');
    try { await generate([s]); say(`Catatan ${s.nama} dibuat ulang.`); }
    catch (e: any) { setErr(e.message); }
    finally { setBusySatu(''); }
  }
  async function simpan() {
    setBusy(true); setErr('');
    try {
      const items = siswaList.map((s: Any) => ({ siswa_id: s.id, catatan: catatanMap[s.id] || '' }));
      await api('/api/rapor/catatan', { method: 'POST', body: JSON.stringify({ kelas, semester, tahun_ajaran: tahunAjaran, items }) });
      say('Catatan rapor tersimpan.');
    } catch (e: any) { if (e.message === 'CATATAN_BELUM_SIAP') setCatatanNotReady(true); else setErr(e.message); }
    finally { setBusy(false); }
  }
  function salinSemua() {
    const text = siswaList.map((s: Any) => `${s.nama}\n${catatanMap[s.id] || ''}`).join('\n\n');
    const done = () => say('Semua catatan tersalin.');
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => setErr('Gagal menyalin. Coba lagi.'));
    else setErr('Gagal menyalin. Coba lagi.');
  }
  function cetak() {
    if (!siswaList.length) return;
    const thead = '<tr><th>No</th><th>Nama Siswa</th><th>Catatan Rapor</th></tr>';
    const tbody = siswaList.map((s: Any, i: number) => `<tr><td>${i + 1}</td><td>${escHtml(s.nama)}</td><td>${escHtml(catatanMap[s.id] || '–')}</td></tr>`).join('');
    cetakLaporanJendela('Catatan Rapor Siswa', `Kelas ${kelas} • Semester ${semester === 'ganjil' ? 'Ganjil (Jul–Des)' : 'Genap (Jan–Jun)'} ${tahunAjaran}`, thead, tbody, me);
  }
  if (catatanNotReady) return <Neo><p className="muted">Fitur catatan butuh migrasi <b>0017</b>. Jalankan SQL migrasi 0017 di D1 Console dulu, lalu buka lagi tab ini.</p></Neo>;
  return <>
    <Neo className="formCard">
      <div className="grid2">
        <label>Kelas<KelasSelect value={kelas} onChange={setKelas} /></label>
        <label>Semester<select value={semester} onChange={(e) => setSemester(e.target.value)}><option value="ganjil">Ganjil (Juli–Desember)</option><option value="genap">Genap (Januari–Juni)</option></select></label>
        <label style={{ gridColumn: '1 / -1' }}>Tahun Ajaran<select value={tahunAjaran} onChange={(e) => setTahunAjaran(e.target.value)}>{taOptions.map((t: string) => <option key={t} value={t}>{t}</option>)}</select></label>
      </div>
      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '6px 0 12px', cursor: 'pointer' }}>
        <input type="checkbox" checked={pakaiRapor} onChange={(e) => setPakaiRapor(e.target.checked)} style={{ width: 20, height: 20, flexShrink: 0, marginTop: 2 }} />
        <span><b>Gunakan data nilai rapor</b> — kalau dimatikan, catatan dibuat tanpa data rapor, dari kata kunci sifat anak dan kehadiran saja.</span>
      </label>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
        <button className="primary compact" onClick={buatkanSemua} disabled={busy || !siswaList.length}><Sparkles size={17} /> {busy ? 'AI sedang menulis…' : 'Buatkan dengan AI'}</button>
        <button className="primary compact" onClick={simpan} disabled={busy || !siswaList.length}><Save size={17} /> Simpan Catatan</button>
        <button className="primary compact" onClick={salinSemua} disabled={!siswaList.length}><Copy size={17} /> Salin Semua</button>
        <button className="primary compact" onClick={cetak} disabled={!siswaList.length}><Printer size={17} /> Cetak</button>
      </div>
      <p className="muted" style={{ marginTop: 10 }}>AI menulis catatan singkat 2–3 kalimat untuk tiap anak{pakaiRapor ? ', dari nilai rapor hasil katrol dan kehadiran semester ini' : ', dari kata kunci sifat anak dan kehadiran semester ini — tanpa data nilai rapor'}. Hasilnya draf — periksa dan ubah dulu, lalu klik <b>Simpan Catatan</b>. Nama anak dan ringkasannya dikirim ke Groq, sama seperti fitur Buat perangkat.</p>
    </Neo>
    {!kelas && <Neo><p className="muted">Pilih kelas dulu.</p></Neo>}
    {kelas && !siswaList.length && <Neo><p className="muted">Tidak ada siswa di kelas {kelas}. Tambahkan dulu di menu Data Siswa.</p></Neo>}
    {siswaList.map((s: Any, i: number) => (
      <Neo key={s.id}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <b style={{ flex: 1 }}>{i + 1}. {s.nama}</b>
          {pakaiRapor && rataRapor(s.id) !== null && <span className="badgeTuntas">Rata-rata {rataRapor(s.id)}</span>}
          <button className="iconBtn" onClick={() => buatkanSatu(s)} disabled={busySatu === s.id}><Sparkles size={15} /> {busySatu === s.id ? 'Menulis…' : 'Buat Ulang'}</button>
        </div>
        {!pakaiRapor && <input style={{ marginTop: 10 }} value={kataKunciMap[s.id] || ''} onChange={(e) => setKataKunciMap({ ...kataKunciMap, [s.id]: e.target.value })} placeholder="Sifat / catatan guru: rajin, suka menggambar, masih pemalu saat tampil…" />}
        <textarea rows={5} style={{ marginTop: 10 }} value={catatanMap[s.id] || ''} onChange={(e) => setCatatanMap({ ...catatanMap, [s.id]: e.target.value })} placeholder={`Catatan rapor untuk ${s.nama}…`} />
      </Neo>
    ))}
  </>;
}

function JurnalPage() {
  const [list, setList] = useState<Any[]>([]);
  const [kelas, setKelas] = useState('');
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [notReady, setNotReady] = useState(false);
  const [f, setF] = useState({ tanggal: new Date().toISOString().split('T')[0], kelas: '', materi: '', tujuan: '', kegiatan: '', catatan: '' });
  function load(k = kelas) {
    api('/api/jurnal' + (k ? `?kelas=${encodeURIComponent(k)}` : '')).then((j) => setList(j.data || [])).catch((e: any) => { if (e.message === 'AKADEMIK_BELUM_SIAP') setNotReady(true); else setErr(e.message); });
  }
  useEffect(() => {
    load('');
    try {
      const preset = JSON.parse(sessionStorage.getItem('pk1_preset_jurnal') || 'null');
      if (preset) {
        sessionStorage.removeItem('pk1_preset_jurnal');
        setF((prev) => ({ ...prev, kelas: preset.kelas || prev.kelas, materi: preset.materi || prev.materi }));
      }
    } catch { /* abaikan */ }
  }, []);
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }
  async function tambah(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { await api('/api/jurnal', { method: 'POST', body: JSON.stringify(f) }); setF({ ...f, materi: '', tujuan: '', kegiatan: '', catatan: '' }); load(); say('Jurnal tersimpan.'); }
    catch (e: any) { setErr(e.message); }
  }
  async function hapus(j: Any) {
    if (!confirm('Hapus jurnal ini?')) return;
    try { await api(`/api/jurnal/${j.id}`, { method: 'DELETE' }); load(); } catch (e: any) { setErr(e.message); }
  }
  return (
    <AkademikShell title="Jurnal Mengajar" sub="Catatan harian kegiatan belajar mengajar." err={err} toast={toast}>
      {notReady ? <AkademikNotReady /> : <>
        <Neo className="formCard">
          <h2>Tulis jurnal harian</h2>
          <form onSubmit={tambah}>
            <div className="grid2">
              <label>Kelas<KelasSelect required value={f.kelas} onChange={(v) => setF({ ...f, kelas: v })} /></label>
              <label>Tanggal<input required type="date" value={f.tanggal} onChange={(e) => setF({ ...f, tanggal: e.target.value })} /></label>
            </div>
            <label>Materi pembelajaran<input required value={f.materi} onChange={(e) => setF({ ...f, materi: e.target.value })} placeholder="Materi hari ini" /></label>
            <label>Tujuan pembelajaran<textarea className="form-input-premium" value={f.tujuan} onChange={(e) => setF({ ...f, tujuan: e.target.value })} /></label>
            <label>Kegiatan pembelajaran<textarea className="form-input-premium" value={f.kegiatan} onChange={(e) => setF({ ...f, kegiatan: e.target.value })} /></label>
            <label>Catatan / refleksi<textarea className="form-input-premium" value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} /></label>
            <button className="primary">Simpan Jurnal</button>
          </form>
        </Neo>
        <div className="searchBar"><Search size={18} /><KelasSelect semua value={kelas} onChange={(v) => { setKelas(v); load(v); }} className="form-input-premium" style={{ border: 'none', background: 'transparent' }} /></div>
        <div className="adminList">
          {list.map((j) => (
            <Neo key={j.id} className="adminRow">
              <div className="adminInfo"><b>{j.materi}</b><span>{j.tanggal} • Kelas {j.kelas}</span>{j.kegiatan && <small>{j.kegiatan}</small>}</div>
              <div className="adminActions"><button className="dangerBtn" onClick={() => hapus(j)}><Trash2 size={16} /> Hapus</button></div>
            </Neo>
          ))}
          {!list.length && <Neo><p className="muted">Belum ada jurnal.</p></Neo>}
        </div>
      </>}
    </AkademikShell>
  );
}


// ---------- Perpustakaan CP & TP ----------
// Rumah CP Fase A dan TP per mapel/semester. Dari TP, guru langsung
// membuat Modul Ajar atau LKPD lewat Generator (materi terisi dari TP).
function Perpustakaan({ go }: { go: (p: string) => void }) {
  const [tab, setTab] = useState<'cp' | 'tp'>('cp');
  const [mapelList, setMapelList] = useState<Any[]>([]);
  const [mapelId, setMapelId] = useState('');
  const [cps, setCps] = useState<Any[]>([]);
  const [q, setQ] = useState('');
  const [tpMapel, setTpMapel] = useState('Bahasa Indonesia');
  const [tpSemester, setTpSemester] = useState(1);
  const [tps, setTps] = useState<Any[]>([]);
  const [teksBaru, setTeksBaru] = useState('');
  const [cpPilih, setCpPilih] = useState('');
  const [cpsTp, setCpsTp] = useState<Any[]>([]);
  const [jumlahTp, setJumlahTp] = useState('6');
  const [drafTp, setDrafTp] = useState<Any[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }

  useEffect(() => {
    api('/api/mapel').then((j) => {
      setMapelList(j.data || []);
      if ((j.data || []).length) setMapelId(j.data[0].id);
    }).catch((e: any) => setErr(e.message));
  }, []);
  useEffect(() => {
    if (mapelId) api('/api/cp?mapel_id=' + encodeURIComponent(mapelId)).then((j) => setCps(j.data || [])).catch((e: any) => setErr(e.message));
  }, [mapelId]);
  function loadTp() {
    api(`/api/rapor/tp?mapel=${encodeURIComponent(tpMapel)}&tingkat=1&semester=${tpSemester}`)
      .then((j) => setTps(j.tp || j.data || []))
      .catch((e: any) => { if (e.message === 'TP_BELUM_SIAP') setErr('Tabel TP belum dibuat. Jalankan SQL migrasi 0016 di D1 Console dulu.'); else setErr(e.message); });
  }
  useEffect(loadTp, [tpMapel, tpSemester]);
  useEffect(() => {
    const m = mapelList.find((x) => String(x.nama || '').toLowerCase() === tpMapel.toLowerCase());
    if (m) api('/api/cp?mapel_id=' + encodeURIComponent(m.id)).then((j) => { setCpsTp(j.data || []); setCpPilih((j.data || [])[0]?.id || ''); }).catch(() => {});
    else { setCpsTp([]); setCpPilih(''); }
  }, [tpMapel, mapelList]);

  async function tambahTp(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    const teks = teksBaru.trim();
    if (!teks) return;
    if (teks.length > 100) { setErr('TP maksimal 100 karakter (format impor e-Rapor).'); return; }
    try {
      await api('/api/rapor/tp', { method: 'POST', body: JSON.stringify({ mapel: tpMapel, tingkat: 1, fase: 'A', semester: tpSemester, teks }) });
      setTeksBaru(''); loadTp(); say('TP ditambahkan.');
    } catch (e: any) { setErr(e.message); }
  }
  async function hapusTp(t: Any) {
    if (!confirm(`Hapus TP ini? Ketercapaian siswa untuk TP ini ikut terhapus dan nomor TP bergeser.`)) return;
    try { await api(`/api/rapor/tp/${t.id}`, { method: 'DELETE' }); loadTp(); say('TP dihapus.'); } catch (e: any) { setErr(e.message); }
  }
  function buatDariTp(t: Any, jenis: string) {
    sessionStorage.setItem('pk1_preset', JSON.stringify({ jenis, materi: t.teks, semester: tpSemester, mapel: tpMapel }));
    go('generator');
  }
  async function buatTpAi(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    const cp = cpsTp.find((x) => x.id === cpPilih);
    if (!cp) { setErr('Pilih elemen CP dulu. Untuk mapel ini CP-nya belum tersedia di perpustakaan.'); return; }
    setAiBusy(true);
    try {
      const j = await api('/api/rapor/tp/generate', { method: 'POST', body: JSON.stringify({ mapel: tpMapel, semester: tpSemester, elemen: cp.elemen, cp_teks: cp.cp, jumlah: Number(jumlahTp) }) });
      setDrafTp((j.tp || []).map((t: string) => ({ teks: t, pilih: true })));
      say('Draf TP selesai. Periksa, ubah bila perlu, lalu simpan yang dipilih.');
    } catch (e: any) {
      setErr(['USER_DAILY_LIMIT', 'USER_MINUTE_LIMIT', 'FREE_QUOTA_EXHAUSTED'].includes(e.message) ? 'Kuota AI gratis sudah habis. Coba lagi besok, atau beberapa menit lagi.' : e.message);
    } finally { setAiBusy(false); }
  }
  async function simpanDrafTp() {
    const items = drafTp.filter((d) => d.pilih && d.teks.trim()).map((d) => ({ tingkat: 1, fase: 'A', semester: tpSemester, teks: d.teks.trim().slice(0, 100) }));
    if (!items.length) { setErr('Tidak ada TP yang dipilih.'); return; }
    setErr('');
    try {
      const j = await api('/api/rapor/tp/bulk', { method: 'POST', body: JSON.stringify({ mapel: tpMapel, items }) });
      setDrafTp([]); loadTp(); say(`${j.masuk} TP tersimpan${j.gagal ? `, ${j.gagal} gagal` : ''}.`);
    } catch (e: any) { setErr(e.message === 'TP_BELUM_SIAP' ? 'Tabel TP belum dibuat. Jalankan SQL migrasi 0016 di D1 Console dulu.' : e.message); }
  }
  function cetakTp() {
    const tbody = tps.map((t: Any, i: number) => `<tr><td>${i + 1}</td><td>TP.1${tpSemester}${t.nomor}</td><td>${escHtml(t.teks)}</td></tr>`).join('');
    cetakLaporanJendela(`Tujuan Pembelajaran ${tpMapel}`, `Kelas 1 Fase A • Semester ${tpSemester === 1 ? '1 (Ganjil)' : '2 (Genap)'}`, '<tr><th>No</th><th>Kode</th><th>Tujuan Pembelajaran</th></tr>', tbody || '<tr><td colspan="3">Belum ada TP.</td></tr>', {});
  }

  const cpTampil = cps.filter((x) => !q || (String(x.elemen || '') + ' ' + String(x.cp || '')).toLowerCase().includes(q.toLowerCase()));
  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">PERPUSTAKAAN</span><h1>CP &amp; TP</h1><p className="muted">Capaian Pembelajaran Fase A dan Tujuan Pembelajaran per mapel, semester ganjil dan genap. Dari TP, langsung buat Modul Ajar atau LKPD.</p></div></header>
      {err && <div className="error">{err}</div>}
      <div className="waliTabs">
        <button className={tab === 'cp' ? 'active' : ''} onClick={() => setTab('cp')}>Capaian Pembelajaran</button>
        <button className={tab === 'tp' ? 'active' : ''} onClick={() => setTab('tp')}>Tujuan Pembelajaran</button>
      </div>

      {tab === 'cp' && <>
        <Neo className="formCard">
          <div className="pasangan">
            <label>Mata pelajaran<select value={mapelId} onChange={(e) => setMapelId(e.target.value)}>{mapelList.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</select></label>
            <label>Cari kata<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Contoh: bilangan, membaca…" /></label>
          </div>
          <p className="muted" style={{ marginTop: 8 }}>{cpTampil.length} elemen CP Fase A. CP berlaku untuk kelas 1–2; pembagian ganjil/genapnya ada di TP.</p>
        </Neo>
        <div className="adminList">
          {cpTampil.map((x) => (
            <Neo key={x.id} className="adminRow">
              <div className="adminInfo"><b>{x.elemen}</b><small style={{ whiteSpace: 'normal' }}>{x.cp}</small>{x.sumber && <small>Sumber: {x.sumber}</small>}</div>
            </Neo>
          ))}
          {!cpTampil.length && <Neo><p className="muted">Tidak ada CP yang cocok.</p></Neo>}
        </div>
      </>}

      {tab === 'tp' && <>
        <Neo className="formCard">
          <div className="pasangan">
            <label>Mata pelajaran<select value={tpMapel} onChange={(e) => setTpMapel(e.target.value)}>{MAPEL_LIST.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
            <label>Semester<select value={tpSemester} onChange={(e) => setTpSemester(+e.target.value)}><option value={1}>1 (Ganjil, Jul–Des)</option><option value={2}>2 (Genap, Jan–Jun)</option></select></label>
          </div>
          <form onSubmit={tambahTp} style={{ marginTop: 12 }}>
            <label>Tambah TP baru ({teksBaru.length}/100)<input value={teksBaru} onChange={(e) => setTeksBaru(e.target.value)} placeholder="Tujuan pembelajaran, maksimal 100 karakter" /></label>
            <button className="primary compact" style={{ marginTop: 10 }}><PlusCircle size={17} /> Tambah TP</button>
          </form>
          <p className="muted" style={{ marginTop: 10 }}>TP yang sama dipakai untuk ketercapaian di menu Rapor → Ekspor Nilai Rapor. Impor TP dari Excel ada di Rapor → Input TP.</p>
        </Neo>
        <Neo className="formCard">
          <h2>Buatkan TP dengan AI dari CP</h2>
          <form onSubmit={buatTpAi}>
            <label>Elemen CP<select value={cpPilih} onChange={(e) => setCpPilih(e.target.value)}>
              <option value="">— Pilih elemen CP —</option>
              {cpsTp.map((x) => <option key={x.id} value={x.id}>{x.elemen}</option>)}
            </select></label>
            {!cpsTp.length && <p className="muted">CP untuk {tpMapel} belum ada di perpustakaan, jadi TP mapel ini masih ditulis manual atau impor Excel.</p>}
            <label>Jumlah TP<input type="number" min={1} max={12} value={jumlahTp} onChange={(e) => setJumlahTp(e.target.value)} /></label>
            <button className="primary" disabled={aiBusy || !cpsTp.length}><Sparkles size={17} /> {aiBusy ? 'Sedang menyusun TP…' : 'Buatkan TP'}</button>
          </form>
          {drafTp.length > 0 && <div style={{ marginTop: 14 }}>
            <p className="grupLabel">Draf TP — periksa dan pilih</p>
            {drafTp.map((d, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                <input type="checkbox" checked={d.pilih} onChange={(e) => setDrafTp(drafTp.map((x, j) => j === i ? { ...x, pilih: e.target.checked } : x))} style={{ width: 20, height: 20, marginTop: 10 }} />
                <label style={{ flex: 1, margin: 0 }}>TP {i + 1} ({d.teks.length}/100)<input value={d.teks} onChange={(e) => setDrafTp(drafTp.map((x, j) => j === i ? { ...x, teks: e.target.value } : x))} /></label>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="primary compact" onClick={simpanDrafTp}><Save size={16} /> Simpan TP Terpilih</button>
              <button className="iconBtn" onClick={() => setDrafTp([])}>Buang Draf</button>
            </div>
          </div>}
        </Neo>
        <div className="adminList">
          {tps.map((t) => (
            <Neo key={t.id} className="adminRow">
              <div className="adminInfo"><b><span className="pill">TP.1{tpSemester}{t.nomor}</span></b><small style={{ whiteSpace: 'normal' }}>{t.teks}</small></div>
              <div className="adminActions">
                <button className="iconBtn" onClick={() => buatDariTp(t, 'modul_ajar')}>Modul Ajar</button>
                <button className="iconBtn" onClick={() => buatDariTp(t, 'lkpd')}>LKPD</button>
                <button className="dangerBtn" onClick={() => hapusTp(t)}><Trash2 size={16} /> Hapus</button>
              </div>
            </Neo>
          ))}
          {!tps.length && <Neo><p className="muted">Belum ada TP {tpMapel} semester {tpSemester}. Tambahkan di atas, atau impor dari Excel di Rapor → Input TP.</p></Neo>}
        </div>
        {tps.length > 0 && <button className="primary compact" style={{ marginTop: 14 }} onClick={cetakTp}><Printer size={17} /> Cetak Daftar TP</button>}
      </>}
    </section>
  );
}


// ---------- Program: ATP, Promes, Prota ----------
// Satu daftar rencana per mapel/semester. ATP menampilkan urutannya,
// Promes mengelompokkan per bulan, Prota merangkum ganjil + genap.
function ProgramPage() {
  const tahunIni = (() => { const d = new Date(); const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return `${y}/${y + 1}`; })();
  const [tab, setTab] = useState<'atp' | 'promes' | 'prota'>('atp');
  const [mapel, setMapel] = useState('Bahasa Indonesia');
  const [semester, setSemester] = useState(1);
  const [tahun, setTahun] = useState(tahunIni);
  const [rows, setRows] = useState<Any[]>([]);
  const [tps, setTps] = useState<Any[]>([]);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [ready, setReady] = useState(true);
  const [f, setF] = useState({ tp_teks: '', materi: '', alokasi_jp: '2', bulan: 'Juli', pertemuan: '', keterangan: '' });
  const BULAN_GANJIL = ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const BULAN_GENAP = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'];
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }

  function load() {
    api(`/api/program?mapel=${encodeURIComponent(mapel)}&tahun_ajaran=${encodeURIComponent(tahun)}`)
      .then((j) => { setRows(j.data || []); setReady(true); })
      .catch((e: any) => { if (e.message === 'PROGRAM_BELUM_SIAP') setReady(false); else setErr(e.message); });
    api(`/api/rapor/tp?mapel=${encodeURIComponent(mapel)}&tingkat=1&semester=${semester}`)
      .then((j) => setTps(j.tp || j.data || [])).catch(() => setTps([]));
  }
  useEffect(load, [mapel, tahun, semester]);

  const semRows = rows.filter((r) => r.semester === semester);
  const totalJp = (list: Any[]) => list.reduce((a, r) => a + Number(r.alokasi_jp || 0), 0);

  async function tambah(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try {
      await api('/api/program', { method: 'POST', body: JSON.stringify({ mapel, semester, tahun_ajaran: tahun, ...f, alokasi_jp: Number(f.alokasi_jp), pertemuan: f.pertemuan ? Number(f.pertemuan) : null }) });
      setF({ ...f, materi: '', keterangan: '' }); load(); say('Baris program ditambahkan.');
    } catch (e: any) { setErr(e.message === 'PROGRAM_BELUM_SIAP' ? 'Tabel program belum dibuat. Jalankan SQL migrasi 0021 di D1 Console dulu.' : e.message); }
  }
  async function hapus(r: Any) {
    if (!confirm(`Hapus baris "${r.materi}"?`)) return;
    try { await api(`/api/program/${r.id}`, { method: 'DELETE' }); load(); } catch (e: any) { setErr(e.message); }
  }
  async function geser(r: Any, arah: string) {
    try { await api(`/api/program/${r.id}/geser`, { method: 'POST', body: JSON.stringify({ arah }) }); load(); } catch (e: any) { setErr(e.message); }
  }
  function cetak() {
    const judul = tab === 'atp' ? `Alur Tujuan Pembelajaran (ATP) ${mapel}` : tab === 'promes' ? `Program Semester (Promes) ${mapel}` : `Program Tahunan (Prota) ${mapel}`;
    const sub = tab === 'prota' ? `Kelas 1 Fase A • Tahun Ajaran ${tahun}` : `Kelas 1 Fase A • Semester ${semester === 1 ? '1 (Ganjil)' : '2 (Genap)'} • Tahun Ajaran ${tahun}`;
    let thead = '<tr><th>No</th><th>Tujuan Pembelajaran</th><th>Materi</th><th>Alokasi</th><th>Bulan</th><th>Pert.</th></tr>';
    let list = semRows;
    if (tab === 'prota') { thead = '<tr><th>No</th><th>Sem.</th><th>Tujuan Pembelajaran</th><th>Materi</th><th>Alokasi</th><th>Bulan</th></tr>'; list = rows; }
    const tbody = list.map((r: Any, i: number) => tab === 'prota'
      ? `<tr><td>${i + 1}</td><td>${r.semester}</td><td>${escHtml(r.tp_teks || '-')}</td><td>${escHtml(r.materi)}</td><td style="text-align:center">${r.alokasi_jp} JP</td><td>${escHtml(r.bulan || '-')}</td></tr>`
      : `<tr><td>${i + 1}</td><td>${escHtml(r.tp_teks || '-')}</td><td>${escHtml(r.materi)}</td><td style="text-align:center">${r.alokasi_jp} JP</td><td>${escHtml(r.bulan || '-')}</td><td style="text-align:center">${r.pertemuan || '-'}</td></tr>`).join('');
    cetakLaporanJendela(judul, sub + ` • Total ${totalJp(list)} JP`, thead, tbody || '<tr><td colspan="6">Belum ada baris program.</td></tr>', {});
  }

  const bulanList = semester === 1 ? BULAN_GANJIL : BULAN_GENAP;
  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">PROGRAM PEMBELAJARAN</span><h1>ATP, Promes &amp; Prota</h1><p className="muted">Satu daftar rencana per mapel menghubungkan TP ke materi, alokasi JP, bulan, dan pertemuan — tampil sebagai ATP, Promes, dan Prota.</p></div>
        <button className="primary compact" onClick={cetak}><Printer size={17} /> Cetak {tab.toUpperCase()}</button>
      </header>
      {err && <div className="error">{err}</div>}
      {!ready && <Neo><p className="muted">Fitur program belum siap: jalankan SQL migrasi <b>0021_program.sql</b> sekali di D1 Console, lalu buka lagi halaman ini.</p></Neo>}
      <Neo className="formCard">
        <div className="pasangan">
          <label>Mata pelajaran<select value={mapel} onChange={(e) => setMapel(e.target.value)}>{MAPEL_LIST.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
          <label>Tahun ajaran<input value={tahun} onChange={(e) => setTahun(e.target.value)} placeholder="2026/2027" /></label>
        </div>
        <div className="pasangan">
          <label>Semester<select value={semester} onChange={(e) => { const v = +e.target.value; setSemester(v); setF({ ...f, bulan: v === 1 ? 'Juli' : 'Januari' }); }}><option value={1}>1 (Ganjil)</option><option value={2}>2 (Genap)</option></select></label>
          <label>Total alokasi semester ini<input value={`${totalJp(semRows)} JP dari ${semRows.length} baris`} readOnly /></label>
        </div>
      </Neo>
      <div className="waliTabs">
        <button className={tab === 'atp' ? 'active' : ''} onClick={() => setTab('atp')}>ATP</button>
        <button className={tab === 'promes' ? 'active' : ''} onClick={() => setTab('promes')}>Promes</button>
        <button className={tab === 'prota' ? 'active' : ''} onClick={() => setTab('prota')}>Prota</button>
      </div>

      {tab !== 'prota' && <Neo className="formCard">
        <h2>Tambah baris program</h2>
        <form onSubmit={tambah}>
          <label>Tujuan Pembelajaran<select value={f.tp_teks} onChange={(e) => setF({ ...f, tp_teks: e.target.value })}>
            <option value="">— Tanpa TP / ketik materi saja —</option>
            {tps.map((t) => <option key={t.id} value={t.teks}>TP.1{semester}{t.nomor} — {t.teks}</option>)}
          </select></label>
          {!tps.length && <p className="muted">Belum ada TP {mapel} semester {semester}. Isi dulu di menu CP &amp; TP.</p>}
          <label>Materi<input required value={f.materi} onChange={(e) => setF({ ...f, materi: e.target.value })} placeholder="Contoh: Huruf b dan suku kata ba, bi, bu" /></label>
          <div className="pasangan">
            <label>Alokasi (JP)<input required type="number" min={1} max={40} value={f.alokasi_jp} onChange={(e) => setF({ ...f, alokasi_jp: e.target.value })} /></label>
            <label>Pertemuan ke-<input type="number" min={1} max={60} value={f.pertemuan} onChange={(e) => setF({ ...f, pertemuan: e.target.value })} /></label>
          </div>
          <div className="pasangan">
            <label>Bulan<select value={f.bulan} onChange={(e) => setF({ ...f, bulan: e.target.value })}>{bulanList.map((b) => <option key={b} value={b}>{b}</option>)}</select></label>
            <label>Keterangan<input value={f.keterangan} onChange={(e) => setF({ ...f, keterangan: e.target.value })} placeholder="Opsional" /></label>
          </div>
          <button className="primary">Tambah ke Program</button>
        </form>
      </Neo>}

      {tab === 'atp' && <div className="adminList">
        {semRows.map((r, i) => (
          <Neo key={r.id} className="adminRow">
            <div className="adminInfo"><b>{i + 1}. {r.materi}</b><span>{r.alokasi_jp} JP • {r.bulan || '-'}{r.pertemuan ? ` • Pertemuan ${r.pertemuan}` : ''}</span>{r.tp_teks && <small style={{ whiteSpace: 'normal' }}>TP: {r.tp_teks}</small>}{r.keterangan && <small>{r.keterangan}</small>}</div>
            <div className="adminActions">
              <button className="iconBtn" onClick={() => geser(r, 'naik')} disabled={i === 0}>↑</button>
              <button className="iconBtn" onClick={() => geser(r, 'turun')} disabled={i === semRows.length - 1}>↓</button>
              <button className="dangerBtn" onClick={() => hapus(r)}><Trash2 size={16} /> Hapus</button>
            </div>
          </Neo>
        ))}
        {!semRows.length && ready && <Neo><p className="muted">Belum ada baris program {mapel} semester {semester}. Tambahkan di atas mulai dari TP pertama.</p></Neo>}
      </div>}

      {tab === 'promes' && <div className="adminList">
        {bulanList.map((b) => {
          const list = semRows.filter((r) => r.bulan === b);
          return <Neo key={b} className="adminRow">
            <div className="adminInfo"><b>{b}</b><span>{list.length} materi • {totalJp(list)} JP</span>
              {list.map((r) => <small key={r.id} style={{ whiteSpace: 'normal' }}>• {r.materi} ({r.alokasi_jp} JP{r.pertemuan ? `, pert. ${r.pertemuan}` : ''})</small>)}
              {!list.length && <small>Belum ada materi bulan ini.</small>}
            </div>
          </Neo>;
        })}
      </div>}

      {tab === 'prota' && <div className="adminList">
        {[1, 2].map((sem) => {
          const list = rows.filter((r) => r.semester === sem);
          return <Neo key={sem} className="adminRow">
            <div className="adminInfo"><b>Semester {sem} ({sem === 1 ? 'Ganjil' : 'Genap'})</b><span>{list.length} materi • Total {totalJp(list)} JP</span>
              {list.map((r, i) => <small key={r.id} style={{ whiteSpace: 'normal' }}>{i + 1}. {r.materi} — {r.alokasi_jp} JP • {r.bulan || '-'}</small>)}
              {!list.length && <small>Belum ada baris program semester ini.</small>}
            </div>
          </Neo>;
        })}
        <Neo><p className="muted">Total satu tahun ajaran {tahun}: <b>{totalJp(rows)} JP</b> dari {rows.length} materi {mapel}.</p></Neo>
      </div>}
    </section>
  );
}


// ---------- Jadwal Mengajar ----------
function JadwalPage({ go }: { go: (p: string) => void }) {
  const HARI_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const hariIni = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][new Date().getDay()];
  const [rows, setRows] = useState<Any[]>([]);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [ready, setReady] = useState(true);
  const [f, setF] = useState({ hari: 'Senin', jam_mulai: '07:00', jam_selesai: '07:35', mapel: 'Bahasa Indonesia', kelas: '', keterangan: '' });
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }
  function load() {
    api('/api/jadwal').then((j) => { setRows(j.data || []); setReady(true); })
      .catch((e: any) => { if (e.message === 'JADWAL_BELUM_SIAP') setReady(false); else setErr(e.message); });
  }
  useEffect(load, []);
  async function tambah(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    if (f.jam_selesai <= f.jam_mulai) { setErr('Jam selesai harus setelah jam mulai.'); return; }
    try { await api('/api/jadwal', { method: 'POST', body: JSON.stringify(f) }); load(); say('Jadwal ditambahkan.'); }
    catch (e: any) { setErr(e.message === 'JADWAL_BELUM_SIAP' ? 'Tabel jadwal belum dibuat. Jalankan SQL migrasi 0022 di D1 Console dulu.' : e.message); }
  }
  async function hapus(r: Any) {
    if (!confirm(`Hapus jadwal ${r.hari} ${r.jam_mulai} ${r.mapel}?`)) return;
    try { await api(`/api/jadwal/${r.id}`, { method: 'DELETE' }); load(); } catch (e: any) { setErr(e.message); }
  }
  function isiJurnal(r: Any) {
    sessionStorage.setItem('pk1_preset_jurnal', JSON.stringify({ kelas: r.kelas, materi: r.mapel }));
    go('jurnal');
  }
  function cetak() {
    const tbody = rows.map((r: Any, i: number) => `<tr><td>${i + 1}</td><td>${escHtml(r.hari)}</td><td style="text-align:center">${escHtml(r.jam_mulai)}–${escHtml(r.jam_selesai)}</td><td>${escHtml(r.mapel)}</td><td>${escHtml(r.kelas)}</td><td>${escHtml(r.keterangan || '-')}</td></tr>`).join('');
    cetakLaporanJendela('Jadwal Mengajar', 'Kelas 1 Fase A', '<tr><th>No</th><th>Hari</th><th>Jam</th><th>Mata Pelajaran</th><th>Kelas</th><th>Keterangan</th></tr>', tbody || '<tr><td colspan="6">Belum ada jadwal.</td></tr>', {});
  }
  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">JADWAL</span><h1>Jadwal Mengajar</h1><p className="muted">Jadwal pelajaran mingguan. Hari ini <b>{hariIni}</b>{rows.some((r) => r.hari === hariIni) ? ` — ${rows.filter((r) => r.hari === hariIni).length} jam pelajaran.` : '.'} Dari tiap baris bisa langsung isi Jurnal.</p></div>
        <button className="primary compact" onClick={cetak}><Printer size={17} /> Cetak Jadwal</button>
      </header>
      {err && <div className="error">{err}</div>}
      {!ready && <Neo><p className="muted">Fitur jadwal belum siap: jalankan SQL migrasi <b>0022_jadwal_mengajar.sql</b> sekali di D1 Console, lalu buka lagi halaman ini.</p></Neo>}
      <Neo className="formCard">
        <h2>Tambah jadwal</h2>
        <form onSubmit={tambah}>
          <div className="pasangan">
            <label>Hari<select value={f.hari} onChange={(e) => setF({ ...f, hari: e.target.value })}>{HARI_LIST.map((h) => <option key={h} value={h}>{h}</option>)}</select></label>
            <label>Kelas<KelasSelect required value={f.kelas} onChange={(v) => setF({ ...f, kelas: v })} /></label>
          </div>
          <div className="pasangan">
            <label>Jam mulai<input required type="time" value={f.jam_mulai} onChange={(e) => setF({ ...f, jam_mulai: e.target.value })} /></label>
            <label>Jam selesai<input required type="time" value={f.jam_selesai} onChange={(e) => setF({ ...f, jam_selesai: e.target.value })} /></label>
          </div>
          <div className="pasangan">
            <label>Mata pelajaran<select value={f.mapel} onChange={(e) => setF({ ...f, mapel: e.target.value })}>{MAPEL_LIST.map((m) => <option key={m} value={m}>{m}</option>)}<option value="Istirahat">Istirahat</option><option value="Upacara">Upacara</option><option value="Pembiasaan">Pembiasaan</option></select></label>
            <label>Keterangan<input value={f.keterangan} onChange={(e) => setF({ ...f, keterangan: e.target.value })} placeholder="Opsional" /></label>
          </div>
          <button className="primary">Tambah Jadwal</button>
        </form>
      </Neo>
      <div className="adminList">
        {HARI_LIST.map((h) => {
          const list = rows.filter((r) => r.hari === h);
          return <Neo key={h} className="adminRow" style={h === hariIni ? { outline: '2px solid var(--teal)' } : undefined}>
            <div className="adminInfo"><b>{h}{h === hariIni ? ' — hari ini' : ''}</b>
              {!list.length && <small>Belum ada jadwal.</small>}
              {list.map((r) => <small key={r.id} style={{ whiteSpace: 'normal' }}>{r.jam_mulai}–{r.jam_selesai} • {r.mapel} • Kelas {r.kelas}{r.keterangan ? ` • ${r.keterangan}` : ''}</small>)}
            </div>
            <div className="adminActions">
              {list.map((r) => <span key={r.id} style={{ display: 'inline-flex', gap: 6 }}>
                <button className="iconBtn" onClick={() => isiJurnal(r)}>Jurnal {r.jam_mulai}</button>
                <button className="dangerBtn" onClick={() => hapus(r)} aria-label={`Hapus ${r.mapel} ${r.jam_mulai}`}><Trash2 size={15} /></button>
              </span>)}
            </div>
          </Neo>;
        })}
      </div>
    </section>
  );
}


// ---------- Bank Soal ----------
function BankSoalPage() {
  const [mapel, setMapel] = useState('Bahasa Indonesia');
  const [semester, setSemester] = useState(1);
  const [rows, setRows] = useState<Any[]>([]);
  const [tps, setTps] = useState<Any[]>([]);
  const [pilih, setPilih] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [ready, setReady] = useState(true);
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState({ tp_teks: '', materi: '', jumlah: '5', jenis_soal: 'pilihan_ganda' });
  const [f, setF] = useState({ jenis_soal: 'pilihan_ganda', pertanyaan: '', pilihan_a: '', pilihan_b: '', pilihan_c: '', kunci: 'a', pembahasan: '' });
  const LABEL_SOAL: Any = { pilihan_ganda: 'Pilihan Ganda', isian: 'Isian', uraian: 'Uraian' };
  function say(m: string) { setToast(m); setTimeout(() => setToast(''), 3000); }
  function load() {
    api(`/api/soal?mapel=${encodeURIComponent(mapel)}&semester=${semester}`)
      .then((j) => { setRows(j.data || []); setReady(true); })
      .catch((e: any) => { if (e.message === 'SOAL_BELUM_SIAP') setReady(false); else setErr(e.message); });
    api(`/api/rapor/tp?mapel=${encodeURIComponent(mapel)}&tingkat=1&semester=${semester}`)
      .then((j) => setTps(j.tp || j.data || [])).catch(() => setTps([]));
  }
  useEffect(load, [mapel, semester]);

  async function buatAi(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const j = await api('/api/soal/generate', { method: 'POST', body: JSON.stringify({ mapel, semester, ...ai, jumlah: Number(ai.jumlah) }) });
      load(); say(`${j.tersimpan} soal dibuatkan AI dan masuk bank soal. Periksa kunci jawabannya ya.`);
    } catch (e: any) {
      setErr(e.message === 'SOAL_BELUM_SIAP' ? 'Tabel bank soal belum dibuat. Jalankan SQL migrasi 0023 di D1 Console dulu.'
        : ['USER_DAILY_LIMIT', 'USER_MINUTE_LIMIT', 'FREE_QUOTA_EXHAUSTED'].includes(e.message) ? 'Kuota AI gratis sudah habis. Coba lagi besok, atau beberapa menit lagi.' : e.message);
    } finally { setBusy(false); }
  }
  async function tambahManual(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try {
      await api('/api/soal', { method: 'POST', body: JSON.stringify({ mapel, semester, tp_teks: ai.tp_teks, ...f }) });
      setF({ ...f, pertanyaan: '', pilihan_a: '', pilihan_b: '', pilihan_c: '', pembahasan: '' }); load(); say('Soal ditambahkan.');
    } catch (e: any) { setErr(e.message === 'SOAL_BELUM_SIAP' ? 'Tabel bank soal belum dibuat. Jalankan SQL migrasi 0023 di D1 Console dulu.' : e.message); }
  }
  async function hapus(r: Any) {
    if (!confirm('Hapus soal ini?')) return;
    try { await api(`/api/soal/${r.id}`, { method: 'DELETE' }); load(); } catch (e: any) { setErr(e.message); }
  }
  const terpilih = rows.filter((r) => pilih[r.id]);
  function cetakLembar(denganKunci: boolean) {
    const list = terpilih.length ? terpilih : rows;
    const win = window.open('', '_blank');
    if (!win) return;
    const isi = list.map((r: Any, i: number) => {
      const pilihan = r.jenis_soal === 'pilihan_ganda'
        ? `<div style="margin:4px 0 0 22px">a. ${escHtml(r.pilihan_a || '')}<br>b. ${escHtml(r.pilihan_b || '')}<br>c. ${escHtml(r.pilihan_c || '')}</div>` : '';
      const kunci = denganKunci ? `<div style="margin:4px 0 0 22px;color:#000"><b>Kunci: ${escHtml(r.kunci || '-')}</b>${r.pembahasan ? ' — ' + escHtml(r.pembahasan) : ''}</div>` : '';
      return `<div style="margin-bottom:16px"><b>${i + 1}.</b> ${escHtml(r.pertanyaan)}${pilihan}${kunci}</div>`;
    }).join('');
    win.document.write(`<html><head><title>${denganKunci ? 'Kunci Jawaban' : 'Lembar Soal'} ${escHtml(mapel)}</title><style>@page{size:A4;margin:18mm 16mm}body{font-family:'Times New Roman',Times,serif;color:#000;line-height:1.5;font-size:12pt;margin:0}.header{border-bottom:3px double #000;padding-bottom:8px;margin-bottom:16px;text-align:center}h1{font-size:14pt;text-transform:uppercase;margin:0}.header p{margin:2px 0 0}</style></head><body><div class="header"><h1>${denganKunci ? 'Kunci Jawaban' : 'Lembar Soal'} ${escHtml(mapel)}</h1><p>Kelas 1 • Semester ${semester === 1 ? '1 (Ganjil)' : '2 (Genap)'}</p>${denganKunci ? '' : '<p style="text-align:left">Nama: ______________________ &nbsp; Kelas: __________</p>'}</div>${isi || '<p>Belum ada soal.</p>'}<script>window.print();<\/script></body></html>`);
    win.document.close();
  }

  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">ASESMEN</span><h1>Bank Soal</h1><p className="muted">Soal per mapel dan semester, dari TP. Centang soal lalu cetak lembar soal untuk siswa dan kunci jawaban untuk guru.</p></div></header>
      {err && <div className="error">{err}</div>}
      {!ready && <Neo><p className="muted">Fitur bank soal belum siap: jalankan SQL migrasi <b>0023_bank_soal.sql</b> sekali di D1 Console, lalu buka lagi halaman ini.</p></Neo>}
      <Neo className="formCard">
        <div className="pasangan">
          <label>Mata pelajaran<select value={mapel} onChange={(e) => setMapel(e.target.value)}>{MAPEL_LIST.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
          <label>Semester<select value={semester} onChange={(e) => setSemester(+e.target.value)}><option value={1}>1 (Ganjil)</option><option value={2}>2 (Genap)</option></select></label>
        </div>
        <label style={{ marginTop: 12 }}>Tujuan Pembelajaran<select value={ai.tp_teks} onChange={(e) => setAi({ ...ai, tp_teks: e.target.value })}>
          <option value="">— Pilih TP (atau isi materi di bawah) —</option>
          {tps.map((t) => <option key={t.id} value={t.teks}>TP.1{semester}{t.nomor} — {t.teks}</option>)}
        </select></label>
      </Neo>
      <Neo className="formCard">
        <h2>Buatkan soal dengan AI</h2>
        <form onSubmit={buatAi}>
          <label>Materi<input value={ai.materi} onChange={(e) => setAi({ ...ai, materi: e.target.value })} placeholder="Contoh: suku kata diawali huruf b" /></label>
          <div className="pasangan">
            <label>Jenis soal<select value={ai.jenis_soal} onChange={(e) => setAi({ ...ai, jenis_soal: e.target.value })}><option value="pilihan_ganda">Pilihan Ganda (a, b, c)</option><option value="isian">Isian</option><option value="uraian">Uraian</option></select></label>
            <label>Jumlah soal<input type="number" min={1} max={10} value={ai.jumlah} onChange={(e) => setAi({ ...ai, jumlah: e.target.value })} /></label>
          </div>
          <button className="primary" disabled={busy}><Sparkles size={17} /> {busy ? 'Sedang membuat soal…' : 'Buatkan Soal'}</button>
        </form>
      </Neo>
      <Neo className="formCard">
        <h2>Tambah soal manual</h2>
        <form onSubmit={tambahManual}>
          <label>Jenis soal<select value={f.jenis_soal} onChange={(e) => setF({ ...f, jenis_soal: e.target.value })}><option value="pilihan_ganda">Pilihan Ganda (a, b, c)</option><option value="isian">Isian</option><option value="uraian">Uraian</option></select></label>
          <label>Pertanyaan<textarea className="form-input-premium" required value={f.pertanyaan} onChange={(e) => setF({ ...f, pertanyaan: e.target.value })} /></label>
          {f.jenis_soal === 'pilihan_ganda' && <>
            <label>Pilihan a<input value={f.pilihan_a} onChange={(e) => setF({ ...f, pilihan_a: e.target.value })} /></label>
            <label>Pilihan b<input value={f.pilihan_b} onChange={(e) => setF({ ...f, pilihan_b: e.target.value })} /></label>
            <label>Pilihan c<input value={f.pilihan_c} onChange={(e) => setF({ ...f, pilihan_c: e.target.value })} /></label>
            <label>Kunci jawaban<select value={f.kunci} onChange={(e) => setF({ ...f, kunci: e.target.value })}><option value="a">a</option><option value="b">b</option><option value="c">c</option></select></label>
          </>}
          {f.jenis_soal !== 'pilihan_ganda' && <label>Kunci / jawaban yang diharapkan<input value={f.kunci === 'a' ? '' : f.kunci} onChange={(e) => setF({ ...f, kunci: e.target.value })} /></label>}
          <label>Pembahasan<input value={f.pembahasan} onChange={(e) => setF({ ...f, pembahasan: e.target.value })} placeholder="Opsional, satu kalimat" /></label>
          <button className="primary">Tambah Soal</button>
        </form>
      </Neo>
      <Neo className="formCard">
        <h2>{rows.length} soal {mapel} semester {semester}</h2>
        <p className="muted">Centang soal untuk lembar ujian. Tanpa centang, semua soal ikut tercetak.</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
          <button className="primary compact" onClick={() => cetakLembar(false)}><Printer size={17} /> Cetak Lembar Soal{terpilih.length ? ` (${terpilih.length})` : ''}</button>
          <button className="iconBtn" onClick={() => cetakLembar(true)}>Cetak Kunci Jawaban</button>
          {!!terpilih.length && <button className="iconBtn" onClick={() => setPilih({})}>Kosongkan centang</button>}
        </div>
      </Neo>
      <div className="adminList">
        {rows.map((r, i) => (
          <Neo key={r.id} className="adminRow">
            <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flex: 1, cursor: 'pointer' }}>
              <input type="checkbox" checked={!!pilih[r.id]} onChange={(e) => setPilih({ ...pilih, [r.id]: e.target.checked })} style={{ width: 20, height: 20, marginTop: 2 }} />
              <span className="adminInfo"><b>{i + 1}. {r.pertanyaan}</b>
                <span>{LABEL_SOAL[r.jenis_soal] || r.jenis_soal}{r.tp_teks ? ' • dari TP' : ''}</span>
                {r.jenis_soal === 'pilihan_ganda' && <small style={{ whiteSpace: 'normal' }}>a. {r.pilihan_a} &nbsp; b. {r.pilihan_b} &nbsp; c. {r.pilihan_c}</small>}
                <small><b>Kunci: {r.kunci || '-'}</b>{r.pembahasan ? ` — ${r.pembahasan}` : ''}</small>
              </span>
            </label>
            <div className="adminActions"><button className="dangerBtn" onClick={() => hapus(r)}><Trash2 size={16} /> Hapus</button></div>
          </Neo>
        ))}
        {!rows.length && ready && <Neo><p className="muted">Belum ada soal {mapel} semester {semester}. Buatkan dengan AI dari TP di atas, atau tambah manual.</p></Neo>}
      </div>
    </section>
  );
}


// ---------- Materi / Bahan Ajar ----------
// Bahan ajar adalah perangkat jenis bahan_ajar di Bank Modul, ditampilkan
// khusus di sini per mapel/semester/pertemuan untuk dibaca dan dicetak.
function MateriPage({ go }: { go: (p: string) => void }) {
  const [mapel, setMapel] = useState('Bahasa Indonesia');
  const [semester, setSemester] = useState(1);
  const [rows, setRows] = useState<Any[]>([]);
  const [tps, setTps] = useState<Any[]>([]);
  const [buka, setBuka] = useState('');
  const [detail, setDetail] = useState<Any>(null);
  const [err, setErr] = useState('');
  const [f, setF] = useState({ tp_teks: '', materi: '', pertemuan: '' });
  const [manual, setManual] = useState({ judul: '', pertemuan: '', isi: '' });
  const [toast, setToast] = useState('');

  function load() {
    api('/api/perangkat').then((j) => {
      const list = (j.data || []).filter((d: Any) => d.jenis === 'bahan_ajar' && d.mapel === mapel && Number(d.semester || 1) === semester);
      list.sort((a: Any, b: Any) => (a.pertemuan || 99) - (b.pertemuan || 99));
      setRows(list);
    }).catch((e: any) => setErr(e.message));
    api(`/api/rapor/tp?mapel=${encodeURIComponent(mapel)}&tingkat=1&semester=${semester}`)
      .then((j) => setTps(j.tp || j.data || [])).catch(() => setTps([]));
  }
  useEffect(load, [mapel, semester]);

  async function simpanManual(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try {
      await api('/api/perangkat', { method: 'POST', body: JSON.stringify({
        jenis: 'bahan_ajar', judul: manual.judul.trim(), materi: manual.judul.trim(),
        mapel, semester, pertemuan: manual.pertemuan ? Number(manual.pertemuan) : null,
        content_json: { materi_pembelajaran: manual.isi.trim() },
      }) });
      setManual({ judul: '', pertemuan: '', isi: '' }); load();
      setToast('Materi tersimpan.'); setTimeout(() => setToast(''), 3000);
    } catch (e: any) { setErr(e.message); }
  }
  function buatAi(e: React.FormEvent) {
    e.preventDefault();
    sessionStorage.setItem('pk1_preset', JSON.stringify({ jenis: 'bahan_ajar', materi: f.materi || f.tp_teks, semester, mapel }));
    go('generator');
  }
  async function bukaDetail(d: Any) {
    if (buka === d.id) { setBuka(''); setDetail(null); return; }
    setBuka(d.id);
    try { const j = await api('/api/perangkat/' + d.id); setDetail(j.data); } catch (e: any) { setErr(e.message); }
  }
  function cetak(d: Any) {
    let content: Any = {};
    try { content = JSON.parse((detail?.id === d.id ? detail.content_json : d.content_json) || '{}'); } catch { content = {}; }
    const win = window.open('', '_blank');
    if (!win) return;
    const isi = Object.entries(content).map(([k, v]: any) =>
      `<h2>${escHtml(FIELD_LABEL[k] || prettyKey(k))}</h2>` + (Array.isArray(v) ? `<ul>${v.map((a: any) => `<li>${escHtml(typeof a === 'string' ? a : JSON.stringify(a))}</li>`).join('')}</ul>` : `<p>${escHtml(String(v ?? ''))}</p>`)).join('');
    win.document.write(`<html><head><title>${escHtml(d.judul)}</title><style>@page{size:A4;margin:18mm 16mm}body{font-family:'Times New Roman',Times,serif;color:#000;line-height:1.55;font-size:12pt;margin:0;text-align:justify}.header{border-bottom:3px double #000;padding-bottom:8px;margin-bottom:16px;text-align:center}h1{font-size:14pt;text-transform:uppercase;margin:0}.header p{margin:2px 0 0}h2{font-size:12pt;margin:14px 0 4px;text-align:left}p{margin:4px 0}</style></head><body><div class="header"><h1>${escHtml(d.judul)}</h1><p>${escHtml(mapel)} • Kelas 1 • Semester ${semester === 1 ? '1 (Ganjil)' : '2 (Genap)'}${d.pertemuan ? ' • Pertemuan ' + d.pertemuan : ''}</p></div>${isi}<script>window.print();<\/script></body></html>`);
    win.document.close();
  }

  return (
    <section>
      <Toast msg={toast} />
      <header className="top"><div><span className="eyebrow">BAHAN AJAR</span><h1>Materi Pembelajaran</h1><p className="muted">Ringkasan materi per pertemuan untuk pegangan guru dan dibagikan ke siswa. Tersimpan di Bank Modul sebagai Bahan Ajar.</p></div></header>
      {err && <div className="error">{err}</div>}
      <Neo className="formCard">
        <div className="pasangan">
          <label>Mata pelajaran<select value={mapel} onChange={(e) => setMapel(e.target.value)}>{MAPEL_LIST.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
          <label>Semester<select value={semester} onChange={(e) => setSemester(+e.target.value)}><option value={1}>1 (Ganjil)</option><option value={2}>2 (Genap)</option></select></label>
        </div>
      </Neo>
      <Neo className="formCard">
        <h2>Buatkan materi dengan AI</h2>
        <form onSubmit={buatAi}>
          <label>Tujuan Pembelajaran<select value={f.tp_teks} onChange={(e) => setF({ ...f, tp_teks: e.target.value })}>
            <option value="">— Pilih TP (atau isi materi di bawah) —</option>
            {tps.map((t) => <option key={t.id} value={t.teks}>TP.1{semester}{t.nomor} — {t.teks}</option>)}
          </select></label>
          <label>Materi<input value={f.materi} onChange={(e) => setF({ ...f, materi: e.target.value })} placeholder="Contoh: suku kata diawali huruf b" /></label>
          <button className="primary"><Sparkles size={17} /> Buatkan Bahan Ajar</button>
          <p className="muted" style={{ marginTop: 10 }}>Membuka Generator dengan jenis Bahan Ajar terisi. Setelah generate dan disimpan, materinya muncul di daftar bawah ini dan di Bank Modul.</p>
        </form>
      </Neo>
      <Neo className="formCard">
        <h2>Tulis materi manual</h2>
        <form onSubmit={simpanManual}>
          <div className="pasangan">
            <label>Judul materi<input required value={manual.judul} onChange={(e) => setManual({ ...manual, judul: e.target.value })} placeholder="Contoh: Suku kata diawali huruf b" /></label>
            <label>Pertemuan ke-<input type="number" min={1} max={60} value={manual.pertemuan} onChange={(e) => setManual({ ...manual, pertemuan: e.target.value })} /></label>
          </div>
          <label>Isi materi<textarea className="form-input-premium" required rows={6} value={manual.isi} onChange={(e) => setManual({ ...manual, isi: e.target.value })} placeholder="Tulis atau tempel ringkasan materi di sini…" /></label>
          <button className="primary"><Save size={17} /> Simpan Materi</button>
        </form>
      </Neo>
      <div className="adminList">
        {rows.map((d) => {
          let content: Any = {};
          if (buka === d.id && detail) { try { content = JSON.parse(detail.content_json || '{}'); } catch { content = {}; } }
          return <Neo key={d.id} className="adminRow">
            <div className="adminInfo"><b>{d.judul}</b><span>{mapel} • Semester {semester}{d.pertemuan ? ` • Pertemuan ${d.pertemuan}` : ''}</span><small>{d.materi}</small>
              {buka === d.id && <div style={{ marginTop: 10 }}>{Object.entries(content).map(([k, v]: any) => (
                <div key={k} style={{ marginBottom: 10 }}><b style={{ fontSize: 13 }}>{FIELD_LABEL[k] || prettyKey(k)}</b>
                  {Array.isArray(v) ? <ul style={{ margin: '4px 0 0 18px', fontSize: 14 }}>{v.map((a: any, i: number) => <li key={i}>{typeof a === 'string' ? a : JSON.stringify(a)}</li>)}</ul>
                    : <p style={{ fontSize: 14, marginTop: 4 }}>{String(v ?? '')}</p>}
                </div>))}</div>}
            </div>
            <div className="adminActions">
              <button className="iconBtn" onClick={() => bukaDetail(d)}>{buka === d.id ? 'Tutup' : 'Baca'}</button>
              <button className="iconBtn" onClick={() => cetak(d)}><Printer size={15} /> Cetak</button>
            </div>
          </Neo>;
        })}
        {!rows.length && <Neo><p className="muted">Belum ada materi {mapel} semester {semester}. Buatkan dengan AI di atas, atau buat Bahan Ajar dari menu Buat.</p></Neo>}
      </div>
    </section>
  );
}

// ---------- App ----------
function App() {
  const [authed, setAuthed] = useState(!!localStorage.getItem('pk1_token'));
  const [page, setPage] = useState('dashboard');
  const [openDoc, setOpenDoc] = useState<Any | null>(null);
  const [genKey, setGenKey] = useState(0);

  if (!authed) return <Login done={() => setAuthed(true)} />;

  async function logout() {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch { /* token lokal tetap dibersihkan */ }
    localStorage.removeItem('pk1_token');
    localStorage.removeItem('pk1_user');
    setAuthed(false);
  }

  return (
    <div className="shell">
      <Nav page={page} setPage={(p) => { setPage(p); if (p !== 'documents') setOpenDoc(null); }} logout={logout} />
      <main className="content">
        {page === 'dashboard' && <Dashboard go={setPage} openDoc={(d) => { setOpenDoc(d); setPage('documents'); }} />}
        {page === 'generator' && <Generator key={genKey} onSaved={() => setGenKey((k) => k + 1)} />}
        {page === 'documents' && <Documents openDoc={openDoc} setPage={setPage} />}
        {page === 'perpustakaan' && <Perpustakaan go={setPage} />}
        {page === 'program' && <ProgramPage />}
        {page === 'soal' && <BankSoalPage />}
        {page === 'materi' && <MateriPage go={setPage} />}
        {page === 'wali' && <WaliKelas />}
        {page === 'siswa' && <SiswaPage />}
        {page === 'absen' && <AbsenPage />}
        {page === 'nilai' && <NilaiPage />}
        {page === 'rapor' && <RaporPage />}
        {page === 'jadwal' && <JadwalPage go={setPage} />}
        {page === 'jurnal' && <JurnalPage />}
        {page === 'profile' && <Profile />}
        {page === 'admin' && <AdminUsers />}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
);
