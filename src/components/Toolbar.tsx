import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  AlignCenter, AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical,
  AlignHorizontalDistributeCenter, AlignLeft, AlignRight, AlignStartHorizontal, AlignStartVertical,
  AlignVerticalDistributeCenter, AppWindow, ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, Baseline, Blend, Bold,
  ChartColumn, ChartLine, ChartPie, Circle, Copy, Crop, Diamond, Donut, Eraser, FlipHorizontal2, FlipVertical2, Group,
  Hexagon, Italic, Lock, LockOpen, Minus, Move, Pentagon, Plus, RefreshCw, RotateCw, SlidersHorizontal, Smartphone,
  Sparkles, Square, Star, Trash2, Triangle, Underline, Ungroup, X,
} from 'lucide-react'
import type { Datum, Effect, El, Fx, ImgShape } from '../types'
import { fileToDataUrl } from '../lib/image'
import { removeBackground } from '../lib/bg'
import {
  alignSel, current, distributeSel, duplicateSel, groupSel, patchDesign, patchEl, patchSel, removeSel, reorderSel,
  snapshot, toast, ungroupSel, useStore,
} from '../store'
import { ICON, IconBtn, Sep, Swatches } from './ui'

const ArchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V11a7 7 0 0 1 14 0v10z" /></svg>
)

const EFFECTS: [Effect, string][] = [['none', 'ללא'], ['shadow', 'צל'], ['outline', 'קו מתאר'], ['neon', 'ניאון'], ['gradient', 'גרדיאנט']]
const FRAMES: [ImgShape, string, ReactNode][] = [
  ['rect', 'מלבן', <Square {...ICON} />], ['arch', 'קשת', <ArchIcon />], ['circle', 'עיגול', <Circle {...ICON} />],
  ['hexagon', 'משושה', <Hexagon {...ICON} />], ['star', 'כוכב', <Star {...ICON} />], ['diamond', 'מעוין', <Diamond {...ICON} />],
  ['triangle', 'משולש', <Triangle {...ICON} />], ['pentagon', 'מחומש', <Pentagon {...ICON} />],
  ['browser', 'חלון דפדפן', <AppWindow {...ICON} />], ['phone', 'טלפון', <Smartphone {...ICON} />],
]
const FILTERS: [string, Fx][] = [
  ['מקור', {}], ['שחור־לבן', { gray: 100, c: 110 }], ['ספיה', { sepia: 70, c: 95 }], ['חי', { s: 150, c: 110 }],
  ['רך', { c: 88, b: 108, s: 88 }], ['דרמטי', { c: 140, b: 92, s: 80 }], ['קריר', { hue: 190, s: 70 }], ['חמים', { sepia: 35, s: 125 }],
]
const CHARTS: [NonNullable<El['chart']>, string, ReactNode][] = [
  ['bar', 'עמודות', <ChartColumn {...ICON} />], ['line', 'קו', <ChartLine {...ICON} />], ['pie', 'עוגה', <ChartPie {...ICON} />], ['donut', 'טבעת', <Donut {...ICON} />],
]

function Slider({ label, value, min, max, step = 1, unit = '', onLive }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onLive: (v: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs text-neutral-600 whitespace-nowrap">
      <span className="w-14 shrink-0">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onPointerDown={() => snapshot()} onChange={(e) => onLive(+e.target.value)} className="w-28 accent-[#a35cf2]" />
      <span className="w-10 num text-neutral-500" dir="ltr">{Math.round(value * 100) / 100}{unit}</span>
    </label>
  )
}

function Seg<T extends string>({ items, value, onPick }: { items: [T, string][]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="flex bg-black/5 rounded-xl p-0.5">
      {items.map(([k, n]) => (
        <button key={k} onClick={() => onPick(k)} className={`h-8 px-2.5 rounded-[10px] text-xs whitespace-nowrap ${value === k ? 'bg-white shadow-sm font-medium' : 'text-neutral-600'}`}>{n}</button>
      ))}
    </div>
  )
}

const Tip = ({ children }: { children: ReactNode }) => <span className="text-xs text-neutral-500 px-2 whitespace-nowrap">{children}</span>

type Open = 'pos' | 'fx' | 'adjust' | 'spacing' | 'data' | 'opacity' | 'frame' | null

export function Toolbar({ sel, crop, onCrop }: { sel: El[]; crop: boolean; onCrop: (on: boolean) => void }) {
  const brand = useStore((s) => s.brand)
  const d = useStore(current)!
  const [open, setOpen] = useState<Open>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const first = sel[0] as El | undefined
  const key = sel.map((e) => e.id).join()
  useEffect(() => setOpen(null), [key])

  const type = first && sel.every((e) => e.type === first.type) ? first.type : null
  const up = (p: Partial<El>) => patchSel(p)
  const live = (p: Partial<El>) => patchSel(p, false)
  const custom = (prop: 'color' | 'fill' | 'stroke' | 'bg') => ({ begin: snapshot, live: (hex: string) => live({ [prop]: hex }) })
  const tog = (o: Open) => setOpen(open === o ? null : o)
  const locked = sel.length > 0 && sel.every((e) => e.locked)
  const grouped = sel.some((e) => e.group)

  const removeBg = async () => {
    if (!first || busy) return
    const src = typeof first.src === 'number' ? brand.photos[first.src % Math.max(1, brand.photos.length)] : first.src
    if (!src) return
    const id = first.id
    try {
      setBusy('טוען')
      const out = await removeBackground(src, (pct) => setBusy(pct < 100 ? `מוריד מודל ${pct}%` : 'מסיר רקע'))
      patchEl(id, { src: out })
      toast('הרקע הוסר. Ctrl+Z מחזיר אותו')
    } catch {
      toast('הסרת הרקע נכשלה. בדקו את החיבור לאינטרנט ונסו שוב')
    } finally {
      setBusy(null)
    }
  }

  const fx = first?.fx ?? {}
  const setFx = (p: Fx) => live({ fx: { ...fx, ...p } })
  const rows = first?.rows ?? []
  const data = first?.data ?? []
  const setData = (next: Datum[], history = true) => patchSel({ data: next }, history)

  let second: ReactNode = null
  if (open === 'pos') {
    second = (
      <>
        <Tip>{sel.length > 1 ? 'יישור בין האלמנטים' : 'יישור לדף'}</Tip>
        <IconBtn label="לשמאל" onClick={() => alignSel('left')}><AlignStartVertical {...ICON} /></IconBtn>
        <IconBtn label="מרכז אופקי" onClick={() => alignSel('center')}><AlignCenterVertical {...ICON} /></IconBtn>
        <IconBtn label="לימין" onClick={() => alignSel('right')}><AlignEndVertical {...ICON} /></IconBtn>
        <IconBtn label="למעלה" onClick={() => alignSel('top')}><AlignStartHorizontal {...ICON} /></IconBtn>
        <IconBtn label="מרכז אנכי" onClick={() => alignSel('middle')}><AlignCenterHorizontal {...ICON} /></IconBtn>
        <IconBtn label="למטה" onClick={() => alignSel('bottom')}><AlignEndHorizontal {...ICON} /></IconBtn>
        <Sep />
        <IconBtn label="ריווח שווה לרוחב (3 אלמנטים ומעלה)" disabled={sel.length < 3} onClick={() => distributeSel('x')}><AlignHorizontalDistributeCenter {...ICON} /></IconBtn>
        <IconBtn label="ריווח שווה לגובה (3 אלמנטים ומעלה)" disabled={sel.length < 3} onClick={() => distributeSel('y')}><AlignVerticalDistributeCenter {...ICON} /></IconBtn>
        <Sep />
        <IconBtn label="הבאה לחזית" onClick={() => reorderSel('front')}><ArrowUpToLine {...ICON} /></IconBtn>
        <IconBtn label="שלב אחד קדימה" onClick={() => reorderSel('up')}><ArrowUp {...ICON} /></IconBtn>
        <IconBtn label="שלב אחד אחורה" onClick={() => reorderSel('down')}><ArrowDown {...ICON} /></IconBtn>
        <IconBtn label="שליחה לרקע" onClick={() => reorderSel('back')}><ArrowDownToLine {...ICON} /></IconBtn>
        {first && sel.length === 1 && (
          <>
            <Sep />
            {(['x', 'y', 'w', 'h'] as const).map((k) => (
              <label key={k} className="flex items-center gap-1 text-[11px] text-neutral-500 uppercase num">
                {k}
                <input type="number" value={Math.round(first[k])} onChange={(e) => up({ [k]: Math.max(k === 'w' || k === 'h' ? 10 : -9999, +e.target.value || 0) })} className="w-16 h-8 rounded-lg bg-white border border-neutral-200 px-1.5 text-xs text-neutral-800 outline-none" dir="ltr" />
              </label>
            ))}
          </>
        )}
      </>
    )
  } else if (open === 'opacity' && first) {
    second = (
      <>
        <Slider label="שקיפות" value={Math.round((first.opacity ?? 1) * 100)} min={5} max={100} unit="%" onLive={(v) => live({ opacity: v >= 100 ? undefined : v / 100 })} />
        <Sep />
        <Slider label="סיבוב" value={first.rot ?? 0} min={-180} max={180} unit="°" onLive={(v) => live({ rot: v || undefined })} />
        <IconBtn label="איפוס סיבוב" onClick={() => up({ rot: undefined })}><RotateCw {...ICON} /></IconBtn>
        <Sep />
        <IconBtn label="צל" active={!!first.shadow} onClick={() => up({ shadow: first.shadow ? undefined : true })}><Blend {...ICON} />צל</IconBtn>
      </>
    )
  } else if (open === 'fx' && first) {
    second = <Seg items={EFFECTS} value={first.effect ?? 'none'} onPick={(k) => up({ effect: k })} />
  } else if (open === 'spacing' && first) {
    second = (
      <>
        <Slider label="ריווח אותיות" value={first.ls ?? 0} min={-4} max={30} step={0.5} onLive={(v) => live({ ls: v || undefined })} />
        <Slider label="גובה שורה" value={first.lh ?? (first.font === 'head' ? 1.1 : 1.32)} min={0.8} max={2.4} step={0.02} onLive={(v) => live({ lh: v })} />
        <Sep />
        <Seg items={[['top', 'למעלה'], ['middle', 'אמצע'], ['bottom', 'למטה']]} value={first.valign ?? 'top'} onPick={(k) => up({ valign: k })} />
        <Sep />
        <Tip>רקע לטקסט</Tip>
        <Swatches brand={brand} tokens={['grad', 'primary', 'secondary', 'card', 'white']} value={first.bg} onPick={(t) => up({ bg: first.bg === t ? undefined : t, radius: first.radius ?? 20 })} custom={custom('bg')} />
      </>
    )
  } else if (open === 'frame' && first) {
    second = (
      <>
        {FRAMES.map(([k, n, icon]) => <IconBtn key={k} label={n} active={(first.shape ?? 'rect') === k} onClick={() => up({ shape: k })}>{icon}</IconBtn>)}
        <Sep />
        <Slider label="פינות" value={first.radius ?? 0} min={0} max={Math.round(Math.min(first.w, first.h) / 2)} onLive={(v) => live({ radius: v })} />
        <Sep />
        <Tip>מסגרת</Tip>
        <Swatches brand={brand} tokens={['white', 'primary', 'secondary', 'text']} value={first.stroke} onPick={(t) => up({ stroke: first.stroke === t ? undefined : t })} custom={custom('stroke')} />
        {first.stroke && <Slider label="עובי" value={first.strokeW ?? 8} min={1} max={60} onLive={(v) => live({ strokeW: v })} />}
      </>
    )
  } else if (open === 'adjust' && first) {
    second = (
      <div className="flex flex-col gap-2 py-1">
        <div className="flex items-center gap-1 flex-wrap">
          {FILTERS.map(([n, v]) => <button key={n} onClick={() => up({ fx: Object.keys(v).length ? v : undefined })} className={`h-8 px-3 rounded-[10px] text-xs whitespace-nowrap ${JSON.stringify(first.fx ?? {}) === JSON.stringify(v) ? 'grad' : 'bg-black/5 text-neutral-700 hover:bg-black/10'}`}>{n}</button>)}
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <Slider label="בהירות" value={fx.b ?? 100} min={30} max={180} unit="%" onLive={(v) => setFx({ b: v })} />
          <Slider label="ניגודיות" value={fx.c ?? 100} min={30} max={180} unit="%" onLive={(v) => setFx({ c: v })} />
          <Slider label="רוויה" value={fx.s ?? 100} min={0} max={200} unit="%" onLive={(v) => setFx({ s: v })} />
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <Slider label="טשטוש" value={fx.blur ?? 0} min={0} max={40} onLive={(v) => setFx({ blur: v })} />
          <Slider label="גוון" value={fx.hue ?? 0} min={0} max={360} unit="°" onLive={(v) => setFx({ hue: v })} />
          <Slider label="כיסוי כהה" value={Math.round((first.veil ?? 0) * 100)} min={0} max={90} unit="%" onLive={(v) => live({ veil: v ? v / 100 : undefined })} />
        </div>
      </div>
    )
  } else if (open === 'data' && first) {
    second = (
      <div className="flex items-center gap-2 flex-wrap py-1">
        {data.map((row, i) => (
          <div key={i} className="flex items-center bg-white border border-neutral-200 rounded-xl h-9 ps-2 pe-1 gap-1">
            <input value={row.label} onChange={(e) => setData(data.map((r, k) => (k === i ? { ...r, label: e.target.value } : r)), false)} onFocus={() => snapshot()} className="w-20 text-xs outline-none bg-transparent" placeholder="שם" />
            <input type="number" value={row.value} onChange={(e) => setData(data.map((r, k) => (k === i ? { ...r, value: +e.target.value || 0 } : r)), false)} onFocus={() => snapshot()} className="w-14 text-xs outline-none bg-transparent num" dir="ltr" />
            <button title="הסרה" disabled={data.length < 2} onClick={() => setData(data.filter((_, k) => k !== i))} className="w-6 h-6 rounded-md flex items-center justify-center text-neutral-400 hover:bg-black/5 disabled:opacity-30"><X size={13} /></button>
          </div>
        ))}
        <IconBtn label="הוספת ערך" disabled={data.length >= 8} onClick={() => setData([...data, { label: `ערך ${data.length + 1}`, value: 10 }])}><Plus {...ICON} />ערך</IconBtn>
      </div>
    )
  }

  return (
    <>
      <div className="glass rounded-2xl h-12 px-2 flex items-center gap-1 max-w-full overflow-x-auto thin pop">
        {!first && (
          <>
            <Tip>רקע הדף</Tip>
            <Swatches brand={brand} tokens={['bg', 'card', 'soft', 'primary', 'secondary', 'accent', 'grad', 'white']} value={d.bg} onPick={(t) => patchDesign((x) => ({ ...x, bg: t }))} custom={{ begin: snapshot, live: (hex) => patchDesign((x) => ({ ...x, bg: hex }), false) }} />
            <button title="רקע שקוף (לייצוא PNG)" onClick={() => patchDesign((x) => ({ ...x, bg: 'transparent' }))} className={`w-6 h-6 rounded-full border border-black/10 checker ms-1.5 ${d.bg === 'transparent' ? 'ring-2 ring-offset-2 ring-[#a35cf2]' : ''}`} />
            <span className="text-xs text-neutral-400 px-3 whitespace-nowrap">לחצו על אלמנט כדי לערוך. Shift לבחירה מרובה, לחיצה ימנית לתפריט</span>
          </>
        )}
        {first && !type && <Tip>{sel.length} אלמנטים נבחרו</Tip>}
        {first && type === 'text' && (
          <>
            <Seg items={[['head', 'כותרת'], ['body', 'טקסט']]} value={first.font ?? 'body'} onPick={(k) => up({ font: k, weight: undefined })} />
            <Sep />
            <IconBtn label="הקטנת טקסט" onClick={() => patchSel((e) => ({ size: Math.max(10, (e.size ?? 40) - 4) }))}><Minus {...ICON} /></IconBtn>
            <input type="number" value={first.size ?? 40} onChange={(e) => up({ size: Math.max(8, Math.min(800, +e.target.value || 8)) })} className="w-12 h-8 text-center text-xs num bg-transparent rounded-lg outline-none hover:bg-black/5 focus:bg-white" dir="ltr" />
            <IconBtn label="הגדלת טקסט" onClick={() => patchSel((e) => ({ size: (e.size ?? 40) + 4 }))}><Plus {...ICON} /></IconBtn>
            <IconBtn label="מודגש" active={(first.weight ?? 400) >= 700} onClick={() => up({ weight: (first.weight ?? 400) >= 700 ? 400 : 700 })}><Bold {...ICON} /></IconBtn>
            <IconBtn label="נטוי" active={!!first.italic} onClick={() => up({ italic: first.italic ? undefined : true })}><Italic {...ICON} /></IconBtn>
            <IconBtn label="קו תחתון" active={!!first.underline} onClick={() => up({ underline: first.underline ? undefined : true })}><Underline {...ICON} /></IconBtn>
            <Sep />
            <IconBtn label="יישור לימין" active={(first.align ?? 'right') === 'right'} onClick={() => up({ align: 'right' })}><AlignRight {...ICON} /></IconBtn>
            <IconBtn label="מרכוז" active={first.align === 'center'} onClick={() => up({ align: 'center' })}><AlignCenter {...ICON} /></IconBtn>
            <IconBtn label="יישור לשמאל" active={first.align === 'left'} onClick={() => up({ align: 'left' })}><AlignLeft {...ICON} /></IconBtn>
            <IconBtn label="ריווח, גובה שורה ורקע" active={open === 'spacing'} onClick={() => tog('spacing')}><Baseline {...ICON} /></IconBtn>
            <Sep />
            <Swatches brand={brand} tokens={['text', 'primary', 'secondary', 'accent', 'muted', 'bg']} value={first.color ?? 'text'} onPick={(t) => up({ color: t })} custom={custom('color')} />
            <Sep />
            <IconBtn label="אפקטים" active={open === 'fx' || (!!first.effect && first.effect !== 'none')} onClick={() => tog('fx')}><Sparkles {...ICON} />אפקט</IconBtn>
          </>
        )}
        {first && type === 'shape' && (
          <>
            <Tip>מילוי</Tip>
            <Swatches brand={brand} tokens={['primary', 'secondary', 'accent', 'card', 'soft', 'bg', 'text', 'grad']} value={first.fill} onPick={(t) => up({ fill: first.fill === t ? undefined : t })} custom={custom('fill')} />
            <Sep />
            <Tip>קו מתאר</Tip>
            <Swatches brand={brand} tokens={['text', 'primary', 'secondary']} value={first.stroke} onPick={(t) => up({ stroke: first.stroke === t ? undefined : t, strokeW: first.strokeW ?? 6 })} custom={custom('stroke')} />
            {first.stroke && <input title="עובי הקו" type="range" min={1} max={40} value={first.strokeW ?? 6} onPointerDown={() => snapshot()} onChange={(e) => live({ strokeW: +e.target.value })} className="w-20 accent-[#a35cf2]" />}
            {first.stroke && <IconBtn label="קו מקווקו" active={!!first.dashed} onClick={() => up({ dashed: first.dashed ? undefined : true })}><Minus {...ICON} strokeDasharray="3 3" /></IconBtn>}
            {(!first.shape || first.shape === 'rect') && (
              <>
                <Sep />
                <Tip>פינות</Tip>
                <input type="range" min={0} max={Math.round(Math.min(first.w, first.h) / 2)} value={Math.min(first.radius ?? 0, Math.round(Math.min(first.w, first.h) / 2))} onPointerDown={() => snapshot()} onChange={(e) => live({ radius: +e.target.value })} className="w-24 accent-[#a35cf2]" />
              </>
            )}
          </>
        )}
        {first && type === 'image' && sel.length === 1 && (
          <>
            <IconBtn label="החלפת תמונה" onClick={() => file.current?.click()}><RefreshCw {...ICON} />החלפה</IconBtn>
            <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const fl = e.target.files?.[0]; e.target.value = ''; if (fl) up({ src: await fileToDataUrl(fl), px: undefined, py: undefined, zoom: undefined }) }} />
            <IconBtn label="חיתוך: גררו את התמונה בתוך המסגרת" active={crop} onClick={() => onCrop(!crop)}><Crop {...ICON} />חיתוך</IconBtn>
            {crop && <input title="זום" type="range" min={1} max={4} step={0.02} value={first.zoom ?? 1} onPointerDown={() => snapshot()} onChange={(e) => live({ zoom: +e.target.value })} className="w-24 accent-[#a35cf2]" />}
            <IconBtn label="מסגרת וצורה" active={open === 'frame'} onClick={() => tog('frame')}><Hexagon {...ICON} />מסגרת</IconBtn>
            <IconBtn label="פילטרים והתאמות" active={open === 'adjust' || !!first.fx} onClick={() => tog('adjust')}><SlidersHorizontal {...ICON} />עריכה</IconBtn>
            <IconBtn label="היפוך אופקי" active={!!first.flipX} onClick={() => up({ flipX: first.flipX ? undefined : true })}><FlipHorizontal2 {...ICON} /></IconBtn>
            <IconBtn label="היפוך אנכי" active={!!first.flipY} onClick={() => up({ flipY: first.flipY ? undefined : true })}><FlipVertical2 {...ICON} /></IconBtn>
            <IconBtn label="הסרת רקע" onClick={removeBg} disabled={!!busy} className="whitespace-nowrap"><Eraser {...ICON} /><span className="num">{busy ?? 'הסרת רקע'}</span></IconBtn>
          </>
        )}
        {first && type === 'image' && sel.length > 1 && <Tip>{sel.length} תמונות נבחרו</Tip>}
        {first && type === 'line' && (
          <>
            <Swatches brand={brand} tokens={['text', 'primary', 'secondary', 'accent', 'muted']} value={first.stroke ?? 'text'} onPick={(t) => up({ stroke: t })} custom={custom('stroke')} />
            <Sep />
            <Tip>עובי</Tip>
            <input type="range" min={1} max={40} value={first.strokeW ?? 6} onPointerDown={() => snapshot()} onChange={(e) => live({ strokeW: +e.target.value })} className="w-24 accent-[#a35cf2]" />
            <IconBtn label="קו מקווקו" active={!!first.dashed} onClick={() => up({ dashed: first.dashed ? undefined : true })}><Minus {...ICON} strokeDasharray="3 3" /></IconBtn>
            <Sep />
            <Seg items={[['none', 'קו'], ['end', 'חץ'], ['both', 'חץ כפול']]} value={first.arrow ?? 'none'} onPick={(k) => up({ arrow: k })} />
          </>
        )}
        {first && type === 'icon' && (
          <>
            <Swatches brand={brand} tokens={['text', 'primary', 'secondary', 'accent', 'muted', 'bg']} value={first.color ?? 'text'} onPick={(t) => up({ color: t })} custom={custom('color')} />
            <Sep />
            <Tip>עובי קו</Tip>
            <input type="range" min={0.75} max={3} step={0.25} value={first.strokeW ?? 1.75} onPointerDown={() => snapshot()} onChange={(e) => live({ strokeW: +e.target.value })} className="w-24 accent-[#a35cf2]" />
          </>
        )}
        {first && type === 'table' && sel.length === 1 && (
          <>
            <IconBtn label="הוספת שורה" onClick={() => up({ rows: [...rows, rows[0].map(() => '')], h: Math.round(first.h * (rows.length + 1) / rows.length) })}><Plus {...ICON} />שורה</IconBtn>
            <IconBtn label="הסרת שורה" disabled={rows.length < 2} onClick={() => up({ rows: rows.slice(0, -1), h: Math.round(first.h * (rows.length - 1) / rows.length) })}><Minus {...ICON} />שורה</IconBtn>
            <IconBtn label="הוספת עמודה" disabled={rows[0].length >= 8} onClick={() => up({ rows: rows.map((r) => [...r, '']) })}><Plus {...ICON} />עמודה</IconBtn>
            <IconBtn label="הסרת עמודה" disabled={rows[0].length < 2} onClick={() => up({ rows: rows.map((r) => r.slice(0, -1)) })}><Minus {...ICON} />עמודה</IconBtn>
            <Sep />
            <IconBtn label="שורת כותרת" active={first.header !== false} onClick={() => up({ header: first.header === false })}>כותרת</IconBtn>
            <Swatches brand={brand} tokens={['primary', 'secondary', 'accent', 'grad']} value={first.fill ?? 'primary'} onPick={(t) => up({ fill: t })} />
            <Sep />
            <IconBtn label="הקטנת טקסט" onClick={() => up({ size: Math.max(10, (first.size ?? 30) - 2) })}><Minus {...ICON} /></IconBtn>
            <span className="w-8 text-center text-xs num">{first.size ?? 30}</span>
            <IconBtn label="הגדלת טקסט" onClick={() => up({ size: (first.size ?? 30) + 2 })}><Plus {...ICON} /></IconBtn>
            <Tip>לחיצה כפולה לעריכת התאים</Tip>
          </>
        )}
        {first && type === 'chart' && sel.length === 1 && (
          <>
            {CHARTS.map(([k, n, icon]) => <IconBtn key={k} label={n} active={(first.chart ?? 'bar') === k} onClick={() => up({ chart: k })}>{icon}</IconBtn>)}
            <Sep />
            <IconBtn label="עריכת הנתונים" active={open === 'data'} onClick={() => tog('data')}><SlidersHorizontal {...ICON} />נתונים</IconBtn>
          </>
        )}
        {first && type === 'qr' && sel.length === 1 && (
          <>
            <Tip>קישור</Tip>
            <input value={first.text ?? ''} onFocus={() => snapshot()} onChange={(e) => live({ text: e.target.value })} placeholder="https://" dir="ltr" className="w-64 h-8 rounded-lg bg-white border border-neutral-200 px-2 text-xs outline-none focus:border-[#a35cf2]" />
            <Sep />
            <Swatches brand={brand} tokens={['bg', 'black', 'primary', 'secondary']} value={first.color ?? 'bg'} onPick={(t) => up({ color: t })} />
          </>
        )}
        {first && type === 'code' && (
          <>
            <IconBtn label="הקטנת קוד" onClick={() => up({ size: Math.max(10, (first.size ?? 26) - 2) })}><Minus {...ICON} /></IconBtn>
            <span className="w-9 text-center text-xs num">{first.size ?? 26}</span>
            <IconBtn label="הגדלת קוד" onClick={() => up({ size: (first.size ?? 26) + 2 })}><Plus {...ICON} /></IconBtn>
            <Tip>לחיצה כפולה לעריכת הקוד</Tip>
          </>
        )}
        {first && type === 'logo' && <Tip>הלוגו מתעדכן מפאנל המותג</Tip>}
        {first && (
          <>
            <Sep />
            <IconBtn label="מיקום, יישור וסדר שכבות" active={open === 'pos'} onClick={() => tog('pos')}><Move {...ICON} />מיקום</IconBtn>
            <IconBtn label="שקיפות, סיבוב וצל" active={open === 'opacity'} onClick={() => tog('opacity')}><Blend {...ICON} /></IconBtn>
            {(sel.length > 1 || grouped) && (grouped
              ? <IconBtn label="פירוק קבוצה (Ctrl Shift G)" onClick={ungroupSel}><Ungroup {...ICON} /></IconBtn>
              : <IconBtn label="קיבוץ (Ctrl G)" onClick={groupSel}><Group {...ICON} /></IconBtn>)}
            <IconBtn label={locked ? 'שחרור נעילה' : 'נעילה'} active={locked} onClick={() => up({ locked: locked ? undefined : true })}>{locked ? <Lock {...ICON} /> : <LockOpen {...ICON} />}</IconBtn>
            <IconBtn label="שכפול (Ctrl D)" onClick={() => duplicateSel()}><Copy {...ICON} /></IconBtn>
            <IconBtn label="מחיקה" onClick={removeSel}><Trash2 {...ICON} /></IconBtn>
          </>
        )}
      </div>
      {second && (
        <div className="absolute top-[54px] left-1/2 -translate-x-1/2 max-w-[calc(100%-32px)] glass rounded-2xl min-h-12 px-3 py-1.5 flex items-center gap-1 pop overflow-x-auto thin z-30">
          {second}
        </div>
      )}
    </>
  )
}
