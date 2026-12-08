import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Home, PlusCircle, FolderOpen, UserRound, BookOpen, LogOut, Sparkles,
  ChevronRight, ArrowLeft, Save, Trash2, Printer, Copy, Check, X,
  FileText, Search, Eye, Pencil, Clock, ShieldCheck, KeyRound, UserPlus,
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
  if (r.status === 401) {
    localStorage.removeItem('pk1_token');
    localStorage.removeItem('pk1_user');
    location.reload();
  }
  if (!r.ok) throw Object.assign(new Error(j.message || j.error || 'Permintaan gagal'), { status: r.status, data: j });
  return j;
}

const JENIS_LABEL: Record<string, string> = {
  modul_ajar: 'Modul Ajar', atp: 'ATP', tujuan_pembelajaran: 'Tujuan Pembelajaran',
  lkpd: 'LKPD', asesmen: 'Asesmen', rubrik: 'Rubrik', bahan_ajar: 'Bahan Ajar',
};

function prettyKey(k: string) {
  return k.replaceAll('_', ' ');
}
function fmtDate(s?: string) {
  return String(s || '').slice(0, 10);
}

// ---------- Komponen kecil ----------
function Neo({ children, className = '', onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return <div onClick={onClick} className={'neo fade-up ' + className}>{children}</div>;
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
  const [err, setErr] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [f, setF] = useState({ nama: '', sekolah: '', email: '', password: '' });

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
    ['documents', FolderOpen, 'Dokumen'],
    ['profile', UserRound, 'Profil'],
    ...(me.role === 'admin' ? [['admin', ShieldCheck, 'Admin'] as [string, any, string][]] : []),
  ];
  return <>
    <aside className="side">
      <div className="logo"><b>PK1</b><span>Perangkat<br />Kelas 1</span></div>
      <nav>{items.map(([p, I, l]) => <button className={page === p ? 'active' : ''} onClick={() => setPage(p)} key={p}><I size={21} /><span>{l}</span></button>)}</nav>
      <button className="logout" onClick={logout}><LogOut size={19} />Keluar</button>
    </aside>
    <nav className="bottom">{items.map(([p, I, l]) => <button className={page === p ? 'active' : ''} onClick={() => setPage(p)} key={p}><I size={21} /><small>{l}</small></button>)}</nav>
  </>;
}

// ---------- Dashboard ----------
function Dashboard({ go, openDoc }: { go: (p: string) => void; openDoc: (d: Any) => void }) {
  const [d, setD] = useState<Any | null>(null);
  const [q, setQ] = useState<Any>(null);
  const user = useMemo(() => { try { return JSON.parse(localStorage.getItem('pk1_user') || '{}'); } catch { return {}; } }, []);
  useEffect(() => {
    api('/api/dashboard').then(setD).catch(() => {});
    api('/api/ai/quota').then(setQ).catch(() => {});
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

// ---------- Generator ----------
const FIELD_LABEL: Record<string, string> = {
  judul: 'Judul', tujuan_pembelajaran: 'Tujuan Pembelajaran', kegiatan_pendahuluan: 'Kegiatan Pendahuluan',
  kegiatan_inti: 'Kegiatan Inti', kegiatan_penutup: 'Kegiatan Penutup', asesmen: 'Asesmen',
  remedial: 'Remedial', pengayaan: 'Pengayaan', refleksi_guru: 'Refleksi Guru', refleksi_siswa: 'Refleksi Siswa',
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
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<Any>(null);
  const [docId, setDocId] = useState('');
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    api('/api/mapel').then((j) => setMapel(j.data || [])).catch(() => {});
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
        j = await api('/api/generate-mulok', { method: 'POST', body: JSON.stringify({ jenis, cp_mulok_id: cpId, materi: material.judul_materi, judul: `${JENIS_LABEL[jenis]} • ${material.judul_materi}` }) });
      } else {
        j = await api('/api/generate', { method: 'POST', body: JSON.stringify({ jenis, cp_id: cp, materi: topic, semester, alokasi_waktu: '2 JP' }) });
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
          <label>Semester<select value={semester} onChange={(e) => { setSemester(+e.target.value); setMaterial(null); }}><option value="1">Semester 1 (Ganjil)</option><option value="2">Semester 2 (Genap)</option></select></label>
          <div className="materialList">{materials.map((m) => <button onClick={() => setMaterial(m)} className={material?.id === m.id ? 'material selected' : 'material'} key={m.id}><div><b>{m.wulangan}</b><span>{m.judul_materi}</span></div><small>Hal. {m.halaman_mulai}{m.halaman_selesai !== m.halaman_mulai ? `–${m.halaman_selesai}` : ''}</small></button>)}</div>
        </> : <>
          <h2>Kurikulum Nasional</h2>
          <label>Mata pelajaran<select value={selectedMapel} onChange={(e) => { setSelectedMapel(e.target.value); setCp(''); }}><option value="">Pilih mata pelajaran</option>{mapel.map((m) => <option value={m.id} key={m.id}>{m.nama}</option>)}</select></label>
          <label>Capaian Pembelajaran<select value={cp} onChange={(e) => setCp(e.target.value)}><option value="">Pilih elemen / CP</option>{cps.map((x) => <option value={x.id} key={x.id}>{x.elemen}</option>)}</select></label>
          {cpDetail && <div className="cpPreview"><b>{cpDetail.elemen}</b><p>{cpDetail.cp}</p><small>Sumber: {cpDetail.sumber || '—'}</small></div>}
          <label>Materi<input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Contoh: Penjumlahan bilangan 1–10" /></label>
        </>}
        <button disabled={source === 'jawa' ? !material : (!cp || !topic.trim())} className="primary next" onClick={() => setStep(3)}>Lanjut <ChevronRight /></button>
      </Neo>}

      {step === 3 && <Neo className="formCard"><button className="back" onClick={() => setStep(2)}><ArrowLeft /> Kembali</button><h2>Pilih perangkat</h2>
        <div className="typeGrid">{Object.entries(JENIS_LABEL).map(([v, l]) => <button onClick={() => setJenis(v)} className={jenis === v ? 'type selected' : 'type'} key={v}>{l}</button>)}</div>
        {source === 'jawa' && material && <div className="summary"><b>{material.wulangan}</b><span>{material.judul_materi} • Hal. {material.halaman_mulai}–{material.halaman_selesai}</span></div>}
        {err && <div className="error">{err}</div>}
        <button className="primary generate" disabled={busy} onClick={generate}><Sparkles /> {busy ? 'Sedang membuat…' : 'Generate dengan AI Gratis'}</button>
      </Neo>}

      {step === 4 && result && <Neo className="editor">
        <div className="editorTop"><div><span className="eyebrow">DRAF AI — BISA DIEDIT</span><h2>{result?.data?.judul || 'Perangkat berhasil dibuat'}</h2></div>
          <div className="editorActions">
            <button className="iconBtn" onClick={copyText} title="Salin"><Copy size={17} /> Salin</button>
            <button className="iconBtn" onClick={() => window.print()} title="Cetak"><Printer size={17} /> Cetak</button>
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

  useEffect(() => { setSel(openDoc); }, [openDoc]);
  useEffect(() => { api('/api/perangkat').then((j) => setDocs(j.data || [])).catch(() => setDocs([])); }, []);
  useEffect(() => {
    if (sel?.id) api('/api/perangkat/' + sel.id).then((j) => setDetail(j.data)).catch(() => {});
    else setDetail(null);
  }, [sel]);

  const filtered = (docs || []).filter((d) => !q || (d.judul + ' ' + d.materi + ' ' + d.jenis).toLowerCase().includes(q.toLowerCase()));

  async function saveDetail() {
    if (!detail) return;
    setBusy(true);
    try {
      let content = {};
      try { content = JSON.parse(detail.content_json || '{}'); } catch { content = {}; }
      await api('/api/perangkat/' + detail.id, { method: 'PUT', body: JSON.stringify({ judul: detail.judul, materi: detail.materi, content_json: content, status: detail.status }) });
      setToast('Perubahan tersimpan.'); setDocs((docs || []).map((d) => d.id === detail.id ? { ...d, judul: detail.judul, status: detail.status } : d));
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
          <label>Status<select value={detail.status} onChange={(e) => setDetail({ ...detail, status: e.target.value })}><option value="draft">Draft</option><option value="selesai">Selesai</option><option value="arsip">Arsip</option></select></label>
          <div className="doc">{Object.entries(content).map(([k, v]: any) => (
            <details open key={k}><summary>{FIELD_LABEL[k] || prettyKey(k)}</summary><div>{Array.isArray(v) ? <ul>{v.map((a: any, i: number) => <li key={i}>{typeof a === 'string' ? a : JSON.stringify(a)}</li>)}</ul> : typeof v === 'object' ? <pre>{JSON.stringify(v, null, 2)}</pre> : String(v)}</div></details>
          ))}</div>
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
      <header className="top"><div><span className="eyebrow">ARSIP</span><h1>Dokumen Saya</h1><p className="muted">Klik sebuah dokumen untuk melihat, mengedit, atau menghapusnya.</p></div></header>
      <div className="searchBar"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul, materi, atau jenis…" /></div>
      {!docs && <><Skeleton h={90} /><Skeleton h={90} /><Skeleton h={90} /></>}
      <div className="docs">
        {filtered.map((d) => (
          <Neo key={d.id} className="docCard" onClick={() => setSel(d)}>
            <span className="pill">{JENIS_LABEL[d.jenis] || d.jenis}</span>
            <h3>{d.judul}</h3><p>{d.materi}</p>
            <small><Clock size={13} /> {d.status} • {fmtDate(d.updated_at || d.created_at)}</small>
            <span className="docOpen"><Eye size={16} /> Buka</span>
          </Neo>
        ))}
      </div>
      {docs && !filtered.length && <Neo><p className="muted">{q ? 'Tidak ada dokumen yang cocok dengan pencarian.' : 'Belum ada dokumen tersimpan.'}</p><button className="primary compact" onClick={() => setPage('generator')}><PlusCircle size={17} /> Buat Perangkat Pertama</button></Neo>}
    </section>
  );
}

// ---------- Profil (bisa diedit) ----------
function Profile() {
  const [p, setP] = useState<Any>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { api('/api/profile').then((j) => setP(j.user)).catch(() => {}); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const j = await api('/api/profile', { method: 'PATCH', body: JSON.stringify({ nama: p.nama, sekolah: p.sekolah }) });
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
          <p className="muted">{p.email}</p>
          <span className="pill">{p.role}</span>
          {err && <div className="error">{err}</div>}
          <button className="primary" disabled={busy} style={{ marginTop: 18 }}><Save size={17} /> {busy ? 'Menyimpan…' : 'Simpan Profil'}</button>
        </form>}
      </Neo>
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
  const [f, setF] = useState({ nama: '', sekolah: '', email: '', password: '', role: 'guru' });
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
      setF({ nama: '', sekolah: '', email: '', password: '', role: 'guru' });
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
        {page === 'profile' && <Profile />}
        {page === 'admin' && <AdminUsers />}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
);
