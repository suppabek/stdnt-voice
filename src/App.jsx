import { useContext, useEffect, useMemo, useState } from 'react'
import { LangCtx, DICT, LANGS } from './i18n'
import { supabase, configured } from './supabase'

const CATS = ['School Environment', 'Education', 'Events', 'Student Activities', 'Infrastructure', 'Other']
const STATUSES = ['New', 'Under Review', 'Accepted', 'In Progress', 'Completed', 'Declined']
const slug = (s) => s.replace(/\s+/g, '-')
const fmt = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
const clean = (s) => s.replace(/[\u0000-\u001F\u007F]/g, (c) => (c === '\n' ? c : '')).trim()

const Logo = () => <div className="logo"><i>S</i>STDNT VOICE</div>
const Spin = () => <span className="spin" role="status" aria-label="Loading" />

function Toast({ t }) {
  return t ? <div className={'toast ' + (t.bad ? 'bad' : '')} role="status" aria-live="polite">{t.msg}</div> : null
}
function useToast() {
  const [t, set] = useState(null)
  useEffect(() => { if (t) { const id = setTimeout(() => set(null), 3200); return () => clearTimeout(id) } }, [t])
  return [t, (msg, bad) => set({ msg, bad })]
}

/* ---------- Screen 1 ---------- */
const FALLBACK = [
  { id: 1, name: 'Founder One', role: 'Co-founder', bio: 'Believes every classroom improves when students are heard.' },
  { id: 2, name: 'Founder Two', role: 'Co-founder', bio: 'Turns student ideas into concrete proposals.' },
  { id: 3, name: 'Founder Three', role: 'Co-founder', bio: 'Keeps the platform simple, safe and trusted.' },
]
function Welcome({ next }) {
  const t = useContext(LangCtx)
  const [founders, setF] = useState(FALLBACK)
  useEffect(() => {
    if (!configured) return
    supabase.from('founders').select('*').order('id').then(({ data }) => data?.length && setF(data))
  }, [])
  return (
    <div className="screen dark">
      <div className="wrap">
        <div className="top"><Logo /></div>
        <section className="hero">
          <h1>{t.h1}</h1>
          <p>{t.lead}</p>
        </section>
        <section className="sec">
          <h2>{t.mission}</h2>
          <p className="mission">{t.missionText}</p>
        </section>
        <section className="sec">
          <h2>{t.founders}</h2>
          <div className="founders">
            {founders.map((f) => (
              <div className="fcard" key={f.id}>
                <div className="av">{f.name[0]}</div>
                <div className="nm">{f.name}</div><div className="rl">{f.role}</div><p className="bio">{f.bio}</p>
              </div>
            ))}
          </div>
        </section>
        <div className="cta"><button className="btn big" onClick={next}>{t.cont}</button></div>
      </div>
    </div>
  )
}

/* ---------- Screen 2 ---------- */
function Submit({ back }) {
  const t = useContext(LangCtx)
  const [anon, setAnon] = useState(true)
  const [f, setF] = useState({ name: '', title: '', body: '', category: '' })
  const [errs, setErrs] = useState({})
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const [done, setDone] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function go(e) {
    e.preventDefault()
    const v = { name: clean(f.name), title: clean(f.title), body: clean(f.body) }
    const er = {}
    if (!anon && (v.name.length < 1 || v.name.length > 80)) er.name = t.errName
    if (v.title.length < 3 || v.title.length > 120) er.title = t.errTitle
    if (v.body.length < 10 || v.body.length > 3000) er.body = t.errBody
    setErrs(er); setFail('')
    if (Object.keys(er).length) return
    setBusy(true)
    const { error } = await supabase.from('suggestions').insert({
      is_anonymous: anon, author_name: anon ? null : v.name, title: v.title, body: v.body,
      category: CATS.includes(f.category) ? f.category : 'Other',
    })
    setBusy(false)
    if (error) setFail(t.fail)
    else setDone(true)
  }

  if (done) return (
    <div className="screen"><div className="wrap narrow done">
      <div className="tick" aria-hidden>✓</div>
      <h1>{t.thanks}</h1>
      <p>{t.thanksText}</p>
      <button className="btn ghost" onClick={() => { setDone(false); setF({ name: '', title: '', body: '', category: '' }) }}>{t.another}</button>
    </div></div>
  )
  return (
    <div className="screen"><div className="wrap narrow form">
      <button className="back" onClick={back}>{t.back}</button>
      <h1>{t.formH1}</h1>
      <p className="lead">{t.formLead}</p>
      <form className="card" onSubmit={go} noValidate>
        <div className="seg" role="group" aria-label="Identity">
          <button type="button" aria-pressed={!anon} onClick={() => setAnon(false)}><b>{t.withName}</b><span>{t.withNameSub}</span></button>
          <button type="button" aria-pressed={anon} onClick={() => setAnon(true)}><b>{t.anon}</b><span>{t.anonSub}</span></button>
        </div>
        {!anon && <>
          <label className="f" htmlFor="n">{t.yourName}</label>
          <input id="n" className="in" maxLength={80} value={f.name} onChange={set('name')} autoComplete="name" />
          {errs.name && <p className="err">{errs.name}</p>}
        </>}
        <label className="f" htmlFor="t">{t.title}</label>
        <input id="t" className="in" maxLength={120} value={f.title} onChange={set('title')} placeholder={t.titlePh} />
        {errs.title && <p className="err">{errs.title}</p>}
        <label className="f" htmlFor="b">{t.idea}</label>
        <textarea id="b" className="in" maxLength={3000} value={f.body} onChange={set('body')} placeholder={t.ideaPh} />
        {errs.body && <p className="err">{errs.body}</p>}
        <label className="f" htmlFor="c">{t.category} <small>{t.optional}</small></label>
        <select id="c" className="in" value={f.category} onChange={set('category')}>
          <option value="">{t.choose}</option>{CATS.map((c) => <option key={c} value={c}>{t.cats[c]}</option>)}
        </select>
        {fail && <div className="banner" role="alert">{fail}</div>}
        <div style={{ marginTop: 24 }}><button className="btn big" disabled={busy}>{busy ? <Spin /> : t.submit}</button></div>
      </form>
    </div></div>
  )
}

/* ---------- Screen 3 ---------- */
function Login({ onDone }) {
  const [em, setEm] = useState(''), [pw, setPw] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr('')
    const { data, error } = await supabase.auth.signInWithPassword({ email: em.trim(), password: pw })
    if (error) { setBusy(false); return setErr('Incorrect email or password.') }
    const { data: row } = await supabase.from('admins').select('user_id').eq('user_id', data.user.id).maybeSingle()
    if (!row) { await supabase.auth.signOut(); setBusy(false); return setErr('This account is not an administrator.') }
    onDone()
  }
  return (
    <div className="screen"><div className="wrap narrow form">
      <Logo /><h1 style={{ margin: '36px 0 24px' }}>Administrator sign in</h1>
      <form className="card" onSubmit={go}>
        <label className="f" htmlFor="e">Email</label><input id="e" type="email" className="in" value={em} onChange={(e) => setEm(e.target.value)} autoComplete="username" required />
        <label className="f" htmlFor="p">Password</label><input id="p" type="password" className="in" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
        {err && <div className="banner" role="alert">{err}</div>}
        <div style={{ marginTop: 24 }}><button className="btn big" disabled={busy}>{busy ? <Spin /> : 'Sign in'}</button></div>
      </form>
    </div></div>
  )
}

function Card({ s, save }) {
  const [note, setNote] = useState(s.admin_notes || '')
  return (
    <article className="card sg">
      <div className="row"><h3>{s.title}</h3><span className={'badge s-' + slug(s.status)}>{s.status}</span></div>
      <div className="meta">
        <span className={s.is_anonymous ? 'anon' : ''}>{s.is_anonymous ? 'Anonymous' : s.author_name}</span>
        <span>{fmt(s.created_at)}</span><span>{s.category}</span>
      </div>
      <p className="body">{s.body}</p>
      <div className="ctrl">
        <select className="in" aria-label="Status" value={s.status} onChange={(e) => save(s.id, { status: e.target.value }, 'Status updated')}>
          {STATUSES.map((x) => <option key={x}>{x}</option>)}
        </select>
        <textarea className="in" aria-label="Private note" placeholder="Private note (admins only)" maxLength={3000} value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn ghost sm" disabled={note === (s.admin_notes || '')} onClick={() => save(s.id, { admin_notes: clean(note) || null }, 'Note saved')}>Save note</button>
      </div>
    </article>
  )
}

function FoundersEditor({ toast }) {
  const [rows, setRows] = useState([])
  useEffect(() => { supabase.from('founders').select('*').order('id').then(({ data }) => setRows(data || [])) }, [])
  const up = (i, k) => (e) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)))
  async function save() {
    for (const r of rows) {
      const { error } = await supabase.from('founders').update({ name: clean(r.name).slice(0, 80), role: clean(r.role).slice(0, 120), bio: clean(r.bio).slice(0, 400) }).eq('id', r.id)
      if (error) return toast('Could not save founders.', true)
    }
    toast('Founders updated')
  }
  return (
    <details className="card" style={{ marginBottom: 20 }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Edit founders</summary>
      {rows.map((r, i) => (
        <div key={r.id} style={{ display: 'grid', gap: 8, marginTop: 16 }}>
          <input className="in" aria-label="Name" value={r.name} onChange={up(i, 'name')} maxLength={80} />
          <input className="in" aria-label="Role" value={r.role} onChange={up(i, 'role')} maxLength={120} />
          <textarea className="in" style={{ minHeight: 60 }} aria-label="Bio" value={r.bio} onChange={up(i, 'bio')} maxLength={400} />
        </div>
      ))}
      <div style={{ marginTop: 16 }}><button className="btn sm" onClick={save}>Save founders</button></div>
    </details>
  )
}

function Admin() {
  const [auth, setAuth] = useState(null) // null=checking, false=out, true=in
  const [items, setItems] = useState([]), [loading, setLoading] = useState(false), [error, setError] = useState('')
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [st, setSt] = useState('')
  const [toastV, toast] = useToast()

  async function check() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return setAuth(false)
    const { data } = await supabase.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle()
    setAuth(Boolean(data))
  }
  async function load() {
    setLoading(true); setError('')
    const { data, error } = await supabase.from('suggestions').select('*').order('created_at', { ascending: false })
    setLoading(false)
    error ? setError('Could not load suggestions.') : setItems(data)
  }
  useEffect(() => { check() }, [])
  useEffect(() => { if (auth) load() }, [auth])

  async function save(id, patch, msg) {
    const { error } = await supabase.from('suggestions').update(patch).eq('id', id)
    if (error) return toast('Update failed. Please try again.', true)
    setItems((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x))); toast(msg)
  }
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase()
    return items.filter((s) => (!cat || s.category === cat) && (!st || s.status === st) &&
      (!k || [s.title, s.body, s.author_name, s.admin_notes].some((v) => v?.toLowerCase().includes(k))))
  }, [items, q, cat, st])

  function exportCsv() {
    const esc = (v) => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"' }
    const rows = [['Date', 'Name', 'Title', 'Category', 'Status', 'Suggestion', 'Admin notes'],
      ...shown.map((s) => [s.created_at, s.is_anonymous ? 'Anonymous' : s.author_name, s.title, s.category, s.status, s.body, s.admin_notes])]
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' }))
    Object.assign(document.createElement('a'), { href: url, download: 'stdnt-voice-suggestions.csv' }).click()
    URL.revokeObjectURL(url)
  }

  if (auth === null) return <div className="screen" style={{ display: 'grid', placeItems: 'center' }}><Spin /></div>
  if (!auth) return <Login onDone={() => setAuth(true)} />
  return (
    <div className="screen"><div className="wrap">
      <div className="bar"><Logo />
        <button className="btn ghost sm" onClick={async () => { await supabase.auth.signOut(); setAuth(false) }}>Sign out</button></div>
      <h1 style={{ fontSize: '2rem', letterSpacing: '-.03em', margin: '12px 0 20px' }}>Suggestions</h1>
      <FoundersEditor toast={toast} />
      <div className="tools">
        <input className="in" type="search" aria-label="Search" placeholder="Search suggestions" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="in" aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        <button className="btn ghost" onClick={exportCsv} disabled={!shown.length}>Export CSV</button>
      </div>
      <div className="stats">
        <button className="chip" aria-pressed={!st} onClick={() => setSt('')}>All {items.length}</button>
        {STATUSES.map((x) => <button key={x} className="chip" aria-pressed={st === x} onClick={() => setSt(st === x ? '' : x)}>{x} {items.filter((i) => i.status === x).length}</button>)}
      </div>
      {error && <div className="banner" role="alert">{error} <button className="chip" onClick={load}>Retry</button></div>}
      {loading ? <div className="empty"><Spin /></div> : (
        <div className="list">{shown.map((s) => <Card key={s.id + s.status} s={s} save={save} />)}
          {!shown.length && !error && <p className="empty">{items.length ? 'No suggestions match your filters.' : 'No suggestions yet. They’ll appear here as students submit them.'}</p>}</div>
      )}
      <Toast t={toastV} />
    </div></div>
  )
}

/* ---------- App ---------- */
function Root() {
  const [hash, setHash] = useState(location.hash)
  const [screen, setScreen] = useState('welcome')
  useEffect(() => { const h = () => setHash(location.hash); addEventListener('hashchange', h); return () => removeEventListener('hashchange', h) }, [])
  if (!configured) return (
    <div className="screen wrap narrow form"><Logo /><h1 style={{ margin: '32px 0 12px' }}>Almost there</h1>
      <p className="lead">Copy <code>.env.example</code> to <code>.env</code>, add your Supabase URL and anon key, then restart the dev server.</p></div>
  )
  if (hash === '#/admin') return <Admin />
  return screen === 'welcome' ? <Welcome next={() => { setScreen('submit'); scrollTo(0, 0) }} /> : <Submit back={() => setScreen('welcome')} />
}

export default function App() {
  const [lang, setLang] = useState(() => {
    try { const v = localStorage.getItem('lang'); if (DICT[v]) return v } catch {}
    const n = navigator.language || ''
    return n.startsWith('kk') ? 'kk' : n.startsWith('ru') ? 'ru' : 'en'
  })
  const pick = (l) => { setLang(l); try { localStorage.setItem('lang', l) } catch {} }
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  return (
    <LangCtx.Provider value={DICT[lang]}>
      <div className="lang" role="group" aria-label="Language">
        {Object.entries(LANGS).map(([k, v]) => <button key={k} aria-pressed={k === lang} onClick={() => pick(k)}>{v}</button>)}
      </div>
      <Root />
    </LangCtx.Provider>
  )
}
