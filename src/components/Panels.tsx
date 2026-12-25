import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown, ChevronUp, Code2, Eye, EyeOff, Heading1, Heading2, List, Lock, LockOpen, MousePointerClick, Pilcrow, Quote, Search, Upload } from 'lucide-react'
import type { El } from '../types'
import { resolve } from '../lib/color'
import { ICONS } from '../lib/icons'
import { CLIP } from './Elements'
import { FORMATS, customId, formatOf } from '../lib/formats'
import { fileToDataUrl } from '../lib/image'
import { StockError, fetchStock, getKey, searchStock, setKey, type StockPhoto } from '../lib/stock'
import { B, H, S, T, TEMPLATES, instantiate, uid } from '../lib/templates'
import { addEl, addEls, current, moveLayer, openDesign, patchEl, set, toast, useStore } from '../store'
import { Thumb } from './DesignView'
import { ICON, Label, SoftBtn } from './ui'

export function TemplatesPanel() {
  const brand = useStore((s) => s.brand)
  const filter = useStore((s) => s.formatFilter)
  const previews = useMemo(() => TEMPLATES.map((t) => ({ t, d: instantiate(t) })), [])
  const list = previews.filter((p) => !filter || p.t.formatId === filter)
  const chip = (id: string | null, name: string) => (
    <button key={id ?? 'all'} onClick={() => set({ formatFilter: id })} className={`shrink-0 h-8 px-3 rounded-full text-xs transition ${filter === id ? 'grad' : 'bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-300'}`}>{name}</button>
  )
  return (
    <div>
      <CustomSize />
      <div className="flex flex-wrap gap-1.5 mb-4">
        {chip(null, 'הכל')}
        {FORMATS.map((f) => chip(f.id, f.name))}
      </div>
      <div className="columns-2 gap-3">
        {list.map(({ t, d }) => (
          <button key={t.id} onClick={() => openDesign(instantiate(t))} className="card-hover block w-full mb-3 break-inside-avoid text-start">
            <Thumb design={d} brand={brand} width={143} className="rounded-xl shadow-[0_6px_16px_rgba(24,24,48,.14)]" />
            <div className="text-xs mt-1.5 text-neutral-700 truncate">{t.name}</div>
            <div className="text-[10px] text-neutral-400 truncate">{formatOf(t.formatId).name}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

export function newBlank(w: number, h: number) {
  const id = FORMATS.find((f) => f.w === w && f.h === h)?.id ?? customId(w, h)
  openDesign({ id: uid(), name: 'עיצוב חדש', formatId: id, kind: 'headline', bg: 'bg', els: [], updatedAt: Date.now() })
}

export function CustomSize() {
  const [w, setW] = useState(1080)
  const [h, setH] = useState(1080)
  const ok = w >= 100 && h >= 100 && w <= 6000 && h <= 6000
  const field = 'w-full h-9 rounded-xl bg-white border border-neutral-200 px-2 text-sm num outline-none focus:border-[#a35cf2]'
  return (
    <div className="rounded-2xl bg-white/70 border border-neutral-200 p-3 mb-4">
      <Label>עיצוב ריק בגודל מותאם (פיקסלים)</Label>
      <div className="flex items-center gap-2" dir="ltr">
        <input type="number" value={w} onChange={(e) => setW(+e.target.value)} className={field} aria-label="רוחב" />
        <span className="text-neutral-400 text-sm">×</span>
        <input type="number" value={h} onChange={(e) => setH(+e.target.value)} className={field} aria-label="גובה" />
        <button disabled={!ok} onClick={() => newBlank(Math.round(w), Math.round(h))} className="grad h-9 px-4 rounded-xl text-sm font-medium shrink-0 disabled:opacity-40" dir="rtl">יצירה</button>
      </div>
    </div>
  )
}

const CODE = `// lead comes in, reply goes out
async function onNewLead(lead) {
  const reply = await ai.answer(lead.message)
  await crm.save({ ...lead, reply })
  return whatsapp.send(lead.phone, reply)
}`

export function TextPanel() {
  const d = useStore(current)
  if (!d) return <Empty />
  const f = formatOf(d.formatId)
  const w = f.w - f.margin * 2
  const items = [
    { icon: <Heading1 {...ICON} />, name: 'כותרת', sub: 'בפונט הכותרות של המותג', add: () => addEl(H('כותרת חדשה', f.margin, f.h / 2 - 80, w, 160, Math.round(f.w * 0.1), { align: 'center', valign: 'middle' })) },
    { icon: <Pilcrow {...ICON} />, name: 'פסקה', sub: 'טקסט רץ, שורה או שתיים', add: () => addEl(T('כתבו כאן את הטקסט שלכם', f.margin, f.h / 2 - 50, w, 100, Math.round(f.w * 0.035), { align: 'center' })) },
    { icon: <Heading2 {...ICON} />, name: 'כותרת משנה', sub: 'קטנה יותר, מתחת לכותרת', add: () => addEl(H('כותרת משנה', f.margin, f.h / 2 - 50, w, 100, Math.round(f.w * 0.055), { align: 'center', valign: 'middle' })) },
    { icon: <List {...ICON} />, name: 'רשימה', sub: 'שלוש שורות עם סימון', add: () => addEl(T('✓  נקודה ראשונה\n✓  נקודה שנייה\n✓  נקודה שלישית', f.margin, f.h / 2 - 110, w, 220, Math.round(f.w * 0.04), { lh: 1.7 })) },
    { icon: <Quote {...ICON} />, name: 'ציטוט', sub: 'משפט מודגש בגרדיאנט', add: () => addEl(H('"משפט אחד שלקוח אמר עליכם"', f.margin, f.h / 2 - 120, w, 240, Math.round(f.w * 0.07), { align: 'center', valign: 'middle', color: 'grad' })) },
    { icon: <MousePointerClick {...ICON} />, name: 'כפתור', sub: 'קריאה לפעולה בגרדיאנט המותג', add: () => addEl(B('דברו איתנו', f.w / 2 - 170, f.h / 2 - 45, 340, 90, { slot: undefined })) },
    { icon: <Code2 {...ICON} />, name: 'בלוק קוד', sub: 'חלון קוד צבוע בצבעי המותג', add: () => addEl({ type: 'code', text: CODE, x: f.margin, y: f.h / 2 - 190, w, h: 380, size: Math.round(w / 36) }) },
  ]
  return (
    <div className="space-y-2">
      {items.map((it) => (
        <button key={it.name} onClick={it.add} className="w-full flex items-center gap-3 rounded-2xl bg-white border border-neutral-200 p-3 text-start hover:border-[#a35cf2] transition">
          <span className="w-10 h-10 rounded-xl bg-[#f3f1fb] text-[#7c4ddb] flex items-center justify-center">{it.icon}</span>
          <span><span className="block text-sm font-medium">{it.name}</span><span className="block text-xs text-neutral-500">{it.sub}</span></span>
        </button>
      ))}
      <p className="text-xs text-neutral-400 pt-2">לחיצה כפולה על טקסט בעיצוב עורכת אותו במקום.</p>
    </div>
  )
}

export function PhotosPanel() {
  const d = useStore(current)
  const brand = useStore((s) => s.brand)
  const selIds = useStore((s) => s.selIds)
  const input = useRef<HTMLInputElement>(null)
  if (!d) return <Empty />
  const f = formatOf(d.formatId)
  const sel = selIds.length === 1 ? d.els.find((e) => e.id === selIds[0]) : undefined
  const [tab, setTab] = useState<'brand' | 'stock'>('brand')
  const place = (src: number | string, ratio = 1) => {
    if (sel?.type === 'image') return patchEl(sel.id, { src, px: undefined, py: undefined, zoom: undefined })
    const m = Math.round(Math.min(f.w, f.h) * 0.56)
    const w = ratio > 1 ? Math.round(m / ratio) : m, h = ratio > 1 ? m : Math.round(m * ratio)
    addEl({ type: 'image', src, shape: 'rect', radius: 28, x: Math.round((f.w - w) / 2), y: Math.round((f.h - h) / 2), w, h })
  }
  const tabBtn = (k: 'brand' | 'stock', name: string) => (
    <button onClick={() => setTab(k)} className={`flex-1 h-8 rounded-[10px] text-xs ${tab === k ? 'bg-white shadow-sm font-medium' : 'text-neutral-600'}`}>{name}</button>
  )
  return (
    <div>
      <div className="flex bg-black/5 rounded-xl p-0.5 mb-4">{tabBtn('brand', 'תמונות המותג')}{tabBtn('stock', 'מאגר חינמי')}</div>
      {sel?.type === 'image' && <p className="text-xs text-[#7c4ddb] mb-3">לחיצה על תמונה תחליף את התמונה שבחרתם.</p>}
      {tab === 'stock' ? <Stock onPick={place} /> : (
        <>
          <div className="grid grid-cols-2 gap-2">
            {brand.photos.map((p, i) => (
              <button key={i} onClick={() => place(i)} className="card-hover aspect-square rounded-xl overflow-hidden"><img src={p} alt="" className="w-full h-full object-cover" /></button>
            ))}
          </div>
          <SoftBtn className="w-full mt-4" onClick={() => input.current?.click()}><Upload {...ICON} />תמונה מהמחשב</SoftBtn>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={async (e) => { const files = Array.from(e.target.files ?? []); e.target.value = ''; for (const file of files) place(await fileToDataUrl(file)) }} />
          <p className="text-xs text-neutral-400 pt-3 leading-relaxed">אפשר גם לגרור תמונה מהמחשב ישר אל העיצוב, או להדביק עם Ctrl+V.</p>
        </>
      )}
    </div>
  )
}

const STOCK_MSG = { key: 'המפתח לא התקבל. בדקו שהעתקתם אותו במלואו.', limit: 'הגעתם למכסת החיפושים לשעה. נסו שוב בעוד כמה דקות.', network: 'אין חיבור למאגר. בדקו את האינטרנט ונסו שוב.' }
const IDEAS = ['משרד', 'טכנולוגיה', 'צוות', 'מחשב נייד', 'עיר', 'טבע', 'רקע מופשט', 'אוכל']

function Stock({ onPick }: { onPick: (src: string, ratio: number) => void }) {
  const [key, setK] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [q, setQ] = useState('')
  const [asked, setAsked] = useState('')
  const [page, setPage] = useState(1)
  const [photos, setPhotos] = useState<StockPhoto[]>([])
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<keyof typeof STOCK_MSG | null>(null)
  const [loadingId, setLoadingId] = useState<number | null>(null)
  const run = useRef(0)

  useEffect(() => { getKey().then(setK) }, [])
  useEffect(() => {
    if (!key) return
    const id = ++run.current
    setBusy(true); setErr(null)
    searchStock(key, asked, page)
      .then((r) => { if (id !== run.current) return; setPhotos((old) => (page === 1 ? r.photos : [...old, ...r.photos])); setMore(r.more) })
      .catch((e) => { if (id === run.current) setErr(e instanceof StockError ? e.kind : 'network') })
      .finally(() => { if (id === run.current) setBusy(false) })
  }, [key, asked, page])

  const search = (text: string) => { setQ(text); setAsked(text); setPage(1) }
  const saveKey = async () => { const k = draft.trim(); if (!k) return; await setKey(k); setPhotos([]); setPage(1); setK(k) }
  const forget = async () => { await setKey(''); setK(''); setDraft(''); setPhotos([]); setErr(null) }
  const pick = async (p: StockPhoto) => {
    if (loadingId) return
    setLoadingId(p.id)
    try { onPick(await fetchStock(p), p.ratio) } catch { toast('התמונה לא ירדה. נסו שוב') }
    setLoadingId(null)
  }

  if (key === null) return null
  if (!key) {
    return (
      <div className="rounded-2xl bg-white/70 border border-neutral-200 p-4 text-sm leading-relaxed">
        <div className="font-medium mb-1">מיליוני תמונות חינמיות מ-Pexels</div>
        <p className="text-xs text-neutral-500 mb-3">חופשיות לשימוש מסחרי, בלי קרדיט. צריך מפתח חינמי, פעם אחת:</p>
        <ol className="text-xs text-neutral-600 list-decimal ps-4 space-y-1 mb-3">
          <li>נרשמים בחינם ב-<a href="https://www.pexels.com/api/" target="_blank" rel="noreferrer" className="text-[#7c4ddb] underline">pexels.com/api</a></li>
          <li>לוחצים Your API Key ומעתיקים את המפתח</li>
          <li>מדביקים אותו כאן</li>
        </ol>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveKey() }} placeholder="המפתח שלכם" dir="ltr" className="w-full h-9 rounded-xl bg-white border border-neutral-200 px-2.5 text-xs outline-none focus:border-[#a35cf2] mb-2" />
        <button onClick={saveKey} disabled={!draft.trim()} className="grad w-full h-9 rounded-xl text-sm font-medium disabled:opacity-40">שמירה</button>
        <p className="text-[11px] text-neutral-400 mt-3">המפתח נשמר רק בדפדפן הזה ולא נשלח לשום מקום חוץ מ-Pexels.</p>
      </div>
    )
  }
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); search(q) }} className="flex items-center gap-2 h-9 rounded-xl bg-white border border-neutral-200 px-2.5 mb-2 focus-within:border-[#a35cf2]">
        <Search size={15} className="text-neutral-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש בעברית או באנגלית" className="flex-1 text-sm outline-none bg-transparent" />
      </form>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {IDEAS.map((t) => <button key={t} onClick={() => search(t)} className={`h-7 px-2.5 rounded-full text-[11px] ${asked === t ? 'grad' : 'bg-white border border-neutral-200 text-neutral-600 hover:border-neutral-300'}`}>{t}</button>)}
      </div>
      {err && (
        <div className="rounded-xl bg-white border border-neutral-200 p-3 text-xs text-neutral-700 mb-3">
          {STOCK_MSG[err]}
          {err === 'key' && <button onClick={forget} className="block mt-2 text-[#7c4ddb] underline">הזנת מפתח אחר</button>}
        </div>
      )}
      <div className="columns-2 gap-2">
        {photos.map((p) => (
          <button key={p.id} onClick={() => pick(p)} title={p.alt || `צילום: ${p.author}`} className="card-hover relative block w-full mb-2 break-inside-avoid rounded-xl overflow-hidden bg-neutral-200" style={{ aspectRatio: `${1 / p.ratio}` }}>
            <img src={p.thumb} alt={p.alt} loading="lazy" className="w-full h-full object-cover" />
            {loadingId === p.id && <span className="absolute inset-0 bg-white/70 flex items-center justify-center text-xs">מוריד...</span>}
          </button>
        ))}
      </div>
      {!busy && !err && !photos.length && <p className="text-xs text-neutral-500 py-4">לא נמצאו תמונות. נסו מילה אחרת, או באנגלית.</p>}
      {busy && <p className="text-xs text-neutral-400 py-3 text-center">טוען...</p>}
      {more && !busy && <SoftBtn className="w-full mt-1" onClick={() => setPage(page + 1)}>עוד תמונות</SoftBtn>}
      <p className="text-[11px] text-neutral-400 pt-3 flex justify-between">
        <a href="https://www.pexels.com" target="_blank" rel="noreferrer" className="underline">התמונות מ-Pexels</a>
        <button onClick={forget} className="underline">החלפת מפתח</button>
      </p>
    </div>
  )
}

function Empty() {
  return (
    <div className="text-sm text-neutral-500 leading-relaxed">
      כדי להוסיף טקסט, אלמנטים או תמונות צריך עיצוב פתוח.
      <SoftBtn className="mt-4 w-full" onClick={() => set({ panel: 'templates' })}>בחירת תבנית</SoftBtn>
    </div>
  )
}

// ───── elements ─────
type Raw = Omit<El, 'id'>
const SHAPE_LIST: [string, string, Partial<El>][] = [
  ['rect', 'ריבוע', { radius: 0 }], ['round', 'מעוגל', { radius: 48 }], ['circle', 'עיגול', { shape: 'circle' }],
  ['triangle', 'משולש', { shape: 'triangle' }], ['diamond', 'מעוין', { shape: 'diamond' }], ['pentagon', 'מחומש', { shape: 'pentagon' }],
  ['hexagon', 'משושה', { shape: 'hexagon' }], ['star', 'כוכב', { shape: 'star' }], ['arrow', 'חץ', { shape: 'arrow' }], ['bubble', 'בועת דיבור', { shape: 'bubble' }],
]
const FRAME_LIST: [NonNullable<El['shape']>, string][] = [['circle', 'עיגול'], ['arch', 'קשת'], ['hexagon', 'משושה'], ['star', 'כוכב'], ['diamond', 'מעוין'], ['browser', 'דפדפן'], ['phone', 'טלפון']]

function Sec({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mb-5"><Label>{title}</Label>{children}</section>
}
const tile = 'card-hover rounded-xl bg-white border border-neutral-200 hover:border-[#a35cf2] flex items-center justify-center transition'

export function ElementsPanel() {
  const d = useStore(current)
  const brand = useStore((s) => s.brand)
  const [q, setQ] = useState('')
  if (!d) return <Empty />
  const f = formatOf(d.formatId)
  const m = Math.min(f.w, f.h)
  const s = Math.round(m * 0.3)
  const cx = (w: number) => Math.round((f.w - w) / 2), cy = (h: number) => Math.round((f.h - h) / 2)
  const c = brand.colors
  const icons = Object.entries(ICONS).filter(([k, [, words]]) => !q.trim() || k.includes(q.trim().toLowerCase()) || words.includes(q.trim()))
  const line = (o: Partial<El>) => addEl({ type: 'line', x: cx(f.w * 0.5), y: cy(40), w: Math.round(f.w * 0.5), h: 40, stroke: 'text', strokeW: Math.max(4, Math.round(m * 0.006)), ...o })
  const grid = (cells: [number, number, number, number][]) => {
    const W = f.w - f.margin * 2, Hh = Math.round(Math.min(f.h - f.margin * 2, W * 0.75)), g = Math.round(m * 0.014)
    const y0 = cy(Hh)
    addEls(cells.map(([x, y, w, h], i): Raw => ({ type: 'image', src: i, shape: 'rect', radius: Math.round(m * 0.02), x: Math.round(f.margin + x * W + g / 2), y: Math.round(y0 + y * Hh + g / 2), w: Math.round(w * W - g), h: Math.round(h * Hh - g) })), true)
  }
  const GRIDS: [string, [number, number, number, number][]][] = [
    ['שתיים', [[0, 0, .5, 1], [.5, 0, .5, 1]]], ['שלוש', [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]]],
    ['ארבע', [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]]], ['אחת ושתיים', [[0, 0, .6, 1], [.6, 0, .4, .5], [.6, .5, .4, .5]]],
  ]
  const chart = (kind: NonNullable<El['chart']>) => addEl({ type: 'chart', chart: kind, x: f.margin, y: cy(Math.round(m * 0.5)), w: f.w - f.margin * 2, h: Math.round(m * 0.5), data: [{ label: 'ינואר', value: 24 }, { label: 'פברואר', value: 38 }, { label: 'מרץ', value: 31 }, { label: 'אפריל', value: 52 }] })
  return (
    <div>
      <Sec title="צורות">
        <div className="grid grid-cols-5 gap-2">
          {SHAPE_LIST.map(([k, name, o]) => (
            <button key={k} title={name} className={`${tile} aspect-square`} onClick={() => addEl(S(cx(k === 'arrow' ? s * 1.4 : s), cy(s), k === 'arrow' ? Math.round(s * 1.4) : s, s, 'primary', o))}>
              <span style={{ width: 26, height: 26, background: c.primary, borderRadius: o.shape === 'circle' ? '50%' : k === 'round' ? 7 : 0, clipPath: o.shape ? CLIP[o.shape] : undefined }} />
            </button>
          ))}
        </div>
      </Sec>
      <Sec title="קווים וחצים">
        <div className="grid grid-cols-4 gap-2">
          {([['קו', {}], ['מקווקו', { dashed: true }], ['חץ', { arrow: 'end' }], ['חץ כפול', { arrow: 'both' }]] as [string, Partial<El>][]).map(([name, o]) => (
            <button key={name} title={name} className={`${tile} h-11 px-2`} onClick={() => line(o)}>
              <svg width="44" height="14" viewBox="0 0 44 14" fill="none" stroke="#3f3f46" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="7" x2="41" y2="7" strokeDasharray={o.dashed ? '4 4' : undefined} />
                {o.arrow && <polyline points="9,2 3,7 9,12" />}{o.arrow === 'both' && <polyline points="35,2 41,7 35,12" />}
              </svg>
            </button>
          ))}
        </div>
      </Sec>
      <Sec title="מסגרות לתמונה">
        <div className="grid grid-cols-4 gap-2">
          {FRAME_LIST.map(([k, name]) => {
            const tall = k === 'phone' || k === 'arch', wide = k === 'browser'
            const w = wide ? Math.round(m * 0.7) : tall ? Math.round(m * (k === 'phone' ? 0.34 : 0.4)) : Math.round(m * 0.45)
            const h = wide ? Math.round(m * 0.48) : tall ? Math.round(m * (k === 'phone' ? 0.7 : 0.55)) : Math.round(m * 0.45)
            return <button key={k} className={`${tile} h-11 text-xs text-neutral-700`} onClick={() => addEl({ type: 'image', src: 0, shape: k, x: cx(w), y: cy(h), w, h })}>{name}</button>
          })}
        </div>
      </Sec>
      <Sec title="רשתות תמונות">
        <div className="grid grid-cols-4 gap-2">
          {GRIDS.map(([name, cells]) => (
            <button key={name} title={name} className={`${tile} h-14 p-2`} onClick={() => grid(cells)}>
              <span className="relative block w-full h-full">{cells.map(([x, y, w, h], i) => <i key={i} className="absolute rounded-[3px] bg-neutral-300" style={{ left: `calc(${x * 100}% + 1px)`, top: `calc(${y * 100}% + 1px)`, width: `calc(${w * 100}% - 2px)`, height: `calc(${h * 100}% - 2px)` }} />)}</span>
            </button>
          ))}
        </div>
      </Sec>
      <Sec title="טבלה, גרפים וקוד QR">
        <div className="grid grid-cols-3 gap-2">
          <button className={`${tile} h-11 text-xs`} onClick={() => addEl({ type: 'table', x: f.margin, y: cy(Math.round(m * 0.36)), w: f.w - f.margin * 2, h: Math.round(m * 0.36), size: Math.round(m * 0.03), rows: [['שירות', 'זמן', 'מחיר'], ['אתר תדמית', 'שבועיים', '₪4,900'], ['אוטומציה', 'שבוע', '₪2,400'], ['הטמעת AI', 'חודש', '₪9,800']] })}>טבלה</button>
          <button className={`${tile} h-11 text-xs`} onClick={() => chart('bar')}>גרף עמודות</button>
          <button className={`${tile} h-11 text-xs`} onClick={() => chart('line')}>גרף קו</button>
          <button className={`${tile} h-11 text-xs`} onClick={() => chart('pie')}>עוגה</button>
          <button className={`${tile} h-11 text-xs`} onClick={() => chart('donut')}>טבעת</button>
          <button className={`${tile} h-11 text-xs`} onClick={() => addEl({ type: 'qr', text: 'https://example.co.il', x: cx(s), y: cy(s), w: s, h: s, color: 'bg', fill: 'white' })}>קוד QR</button>
        </div>
      </Sec>
      <Sec title="אייקונים">
        <label className="flex items-center gap-2 h-9 rounded-xl bg-white border border-neutral-200 px-2.5 mb-2 focus-within:border-[#a35cf2]">
          <Search size={15} className="text-neutral-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש: טיל, לב, טלפון..." className="flex-1 text-sm outline-none bg-transparent" />
        </label>
        <div className="grid grid-cols-6 gap-1.5">
          {icons.map(([k, [I, words]]) => (
            <button key={k} title={words.split(' ')[0]} className={`${tile} aspect-square text-neutral-700`} onClick={() => addEl({ type: 'icon', icon: k, color: 'text', x: cx(Math.round(s * 0.6)), y: cy(Math.round(s * 0.6)), w: Math.round(s * 0.6), h: Math.round(s * 0.6) })}><I size={20} strokeWidth={1.75} /></button>
          ))}
        </div>
        {!icons.length && <p className="text-xs text-neutral-400 py-3">לא נמצא אייקון כזה. נסו מילה אחרת.</p>}
      </Sec>
    </div>
  )
}

// ───── layers ─────
const TYPE_NAME: Record<El['type'], string> = { text: 'טקסט', image: 'תמונה', shape: 'צורה', logo: 'לוגו', code: 'קוד', line: 'קו', icon: 'אייקון', table: 'טבלה', chart: 'גרף', qr: 'קוד QR' }

export function LayersPanel() {
  const d = useStore(current)
  const brand = useStore((s) => s.brand)
  const selIds = useStore((s) => s.selIds)
  if (!d) return <Empty />
  const list = [...d.els].reverse()
  if (!list.length) return <p className="text-sm text-neutral-500 leading-relaxed">העמוד ריק. הוסיפו טקסט, אלמנט או תמונה מהסרגל למטה.</p>
  const mini = 'w-7 h-7 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-black/5 disabled:opacity-25'
  return (
    <div className="space-y-1.5">
      {list.map((el, i) => {
        const on = selIds.includes(el.id)
        const name = el.type === 'text' ? (el.text ?? '').replaceAll('{name}', brand.name).replaceAll('{slogan}', brand.slogan).split('\n')[0] || 'טקסט' : TYPE_NAME[el.type]
        return (
          <div key={el.id} onClick={(e) => set({ selIds: e.shiftKey ? (on ? selIds.filter((x) => x !== el.id) : [...selIds, el.id]) : [el.id] })} className={`flex items-center gap-2 rounded-xl border p-1.5 ps-2.5 cursor-pointer transition ${on ? 'border-[#a35cf2] bg-[#f6f1fe]' : 'border-neutral-200 bg-white hover:border-neutral-300'} ${el.hidden ? 'opacity-50' : ''}`}>
            <span className="w-5 h-5 rounded-md shrink-0 border border-black/10" style={{ background: el.type === 'image' ? '#d4d4d8' : resolve(brand, el.fill ?? el.bg ?? el.color ?? el.stroke ?? 'card') }} />
            <span className="flex-1 min-w-0">
              <span className="block text-[13px] truncate">{name}</span>
              <span className="block text-[10px] text-neutral-400">{TYPE_NAME[el.type]}{el.group ? ' · בקבוצה' : ''}</span>
            </span>
            <span className="flex" onClick={(e) => e.stopPropagation()}>
              <button className={mini} title="שלב קדימה" disabled={i === 0} onClick={() => moveLayer(el.id, 1)}><ChevronUp size={15} /></button>
              <button className={mini} title="שלב אחורה" disabled={i === list.length - 1} onClick={() => moveLayer(el.id, -1)}><ChevronDown size={15} /></button>
              <button className={mini} title={el.hidden ? 'הצגה' : 'הסתרה'} onClick={() => patchEl(el.id, { hidden: el.hidden ? undefined : true })}>{el.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button>
              <button className={mini} title={el.locked ? 'שחרור נעילה' : 'נעילה'} onClick={() => patchEl(el.id, { locked: el.locked ? undefined : true })}>{el.locked ? <Lock size={15} /> : <LockOpen size={15} />}</button>
            </span>
          </div>
        )
      })}
      <p className="text-xs text-neutral-400 pt-2 leading-relaxed">השכבה העליונה ברשימה היא הקדמית בעיצוב. Shift ולחיצה בוחרים כמה שכבות.</p>
    </div>
  )
}
