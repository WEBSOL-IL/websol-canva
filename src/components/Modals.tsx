import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Bookmark, Download, Heart, MessageCircle, Send, Wand2 } from 'lucide-react'
import type { Brand, Design } from '../types'
import { FORMATS, formatOf } from '../lib/formats'
import { downloadZip, exportDesign } from '../lib/export'
import { CASE_SAMPLE, DAYS, WEEK_SAMPLE, caseStudy, weekPosts, type CaseFields } from '../lib/generators'
import { resize } from '../lib/templates'
import { allPages, current, openDesign, pageDesigns, set, toast, useStore } from '../store'
import { DesignView, Thumb } from './DesignView'
import { GradBtn, ICON, Label, Modal } from './ui'

const close = () => set({ modal: null })

function ZipBtn({ items, name, label }: { items: { design: Design; name?: string }[]; name: string; label: string }) {
  const brand = useStore((s) => s.brand)
  const [n, setN] = useState<number | null>(null)
  const go = async () => {
    setN(0)
    try { await downloadZip(items, brand, name, setN) } catch { toast('ההורדה נכשלה, נסו שוב') }
    setN(null)
  }
  return <GradBtn onClick={go} disabled={n !== null}><Download {...ICON} /><span className="num">{n === null ? label : `מכין ${n} מתוך ${items.length}`}</span></GradBtn>
}

function Grid({ items, height = 200 }: { items: { design: Design; label: string; sub?: string }[]; height?: number }) {
  const brand = useStore((s) => s.brand)
  return (
    <div className="flex flex-wrap gap-5 items-end">
      {items.map(({ design, label, sub }) => (
        <button key={design.id} onClick={() => openDesign(design)} className="card-hover text-start" title="פתיחה בעורך">
          <Thumb design={design} brand={brand} height={height} width={height * 1.9} className="rounded-xl shadow-[0_8px_22px_rgba(24,24,48,.16)]" />
          <div className="text-xs font-medium mt-2">{label}</div>
          {sub && <div className="text-[11px] text-neutral-400 num" dir="ltr" style={{ textAlign: 'right' }}>{sub}</div>}
        </button>
      ))}
    </div>
  )
}

export function SizesModal() {
  const d = useStore(current)!
  const brand = useStore((s) => s.brand)
  const all = useMemo(() => FORMATS.map((f) => resize(d, f.id)), [d.id]) // eslint-disable-line
  return (
    <Modal wide title="כל הגדלים" sub="אותו עיצוב, עם אותם טקסטים ותמונות, בכל פורמט. לחיצה פותחת בעורך." onClose={close}>
      <div className="flex justify-end mb-5"><ZipBtn items={all.map((x) => ({ design: x }))} name={`${brand.name}-${d.name}-כל-הגדלים`} label="הורדת הכל כ-ZIP" /></div>
      <Grid items={all.map((x) => { const f = formatOf(x.formatId); return { design: x, label: f.name, sub: `${f.w}×${f.h}` } })} height={190} />
    </Modal>
  )
}

function Cover({ d, brand, w, h }: { d: Design; brand: Brand; w: number; h: number }) {
  const f = formatOf(d.formatId)
  const s = Math.max(w / f.w, h / f.h)
  return (
    <div style={{ width: w, height: h, overflow: 'hidden', position: 'relative' }}>
      <DesignView design={d} brand={brand} scale={s} style={{ position: 'absolute', left: (w - f.w * s) / 2, top: (h - f.h * s) / 2 }} />
    </div>
  )
}

const Avatar = ({ brand, size = 28 }: { brand: Brand; size?: number }) => (
  <span className="rounded-full flex items-center justify-center shrink-0 overflow-hidden" style={{ width: size, height: size, background: brand.colors.bg, padding: size * 0.18 }}>
    {brand.logo && <img src={brand.logo} alt="" className="w-full h-full object-contain" />}
  </span>
)

export function PhoneModal() {
  const d = useStore(current)!
  const brand = useStore((s) => s.brand)
  const f = formatOf(d.formatId)
  const tabs = ['פיד אינסטגרם', 'סטורי', 'וואטסאפ', 'יוטיוב']
  const start = d.formatId === 'story' || d.formatId === 'reels' ? 1 : f.platform === 'וואטסאפ' ? 2 : d.formatId === 'youtube' ? 3 : 0
  const [tab, setTab] = useState(start)
  const W = 300, Hh = 620
  const handle = brand.name.toLowerCase().replace(/\s+/g, '')
  let screen: ReactNode
  if (tab === 0) {
    const h = Math.min(f.h / f.w, 1.25) * W
    screen = (
      <div className="bg-white h-full text-[12px]">
        <div className="h-11 flex items-center justify-center font-semibold border-b border-black/5">פוסטים</div>
        <div className="flex items-center gap-2 px-3 py-2"><Avatar brand={brand} /><b dir="ltr">{handle}</b></div>
        <Cover d={d} brand={brand} w={W} h={h} />
        <div className="flex items-center gap-3 px-3 py-2.5"><Heart size={20} /><MessageCircle size={20} /><Send size={20} /><span className="flex-1" /><Bookmark size={20} /></div>
        <div className="px-3 leading-relaxed"><b dir="ltr">{handle}</b> {d.name} · {brand.slogan}</div>
      </div>
    )
  } else if (tab === 1) {
    screen = (
      <div className="relative h-full bg-black">
        <Cover d={d} brand={brand} w={W} h={Hh} />
        <div className="absolute top-3 inset-x-3 h-0.5 rounded bg-white/40"><i className="block h-full w-1/3 bg-white rounded" /></div>
        <div className="absolute top-6 inset-x-3 flex items-center gap-2 text-white text-[12px]"><Avatar brand={brand} /><b dir="ltr">{handle}</b><span className="opacity-70">לפני שעתיים</span></div>
        <div className="absolute bottom-4 inset-x-3 flex items-center gap-3 text-white"><span className="flex-1 h-9 rounded-full border border-white/70 text-[12px] flex items-center px-4">שליחת הודעה</span><Heart size={20} /><Send size={20} /></div>
      </div>
    )
  } else if (tab === 2) {
    const bw = 220
    screen = (
      <div className="h-full flex flex-col" style={{ background: '#efe7dd' }}>
        <div className="h-14 flex items-center gap-2 px-3 text-white text-[13px]" style={{ background: '#008069' }}><Avatar brand={brand} size={32} /><b>{brand.name}</b></div>
        <div className="p-3 flex-1">
          <div className="rounded-xl p-1 shadow-sm" style={{ background: '#d9fdd3', width: bw + 8 }}>
            <div className="rounded-lg overflow-hidden"><Cover d={d} brand={brand} w={bw} h={Math.min(f.h / f.w, 1.35) * bw} /></div>
            <div className="text-[12px] px-1.5 pt-1.5">{d.name}</div>
            <div className="text-[10px] text-neutral-500 px-1.5 pb-0.5 num" dir="ltr">09:41 ✓✓</div>
          </div>
        </div>
        <div className="m-2 h-10 rounded-full bg-white flex items-center px-4 text-[12px] text-neutral-400">הודעה</div>
      </div>
    )
  } else {
    screen = (
      <div className="bg-white h-full text-[12px]">
        <div className="h-11 flex items-center px-3 font-semibold text-[14px]" dir="ltr"><span className="w-6 h-4 rounded bg-red-600 me-1.5" />YouTube</div>
        <div className="relative"><Cover d={d} brand={brand} w={W} h={(W * 9) / 16} /><span className="absolute bottom-1.5 left-1.5 bg-black/80 text-white text-[10px] rounded px-1 num">12:48</span></div>
        <div className="flex gap-2 p-3"><Avatar brand={brand} size={32} /><div><div className="font-medium text-[13px] leading-snug">{d.name}</div><div className="text-neutral-500 mt-0.5 num">{brand.name} · 1.2K צפיות · לפני יומיים</div></div></div>
        {[0, 1].map((i) => <div key={i} className="px-3 pb-3"><div className="rounded-lg bg-neutral-100" style={{ height: 120 }} /><div className="h-2.5 w-40 bg-neutral-100 rounded mt-2" /></div>)}
      </div>
    )
  }
  return (
    <Modal title="בטלפון" sub="כך העיצוב ייראה אצל מי שמקבל אותו." onClose={close}>
      <div className="flex flex-col items-center gap-5">
        <div className="flex bg-black/5 rounded-xl p-0.5">
          {tabs.map((t, i) => <button key={t} onClick={() => setTab(i)} className={`h-8 px-4 rounded-[10px] text-xs ${tab === i ? 'bg-white shadow-sm font-medium' : 'text-neutral-600'}`}>{t}</button>)}
        </div>
        <div className="rounded-[46px] bg-[#16151d] p-2.5 shadow-[0_30px_70px_rgba(24,24,48,.3)] relative">
          <div className="rounded-[36px] overflow-hidden" style={{ width: W, height: Hh }}>{screen}</div>
          <span className="absolute top-4 left-1/2 -translate-x-1/2 w-24 h-6 rounded-full bg-[#16151d]" />
        </div>
      </div>
    </Modal>
  )
}

export function WeekModal() {
  const brand = useStore((s) => s.brand)
  const [text, setText] = useState(WEEK_SAMPLE)
  const [posts, setPosts] = useState<Design[] | null>(null)
  const make = () => setPosts(weekPosts(text.split('\n').map((l) => l.trim()).filter(Boolean)))
  return (
    <Modal wide title={<>שבוע <span className="grad-text">בלחיצה</span></>} sub="7 שורות, שורה לכל יום. מקבלים 7 פוסטים לאינסטגרם במותג שלכם, כל יום בעיצוב אחר." onClose={close}>
      <div className="grid grid-cols-[340px_1fr] gap-7">
        <div>
          <Label>שורה לכל יום, מראשון עד שבת</Label>
          <textarea className="field leading-8 resize-none" rows={8} value={text} onChange={(e) => setText(e.target.value)} />
          <GradBtn className="w-full mt-3" onClick={make}><Wand2 {...ICON} />{posts ? 'יצירה מחדש' : 'יצירת השבוע'}</GradBtn>
          {posts && <div className="mt-3 flex justify-center"><ZipBtn items={posts.map((p, i) => ({ design: p, name: `${i + 1}-${DAYS[i]}.png` }))} name={`${brand.name}-שבוע`} label="הורדת השבוע כ-ZIP" /></div>}
        </div>
        <div>
          {posts
            ? <Grid items={posts.map((p, i) => ({ design: p, label: `יום ${DAYS[i]}` }))} height={168} />
            : (
              <div className="grid grid-cols-4 gap-4">
                {DAYS.map((d, i) => (
                  <div key={d} className="aspect-square rounded-xl bg-white border border-neutral-200 flex flex-col items-center justify-center text-neutral-400">
                    <span className="text-2xl font-semibold grad-text num">{i + 1}</span><span className="text-xs mt-1">יום {d}</span>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>
    </Modal>
  )
}

export function CaseModal() {
  const brand = useStore((s) => s.brand)
  const [c, setC] = useState<CaseFields>(CASE_SAMPLE)
  const [slides, setSlides] = useState<Design[] | null>(null)
  const field = (k: keyof CaseFields, label: string, rows = 1) => (
    <div>
      <Label>{label}</Label>
      {rows > 1
        ? <textarea className="field resize-none" rows={rows} value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} />
        : <input className="field" value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} />}
    </div>
  )
  return (
    <Modal wide title={<>קייס סטאדי <span className="grad-text">בלחיצה</span></>} sub="ממלאים חמישה שדות על פרויקט שסיימתם, ומקבלים קרוסלה של 5 שקופיות: פתיחה, אתגר, פתרון, תוצאה וקריאה לפעולה." onClose={close}>
      <div className="grid grid-cols-[340px_1fr] gap-7">
        <div className="space-y-3">
          {field('client', 'הלקוח')}
          {field('built', 'מה בניתם, במשפט אחד')}
          {field('challenge', 'האתגר', 3)}
          {field('solution', 'הפתרון', 3)}
          <div className="grid grid-cols-[100px_1fr] gap-2">{field('number', 'המספר')}{field('numberLabel', 'מה הוא אומר')}</div>
          {field('quote', 'משפט מהלקוח', 2)}
          <GradBtn className="w-full" onClick={() => setSlides(caseStudy(c))}><Wand2 {...ICON} />{slides ? 'יצירה מחדש' : 'יצירת הקרוסלה'}</GradBtn>
          {slides && <div className="flex justify-center"><ZipBtn items={slides.map((p, i) => ({ design: p, name: `${i + 1}-case-study.png` }))} name={`${brand.name}-קייס-סטאדי`} label="הורדת הקרוסלה כ-ZIP" /></div>}
        </div>
        <div>
          {slides
            ? <Grid items={slides.map((p, i) => ({ design: p, label: `שקופית ${i + 1}` }))} height={250} />
            : (
              <div className="grid grid-cols-5 gap-3">
                {['פתיחה', 'האתגר', 'הפתרון', 'התוצאה', 'קריאה לפעולה'].map((n, i) => (
                  <div key={n} className="aspect-[4/5] rounded-xl bg-white border border-neutral-200 flex flex-col items-center justify-center text-neutral-400">
                    <span className="text-2xl font-semibold grad-text num">{i + 1}</span><span className="text-xs mt-1">{n}</span>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>
    </Modal>
  )
}

export function ExportModal() {
  const d = useStore(current)!
  const brand = useStore((s) => s.brand)
  const n = allPages(d).length
  const [format, setFormat] = useState<'png' | 'jpg' | 'pdf'>('png')
  const [scale, setScale] = useState(1)
  const [transparent, setTransparent] = useState(d.bg === 'transparent')
  const [all, setAll] = useState(true)
  const [busy, setBusy] = useState<number | null>(null)
  const f = formatOf(d.formatId)
  const pages = all ? pageDesigns(d) : [pageDesigns(d)[d.pageIndex ?? 0]]
  const go = async () => {
    setBusy(0)
    try {
      await exportDesign(pages, d, brand, { format, scale, transparent: format === 'png' && transparent }, setBusy)
      toast(pages.length > 1 && format !== 'pdf' ? 'קובץ ZIP ירד למחשב' : 'הקובץ ירד למחשב')
      close()
    } catch {
      toast('ההורדה נכשלה, נסו שוב')
    }
    setBusy(null)
  }
  const opt = (on: boolean) => `rounded-2xl border p-3 text-start transition ${on ? 'border-[#a35cf2] bg-[#f6f1fe]' : 'border-neutral-200 bg-white hover:border-neutral-300'}`
  const FORMATS_: ['png' | 'jpg' | 'pdf', string, string][] = [
    ['png', 'PNG', 'איכות מלאה, תומך ברקע שקוף'], ['jpg', 'JPG', 'קובץ קל, טוב לתמונות'], ['pdf', 'PDF', 'להדפסה ולשליחה, כל העמודים בקובץ אחד'],
  ]
  return (
    <Modal title="הורדה" sub={`${d.name} · ${f.name}`} onClose={close}>
      <Label>סוג הקובץ</Label>
      <div className="grid grid-cols-3 gap-3 mb-5">
        {FORMATS_.map(([k, name, sub]) => (
          <button key={k} onClick={() => setFormat(k)} className={opt(format === k)}>
            <span className="block text-sm font-semibold num">{name}</span>
            <span className="block text-xs text-neutral-500 mt-0.5">{sub}</span>
          </button>
        ))}
      </div>
      <Label>גודל</Label>
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[1, 2, 3].map((k) => (
          <button key={k} onClick={() => setScale(k)} className={opt(scale === k)}>
            <span className="block text-sm font-semibold num">×{k}</span>
            <span className="block text-xs text-neutral-500 mt-0.5 num" dir="ltr" style={{ textAlign: 'right' }}>{f.w * k}×{f.h * k}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-6 text-sm">
        {format === 'png' && (
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} className="w-4 h-4 accent-[#a35cf2]" />רקע שקוף</label>
        )}
        {n > 1 && (
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="w-4 h-4 accent-[#a35cf2]" /><span className="num">כל {n} העמודים{format !== 'pdf' ? ' (כקובץ ZIP)' : ''}</span></label>
        )}
      </div>
      <div className="flex justify-end">
        <GradBtn onClick={go} disabled={busy !== null}><Download {...ICON} /><span className="num">{busy === null ? 'הורדה' : `מכין ${busy} מתוך ${pages.length}`}</span></GradBtn>
      </div>
    </Modal>
  )
}

const KEYS: [string, [string, string][]][] = [
  ['עריכה', [['Ctrl Z', 'ביטול'], ['Ctrl Shift Z', 'ביצוע מחדש'], ['Ctrl C / X / V', 'העתקה, גזירה, הדבקה'], ['Ctrl D', 'שכפול'], ['Alt + גרירה', 'גרירת עותק'], ['Delete', 'מחיקה'], ['Ctrl A', 'בחירת הכל']]],
  ['סידור', [['Shift + לחיצה', 'בחירה מרובה'], ['Ctrl G', 'קיבוץ'], ['Ctrl Shift G', 'פירוק קבוצה'], ['Ctrl ] / [', 'שלב קדימה / אחורה'], ['Ctrl Alt ] / [', 'לחזית / לרקע'], ['Alt Shift L', 'נעילה'], ['חיצים', 'הזזה בפיקסל (Shift: עשרה)']]],
  ['הוספה ותצוגה', [['T', 'כותרת'], ['R', 'מלבן'], ['C', 'עיגול'], ['L', 'קו'], ['Ctrl + / -', 'זום'], ['Ctrl 0', 'התאמה למסך'], ['Shift R', 'סרגלים וקווי עזר']]],
]

export function KeysModal() {
  return (
    <Modal title="קיצורי מקלדת" sub="מקשי ההוספה (T, R, C, L) פועלים כשלא נבחר אלמנט." onClose={close}>
      <div className="grid grid-cols-3 gap-6">
        {KEYS.map(([title, rows]) => (
          <div key={title}>
            <Label>{title}</Label>
            {rows.map(([k, name]) => (
              <div key={k} className="flex items-center justify-between gap-2 py-1.5 border-b border-black/5 text-[13px]">
                <span>{name}</span><kbd className="text-[11px] num text-neutral-500 bg-white border border-neutral-200 rounded-md px-1.5 py-0.5 whitespace-nowrap" dir="ltr">{k}</kbd>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Modal>
  )
}
