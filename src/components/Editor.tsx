import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent as RPE } from 'react'
import {
  AlignCenter, AlignLeft, AlignRight, AppWindow, Bold, BringToFront, Circle, Copy, Eraser, Minus, Plus,
  RefreshCw, SendToBack, Smartphone, Sparkles, Square, Trash2, Maximize,
} from 'lucide-react'
import type { Effect, El, ImgShape } from '../types'
import { formatOf } from '../lib/formats'
import { fileToDataUrl } from '../lib/image'
import { removeBackground } from '../lib/bg'
import {
  current, duplicateEl, patchDesign, patchEl, redo, removeEl, reorder, set, snapshot, toast, undo, useStore,
} from '../store'
import { DesignView, fillText } from './DesignView'
import { ICON, IconBtn, Sep, Swatches } from './ui'

type Handle = 'tl' | 'tr' | 'bl' | 'br' | 'l' | 'r'
const PINK = '#ff3d9a'

export function Editor() {
  const d = useStore(current)!
  const brand = useStore((s) => s.brand)
  const selId = useStore((s) => s.selId)
  const panel = useStore((s) => s.panel)
  const f = formatOf(d.formatId)
  const area = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 900, h: 600 })
  const [zoom, setZoom] = useState(1)
  const [guides, setGuides] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] })
  const [editingId, setEditingId] = useState<string | null>(null)

  useLayoutEffect(() => {
    const n = area.current!
    const ro = new ResizeObserver(() => setBox({ w: n.clientWidth, h: n.clientHeight }))
    ro.observe(n)
    return () => ro.disconnect()
  }, [])
  useEffect(() => { setZoom(1); setEditingId(null) }, [d.id])

  const fit = Math.max(0.05, Math.min((box.w - 96) / f.w, (box.h - 48) / f.h))
  const scale = fit * zoom
  const sel = d.els.find((e) => e.id === selId) ?? null

  const drag = (el: El, e: RPE, mode: 'move' | Handle) => {
    const sx = e.clientX, sy = e.clientY
    let moved = false
    const others = current()!.els.filter((o) => o.id !== el.id)
    const xs = [0, f.w / 2, f.w, ...others.flatMap((o) => [o.x, o.x + o.w / 2, o.x + o.w])]
    const ys = [0, f.h / 2, f.h, ...others.flatMap((o) => [o.y, o.y + o.h / 2, o.y + o.h])]
    const snap = (v: number, size: number, lines: number[]) => {
      const th = 7 / scale
      let best = th, out = v, line: number | null = null
      for (const off of [0, size / 2, size]) for (const l of lines) {
        const diff = l - (v + off)
        if (Math.abs(diff) < best) { best = Math.abs(diff); out = v + diff; line = l }
      }
      return [out, line] as const
    }
    const move = (ev: PointerEvent) => {
      if (!moved) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 3) return
        moved = true
        snapshot()
      }
      const dx = (ev.clientX - sx) / scale, dy = (ev.clientY - sy) / scale
      if (mode === 'move') {
        const [x, gx] = snap(el.x + dx, el.w, xs)
        const [y, gy] = snap(el.y + dy, el.h, ys)
        setGuides({ x: gx === null ? [] : [gx], y: gy === null ? [] : [gy] })
        patchEl(el.id, { x: Math.round(x), y: Math.round(y) }, false)
        return
      }
      const left = mode === 'tl' || mode === 'bl' || mode === 'l'
      const top = mode === 'tl' || mode === 'tr'
      if (mode === 'l' || mode === 'r') {
        const w = Math.max(24, el.w + (left ? -dx : dx))
        patchEl(el.id, { w: Math.round(w), x: Math.round(left ? el.x + el.w - w : el.x) }, false)
        return
      }
      const keep = el.type === 'text' || el.type === 'logo' || el.type === 'code' || el.shape === 'circle' || el.shape === 'phone' || ev.shiftKey
      let w = Math.max(24, el.w + (left ? -dx : dx))
      let h = Math.max(24, el.h + (top ? -dy : dy))
      const p: Partial<El> = {}
      if (keep) {
        const k = w / el.w
        h = el.h * k
        if (el.size) p.size = Math.max(8, Math.round(el.size * k))
      }
      p.w = Math.round(w); p.h = Math.round(h)
      p.x = Math.round(left ? el.x + el.w - w : el.x)
      p.y = Math.round(top ? el.y + el.h - h : el.y)
      patchEl(el.id, p, false)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setGuides({ x: [], y: [] })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const onElDown = (el: El, e: RPE) => {
    if (editingId === el.id) return
    if (editingId) (document.activeElement as HTMLElement | null)?.blur()
    e.preventDefault()
    set({ selId: el.id })
    drag(el, e, 'move')
  }
  const onElDouble = (el: El) => {
    if (el.type !== 'text' && el.type !== 'code') return
    if (el.type === 'text') {
      const full = fillText(el.text ?? '', brand)
      if (full !== el.text) patchEl(el.id, { text: full }, false)
    }
    setEditingId(el.id)
  }
  const onCommit = (el: El, text: string) => {
    setEditingId(null)
    if (!text.trim()) return removeEl(el.id)
    if (text !== el.text) patchEl(el.id, { text })
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
      const mod = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return }
      if (mod && k === 'y') { e.preventDefault(); redo(); return }
      const id = current() && (document.querySelector('[data-sel]') as HTMLElement | null)?.dataset.sel
      if (!id) return
      const el = current()!.els.find((x) => x.id === id)
      if (!el) return
      if (mod && k === 'd') { e.preventDefault(); duplicateEl(id) }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeEl(id) }
      else if (e.key === 'Escape') set({ selId: null })
      else if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        const s = e.shiftKey ? 10 : 1
        patchEl(id, { x: el.x + (e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0), y: el.y + (e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0) })
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  const handles: [Handle, number, number, string][] = sel
    ? [['tl', 0, 0, 'nwse-resize'], ['tr', 1, 0, 'nesw-resize'], ['bl', 0, 1, 'nesw-resize'], ['br', 1, 1, 'nwse-resize'], ['l', 0, 0.5, 'ew-resize'], ['r', 1, 0.5, 'ew-resize']]
    : []

  return (
    <div className="fixed inset-0 pt-[88px] pb-[112px] flex flex-col" style={{ paddingInlineStart: panel ? 372 : 0 }}>
      <div className="h-14 shrink-0 flex items-center justify-center px-4 relative z-20">
        <Toolbar sel={sel} />
      </div>
      <div ref={area} className="flex-1 min-h-0 overflow-auto thin flex" onPointerDown={(e) => { if (e.target === e.currentTarget) set({ selId: null }) }}>
        <div className="relative m-auto shrink-0" style={{ width: f.w * scale, height: f.h * scale }}>
          <DesignView
            design={d} brand={brand} scale={scale} editingId={editingId}
            onElDown={onElDown} onElDouble={onElDouble} onCommit={onCommit} onBgDown={() => set({ selId: null })}
            className="rounded-[6px] shadow-[0_24px_70px_rgba(24,24,48,.2)]"
          />
          <div className="absolute inset-0 pointer-events-none" dir="ltr">
            {guides.x.map((x) => <i key={'x' + x} className="absolute top-0 bottom-0 w-px" style={{ left: x * scale, background: PINK }} />)}
            {guides.y.map((y) => <i key={'y' + y} className="absolute left-0 right-0 h-px" style={{ top: y * scale, background: PINK }} />)}
            {sel && (
              <div data-sel={sel.id} className="absolute" style={{ left: sel.x * scale, top: sel.y * scale, width: sel.w * scale, height: sel.h * scale, outline: '1.5px solid #a35cf2', outlineOffset: 1 }}>
                {editingId !== sel.id && handles.map(([h, hx, hy, cur]) => (
                  <span
                    key={h}
                    onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); drag(sel, e, h) }}
                    className="absolute bg-white border-[1.5px] border-[#a35cf2] pointer-events-auto shadow-sm"
                    style={{ left: `calc(${hx * 100}% - 6px)`, top: `calc(${hy * 100}% - ${h === 'l' || h === 'r' ? 10 : 6}px)`, width: 12, height: h === 'l' || h === 'r' ? 20 : 12, borderRadius: 6, cursor: cur }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="fixed bottom-6 left-6 glass rounded-2xl p-1 flex items-center z-30" dir="ltr">
        <IconBtn label="הקטנה" onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}><Minus {...ICON} /></IconBtn>
        <span className="w-12 text-center text-xs num text-neutral-600">{Math.round(scale * 100)}%</span>
        <IconBtn label="הגדלה" onClick={() => setZoom((z) => Math.min(4, z + 0.25))}><Plus {...ICON} /></IconBtn>
        <IconBtn label="התאמה למסך" onClick={() => setZoom(1)}><Maximize {...ICON} /></IconBtn>
      </div>
    </div>
  )
}

const ArchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V11a7 7 0 0 1 14 0v10z" /></svg>
)

const EFFECTS: [Effect, string][] = [['none', 'ללא'], ['shadow', 'צל'], ['outline', 'קו מתאר'], ['neon', 'ניאון'], ['gradient', 'גרדיאנט']]
const SHAPES: [ImgShape, string, React.ReactNode][] = [
  ['rect', 'מלבן', <Square {...ICON} />], ['arch', 'קשת', <ArchIcon />], ['circle', 'עיגול', <Circle {...ICON} />],
  ['browser', 'חלון דפדפן', <AppWindow {...ICON} />], ['phone', 'טלפון', <Smartphone {...ICON} />],
]

function Toolbar({ sel }: { sel: El | null }) {
  const brand = useStore((s) => s.brand)
  const d = useStore(current)!
  const [fx, setFx] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => setFx(false), [sel?.id])
  const up = (p: Partial<El>) => sel && patchEl(sel.id, p)

  const removeBg = async () => {
    if (!sel || busy) return
    const src = typeof sel.src === 'number' ? brand.photos[sel.src % Math.max(1, brand.photos.length)] : sel.src
    if (!src) return
    const id = sel.id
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

  return (
    <div className="glass rounded-2xl h-12 px-2 flex items-center gap-1 max-w-full overflow-x-auto thin pop">
      {!sel && (
        <>
          <span className="text-xs text-neutral-500 px-2">רקע הדף</span>
          <Swatches brand={brand} tokens={['bg', 'card', 'soft', 'primary', 'secondary', 'accent', 'grad', 'white']} value={d.bg} onPick={(t) => patchDesign((x) => ({ ...x, bg: t }))} />
          <span className="text-xs text-neutral-400 px-3">לחצו על אלמנט כדי לערוך אותו</span>
        </>
      )}
      {sel?.type === 'text' && (
        <>
          <div className="flex bg-black/5 rounded-xl p-0.5">
            {(['head', 'body'] as const).map((k) => (
              <button key={k} onClick={() => up({ font: k, weight: undefined })} className={`h-8 px-3 rounded-[10px] text-xs ${(sel.font ?? 'body') === k ? 'bg-white shadow-sm font-medium' : 'text-neutral-600'}`}>{k === 'head' ? 'כותרת' : 'טקסט'}</button>
            ))}
          </div>
          <Sep />
          <IconBtn label="הקטנת טקסט" onClick={() => up({ size: Math.max(10, (sel.size ?? 40) - 4) })}><Minus {...ICON} /></IconBtn>
          <span className="w-9 text-center text-xs num">{sel.size ?? 40}</span>
          <IconBtn label="הגדלת טקסט" onClick={() => up({ size: (sel.size ?? 40) + 4 })}><Plus {...ICON} /></IconBtn>
          <IconBtn label="מודגש" active={(sel.weight ?? 400) >= 700} onClick={() => up({ weight: (sel.weight ?? 400) >= 700 ? 400 : 700 })}><Bold {...ICON} /></IconBtn>
          <Sep />
          <IconBtn label="יישור לימין" active={(sel.align ?? 'right') === 'right'} onClick={() => up({ align: 'right' })}><AlignRight {...ICON} /></IconBtn>
          <IconBtn label="מרכוז" active={sel.align === 'center'} onClick={() => up({ align: 'center' })}><AlignCenter {...ICON} /></IconBtn>
          <IconBtn label="יישור לשמאל" active={sel.align === 'left'} onClick={() => up({ align: 'left' })}><AlignLeft {...ICON} /></IconBtn>
          <Sep />
          <Swatches brand={brand} tokens={['text', 'primary', 'secondary', 'accent', 'muted', 'bg']} value={sel.color ?? 'text'} onPick={(t) => up({ color: t })} />
          <Sep />
          <div className="relative">
            <IconBtn label="אפקטים" active={fx || (!!sel.effect && sel.effect !== 'none')} onClick={() => setFx(!fx)}><Sparkles {...ICON} />אפקט</IconBtn>
          </div>
          {fx && (
            <div className="flex bg-black/5 rounded-xl p-0.5">
              {EFFECTS.map(([k, n]) => (
                <button key={k} onClick={() => up({ effect: k })} className={`h-8 px-2.5 rounded-[10px] text-xs whitespace-nowrap ${(sel.effect ?? 'none') === k ? 'bg-white shadow-sm font-medium' : 'text-neutral-600'}`}>{n}</button>
              ))}
            </div>
          )}
        </>
      )}
      {sel?.type === 'shape' && (
        <>
          <span className="text-xs text-neutral-500 px-2">צבע</span>
          <Swatches brand={brand} tokens={['primary', 'secondary', 'accent', 'card', 'soft', 'bg', 'text', 'grad']} value={sel.fill} onPick={(t) => up({ fill: t })} />
          <Sep />
          <span className="text-xs text-neutral-500 px-2">פינות</span>
          <input type="range" min={0} max={Math.round(Math.min(sel.w, sel.h) / 2)} value={Math.min(sel.radius ?? 0, Math.round(Math.min(sel.w, sel.h) / 2))} onPointerDown={() => snapshot()} onChange={(e) => patchEl(sel.id, { radius: +e.target.value }, false)} className="w-28 accent-[#a35cf2]" />
        </>
      )}
      {sel?.type === 'image' && (
        <>
          <IconBtn label="החלפת תמונה" onClick={() => file.current?.click()}><RefreshCw {...ICON} />החלפה</IconBtn>
          <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const fl = e.target.files?.[0]; e.target.value = ''; if (fl) up({ src: await fileToDataUrl(fl) }) }} />
          <Sep />
          {SHAPES.map(([k, n, icon]) => <IconBtn key={k} label={n} active={(sel.shape ?? 'rect') === k} onClick={() => up({ shape: k })}>{icon}</IconBtn>)}
          <Sep />
          <IconBtn label="הסרת רקע" onClick={removeBg} disabled={!!busy} className="whitespace-nowrap"><Eraser {...ICON} /><span className="num">{busy ?? 'הסרת רקע'}</span></IconBtn>
        </>
      )}
      {sel?.type === 'code' && (
        <>
          <IconBtn label="הקטנת קוד" onClick={() => up({ size: Math.max(10, (sel.size ?? 26) - 2) })}><Minus {...ICON} /></IconBtn>
          <span className="w-9 text-center text-xs num">{sel.size ?? 26}</span>
          <IconBtn label="הגדלת קוד" onClick={() => up({ size: (sel.size ?? 26) + 2 })}><Plus {...ICON} /></IconBtn>
          <span className="text-xs text-neutral-400 px-2">לחיצה כפולה לעריכת הקוד</span>
        </>
      )}
      {sel?.type === 'logo' && <span className="text-xs text-neutral-500 px-2">הלוגו מתעדכן מפאנל המותג</span>}
      {sel && (
        <>
          <Sep />
          <IconBtn label="קדימה" onClick={() => reorder(sel.id, 1)}><BringToFront {...ICON} /></IconBtn>
          <IconBtn label="אחורה" onClick={() => reorder(sel.id, -1)}><SendToBack {...ICON} /></IconBtn>
          <IconBtn label="שכפול" onClick={() => duplicateEl(sel.id)}><Copy {...ICON} /></IconBtn>
          <IconBtn label="מחיקה" onClick={() => removeEl(sel.id)}><Trash2 {...ICON} /></IconBtn>
        </>
      )}
    </div>
  )
}
