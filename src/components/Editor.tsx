import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent as RME, PointerEvent as RPE, ReactNode } from 'react'
import { CopyPlus, Lock, Maximize, Minus, Plus, RotateCw, Ruler, Trash2 } from 'lucide-react'
import type { Design, El } from '../types'
import { formatOf } from '../lib/formats'
import { fileToDataUrl } from '../lib/image'
import { H, S } from '../lib/templates'
import {
  addEl, addPage, allPages, copySel, current, deletePage, duplicateSel, get, gotoPage, groupSel, pageDesigns, paste,
  patchDesign, patchEl, patchSel, redo, removeEl, removeSel, reorderSel, selectAll, set, snapshot, toast, undo,
  ungroupSel, useStore,
} from '../store'
import { DesignView, Thumb, fillText } from './DesignView'
import { Toolbar } from './Toolbar'
import { ICON, IconBtn } from './ui'

type Handle = 'tl' | 'tr' | 'bl' | 'br' | 'l' | 'r' | 't' | 'b'
const PINK = '#ff3d9a'
const VIOLET = '#a35cf2'
const CYAN = '#22b8e6'

const rad = (deg: number) => (deg * Math.PI) / 180
const turn = (x: number, y: number, deg: number): [number, number] => {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg))
  return [x * c - y * s, x * s + y * c]
}
const boundsOf = (els: El[]) => {
  const x1 = Math.min(...els.map((e) => e.x)), y1 = Math.min(...els.map((e) => e.y))
  const x2 = Math.max(...els.map((e) => e.x + e.w)), y2 = Math.max(...els.map((e) => e.y + e.h))
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }
}
const withGroups = (d: Design, ids: string[]) => {
  const groups = new Set(d.els.filter((e) => ids.includes(e.id) && e.group).map((e) => e.group))
  return d.els.filter((e) => ids.includes(e.id) || (e.group && groups.has(e.group))).map((e) => e.id)
}
const HANDLES: [Handle, number, number, string][] = [
  ['tl', 0, 0, 'nwse-resize'], ['tr', 1, 0, 'nesw-resize'], ['bl', 0, 1, 'nesw-resize'], ['br', 1, 1, 'nwse-resize'],
  ['l', 0, 0.5, 'ew-resize'], ['r', 1, 0.5, 'ew-resize'], ['t', 0.5, 0, 'ns-resize'], ['b', 0.5, 1, 'ns-resize'],
]
const handlesFor = (el: El) => {
  if (el.locked) return []
  if (el.type === 'line') return HANDLES.filter(([h]) => h === 'l' || h === 'r')
  if (el.type === 'text' || el.type === 'code') return HANDLES.filter(([h]) => h !== 't' && h !== 'b')
  if (el.type === 'logo' || el.type === 'icon' || el.type === 'qr') return HANDLES.slice(0, 4)
  return HANDLES
}

export function Editor() {
  const d = useStore(current)!
  const brand = useStore((s) => s.brand)
  const selIds = useStore((s) => s.selIds)
  const panel = useStore((s) => s.panel)
  const f = formatOf(d.formatId)
  const area = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 900, h: 600 })
  const [zoom, setZoom] = useState(1)
  const [snaps, setSnaps] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] })
  const [guides, setGuides] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] })
  const [rulers, setRulers] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [cropId, setCropId] = useState<string | null>(null)
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [angle, setAngle] = useState<number | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)

  useLayoutEffect(() => {
    const n = area.current!
    const ro = new ResizeObserver(() => setBox({ w: n.clientWidth, h: n.clientHeight }))
    ro.observe(n)
    return () => ro.disconnect()
  }, [])
  useEffect(() => { setZoom(1); setEditingId(null); setCropId(null); setGuides({ x: [], y: [] }) }, [d.id])
  useEffect(() => { if (cropId && !selIds.includes(cropId)) setCropId(null) }, [selIds, cropId])

  const fit = Math.max(0.05, Math.min((box.w - 220) / f.w, (box.h - 56) / f.h))
  const scale = fit * zoom
  const scaleRef = useRef(scale)
  scaleRef.current = scale
  const sel = d.els.filter((e) => selIds.includes(e.id))
  const one = sel.length === 1 ? sel[0] : null

  // Ctrl + wheel zooms
  useEffect(() => {
    const n = area.current!
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      setZoom((z) => Math.min(5, Math.max(0.2, z * (e.deltaY < 0 ? 1.1 : 0.9))))
    }
    n.addEventListener('wheel', wheel, { passive: false })
    return () => n.removeEventListener('wheel', wheel)
  }, [])

  const point = (e: { clientX: number; clientY: number }) => {
    const r = stage.current!.getBoundingClientRect()
    return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale] as const
  }
  const track = (move: (ev: PointerEvent) => void, done?: () => void) => {
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      done?.()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const dragMove = (e: RPE) => {
    const sx = e.clientX, sy = e.clientY
    let start = current()!.els.filter((o) => get().selIds.includes(o.id) && !o.locked)
    if (!start.length) return
    let moved = false
    let b = boundsOf(start)
    let xs: number[] = [], ys: number[] = []
    const prepare = () => {
      const ids = get().selIds
      const others = current()!.els.filter((o) => !ids.includes(o.id) && !o.hidden)
      xs = [0, f.w / 2, f.w, f.margin, f.w - f.margin, ...guides.x, ...others.flatMap((o) => [o.x, o.x + o.w / 2, o.x + o.w])]
      ys = [0, f.h / 2, f.h, f.margin, f.h - f.margin, ...guides.y, ...others.flatMap((o) => [o.y, o.y + o.h / 2, o.y + o.h])]
    }
    const snap = (v: number, size: number, lines: number[]) => {
      let best = 7 / scale, out = v, line: number | null = null
      for (const off of [0, size / 2, size]) for (const l of lines) {
        const diff = l - (v + off)
        if (Math.abs(diff) < best) { best = Math.abs(diff); out = v + diff; line = l }
      }
      return [out, line] as const
    }
    track((ev) => {
      if (!moved) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 3) return
        moved = true
        if (e.altKey) {
          // Alt + drag leaves a copy behind
          duplicateSel(0)
          start = current()!.els.filter((o) => get().selIds.includes(o.id))
          b = boundsOf(start)
        } else snapshot()
        prepare()
      }
      let dx = (ev.clientX - sx) / scale, dy = (ev.clientY - sy) / scale
      if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0 }
      const [x, gx] = snap(b.x + dx, b.w, xs)
      const [y, gy] = snap(b.y + dy, b.h, ys)
      setSnaps({ x: gx === null ? [] : [gx], y: gy === null ? [] : [gy] })
      const ox = Math.round(x - b.x), oy = Math.round(y - b.y)
      const at = new Map(start.map((s) => [s.id, s]))
      patchDesign((cur) => ({ ...cur, els: cur.els.map((o) => { const s = at.get(o.id); return s ? { ...o, x: s.x + ox, y: s.y + oy } : o }) }), false)
    }, () => setSnaps({ x: [], y: [] }))
  }

  /** Resizes one element. The opposite edge stays put, also when the element is rotated. */
  const dragResize = (el: El, e: RPE, h: Handle) => {
    const sx = e.clientX, sy = e.clientY
    let moved = false
    const rot = el.rot ?? 0
    const left = h === 'tl' || h === 'bl' || h === 'l', right = h === 'tr' || h === 'br' || h === 'r'
    const top = h === 'tl' || h === 'tr' || h === 't', bottom = h === 'bl' || h === 'br' || h === 'b'
    const corner = (left || right) && (top || bottom)
    track((ev) => {
      if (!moved) { moved = true; snapshot() }
      const [dx, dy] = turn((ev.clientX - sx) / scale, (ev.clientY - sy) / scale, -rot)
      const keep = corner && (el.type === 'text' || el.type === 'logo' || el.type === 'code' || el.type === 'icon' || el.type === 'qr' || el.shape === 'circle' || el.shape === 'phone' || ev.shiftKey)
      let w = left || right ? Math.max(20, el.w + (left ? -dx : dx)) : el.w
      let hh = top || bottom ? Math.max(20, el.h + (top ? -dy : dy)) : el.h
      const p: Partial<El> = {}
      if (keep) {
        const k = w / el.w
        hh = el.h * k
        if (el.size) p.size = Math.max(8, Math.round(el.size * k))
      }
      const ax = left ? 1 : right ? -1 : 0, ay = top ? 1 : bottom ? -1 : 0
      const [a0x, a0y] = turn((ax * el.w) / 2, (ay * el.h) / 2, rot)
      const [a1x, a1y] = turn((ax * w) / 2, (ay * hh) / 2, rot)
      const cx = el.x + el.w / 2 + a0x - a1x, cy = el.y + el.h / 2 + a0y - a1y
      p.w = Math.round(w); p.h = Math.round(hh)
      p.x = Math.round(cx - w / 2); p.y = Math.round(cy - hh / 2)
      patchEl(el.id, p, false)
    })
  }

  /** Scales a multi-selection from a corner, keeping its proportions. */
  const dragScale = (e: RPE, h: Handle) => {
    const sx = e.clientX
    const start = current()!.els.filter((o) => get().selIds.includes(o.id) && !o.locked)
    if (!start.length) return
    const b = boundsOf(start)
    const left = h === 'tl' || h === 'bl', top = h === 'tl' || h === 'tr'
    let moved = false
    track((ev) => {
      if (!moved) { moved = true; snapshot() }
      const dx = (ev.clientX - sx) / scale
      const k = Math.max(0.1, (b.w + (left ? -dx : dx)) / b.w)
      const ox = left ? b.x + b.w : b.x, oy = top ? b.y + b.h : b.y
      const at = new Map(start.map((s) => [s.id, s]))
      patchDesign((cur) => ({
        ...cur,
        els: cur.els.map((o) => {
          const s = at.get(o.id)
          if (!s) return o
          return {
            ...o, x: Math.round(ox + (s.x - ox) * k), y: Math.round(oy + (s.y - oy) * k), w: Math.round(s.w * k), h: Math.round(s.h * k),
            size: s.size ? Math.max(8, Math.round(s.size * k)) : s.size, radius: s.radius ? Math.round(s.radius * k) : s.radius,
          }
        }),
      }), false)
    })
  }

  const dragRotate = (el: El, e: RPE) => {
    const r = stage.current!.getBoundingClientRect()
    const cx = r.left + (el.x + el.w / 2) * scale, cy = r.top + (el.y + el.h / 2) * scale
    let moved = false
    track((ev) => {
      if (!moved) { moved = true; snapshot() }
      let a = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI - 90
      a = ((a + 540) % 360) - 180
      if (ev.shiftKey) a = Math.round(a / 15) * 15
      else { const near = Math.round(a / 45) * 45; if (Math.abs(a - near) < 3) a = near }
      a = Math.round(a)
      setAngle(a)
      patchEl(el.id, { rot: a || undefined }, false)
    }, () => setAngle(null))
  }

  /** In crop mode, dragging moves the picture inside its frame. */
  const dragPan = (el: El, e: RPE) => {
    const sx = e.clientX, sy = e.clientY
    const px = el.px ?? 50, py = el.py ?? 50
    let moved = false
    track((ev) => {
      if (!moved) { moved = true; snapshot() }
      const k = 100 / Math.max(1, (el.zoom ?? 1))
      const nx = Math.max(0, Math.min(100, px - (((ev.clientX - sx) / scale) / el.w) * k * (el.flipX ? -1 : 1)))
      const ny = Math.max(0, Math.min(100, py - (((ev.clientY - sy) / scale) / el.h) * k * (el.flipY ? -1 : 1)))
      patchEl(el.id, { px: Math.round(nx), py: Math.round(ny) }, false)
    })
  }

  const dragMarquee = (e: RPE) => {
    const [sx, sy] = point(e)
    const base = e.shiftKey ? get().selIds : []
    let moved = false
    track((ev) => {
      const [x, y] = point(ev)
      if (!moved && Math.hypot(x - sx, y - sy) * scale < 4) return
      moved = true
      const m = { x: Math.min(sx, x), y: Math.min(sy, y), w: Math.abs(x - sx), h: Math.abs(y - sy) }
      setMarquee(m)
      const cur = current()!
      const hit = cur.els.filter((o) => !o.locked && !o.hidden && o.x < m.x + m.w && o.x + o.w > m.x && o.y < m.y + m.h && o.y + o.h > m.y).map((o) => o.id)
      set({ selIds: withGroups(cur, [...new Set([...base, ...hit])]) })
    }, () => { setMarquee(null); if (!moved && !e.shiftKey) set({ selIds: [] }) })
  }

  const onElDown = (el: El, e: RPE) => {
    setMenu(null)
    if (editingId === el.id) return
    if (editingId) (document.activeElement as HTMLElement | null)?.blur()
    if (e.button === 2) {
      if (!get().selIds.includes(el.id)) set({ selIds: withGroups(d, [el.id]) })
      return
    }
    e.preventDefault()
    if (cropId === el.id) return dragPan(el, e)
    const ids = withGroups(d, [el.id])
    const cur = get().selIds
    if (e.shiftKey) {
      set({ selIds: ids.every((i) => cur.includes(i)) ? cur.filter((i) => !ids.includes(i)) : [...new Set([...cur, ...ids])] })
      return
    }
    if (!cur.includes(el.id)) set({ selIds: ids })
    dragMove(e)
  }
  const onElDouble = (el: El) => {
    if (el.locked) return
    if (el.type === 'image') { set({ selIds: [el.id] }); setCropId(cropId === el.id ? null : el.id); return }
    if (el.type !== 'text' && el.type !== 'code' && el.type !== 'table') return
    if (el.type === 'text') {
      const full = fillText(el.text ?? '', brand)
      if (full !== el.text) patchEl(el.id, { text: full }, false)
    }
    set({ selIds: [el.id] })
    setEditingId(el.id)
  }
  const onCommit = (el: El, text: string) => {
    setEditingId(null)
    if (el.type === 'table') {
      try { const rows = JSON.parse(text) as string[][]; if (JSON.stringify(rows) !== JSON.stringify(el.rows)) patchEl(el.id, { rows }) } catch { /* keep the table as it was */ }
      return
    }
    if (!text.trim()) return removeEl(el.id)
    if (text !== el.text) patchEl(el.id, { text })
  }
  const onBgDown = (e: RPE) => {
    setMenu(null)
    if (editingId) (document.activeElement as HTMLElement | null)?.blur()
    if (e.button !== 0) return
    e.preventDefault()
    dragMarquee(e)
  }

  // Keyboard shortcuts
  const live = useRef({ f, setZoom, setRulers, setCropId, setMenu })
  live.current = { f, setZoom, setRulers, setCropId, setMenu }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
      const cur = current()
      if (!cur) return
      const mod = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      const fm = live.current.f
      if (e.key === 'Escape') live.current.setMenu(null)
      const stop = () => e.preventDefault()
      if (mod && k === 'z') { stop(); e.shiftKey ? redo() : undo(); return }
      if (mod && k === 'y') { stop(); redo(); return }
      if (mod && k === 'a') { stop(); selectAll(); return }
      if (mod && (k === '=' || k === '+')) { stop(); live.current.setZoom((z) => Math.min(5, z + 0.25)); return }
      if (mod && k === '-') { stop(); live.current.setZoom((z) => Math.max(0.2, z - 0.25)); return }
      if (mod && k === '0') { stop(); live.current.setZoom(1); return }
      if (!mod && e.shiftKey && k === 'r') { stop(); live.current.setRulers((r) => !r); return }
      const ids = get().selIds
      if (!mod && !e.altKey && !ids.length) {
        // quick-add keys, when nothing is selected
        const s = Math.round(Math.min(fm.w, fm.h) * 0.3)
        if (k === 't') { stop(); addEl(H('כותרת חדשה', fm.margin, fm.h / 2 - 80, fm.w - fm.margin * 2, 160, Math.round(fm.w * 0.1), { align: 'center', valign: 'middle' })); return }
        if (k === 'r') { stop(); addEl(S((fm.w - s) / 2, (fm.h - s) / 2, s, s, 'primary', { radius: 0 })); return }
        if (k === 'c') { stop(); addEl(S((fm.w - s) / 2, (fm.h - s) / 2, s, s, 'secondary', { shape: 'circle' })); return }
        if (k === 'l') { stop(); addEl({ type: 'line', x: fm.w * 0.25, y: fm.h / 2 - 20, w: fm.w * 0.5, h: 40, stroke: 'text', strokeW: 6 }); return }
      }
      if (!ids.length) return
      if (mod && k === 'c') { stop(); if (copySel()) toast('הועתק. Ctrl+V מדביק'); return }
      if (mod && k === 'x') { stop(); copySel(); removeSel(); return }
      if (mod && k === 'd') { stop(); duplicateSel(); return }
      if (mod && k === 'g') { stop(); e.shiftKey ? ungroupSel() : groupSel(); return }
      if (mod && k === ']') { stop(); reorderSel(e.altKey ? 'front' : 'up'); return }
      if (mod && k === '[') { stop(); reorderSel(e.altKey ? 'back' : 'down'); return }
      if (e.altKey && e.shiftKey && k === 'l') { stop(); const lock = !cur.els.filter((x) => ids.includes(x.id)).every((x) => x.locked); patchSel({ locked: lock || undefined }); return }
      if (e.key === 'Delete' || e.key === 'Backspace') { stop(); removeSel(); return }
      if (e.key === 'Escape') { live.current.setCropId(null); set({ selIds: [] }); return }
      if (e.key.startsWith('Arrow')) {
        stop()
        const s = e.shiftKey ? 10 : 1
        const dx = e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0, dy = e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0
        patchSel((x) => (x.locked ? {} : { x: x.x + dx, y: x.y + dy }))
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  // Pictures arrive by paste or by a drop from the computer
  const addImage = async (file: File, at?: readonly [number, number]) => {
    const src = await fileToDataUrl(file)
    const img = new Image()
    img.src = src
    await img.decode().catch(() => {})
    const fm = live.current.f
    const w = Math.round(Math.min(fm.w, fm.h) * 0.56), h = Math.round(w * ((img.naturalHeight || 1) / (img.naturalWidth || 1)))
    addEl({ type: 'image', src, shape: 'rect', radius: 0, x: Math.round((at ? at[0] : fm.w / 2) - w / 2), y: Math.round((at ? at[1] : fm.h / 2) - h / 2), w, h })
  }
  const addImageRef = useRef(addImage)
  addImageRef.current = addImage
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement
      if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
      const file = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith('image/'))
      e.preventDefault()
      if (file) addImageRef.current(file)
      else paste()
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])
  const onDrop = (e: React.DragEvent) => {
    const files = Array.from(e.dataTransfer.files).filter((x) => x.type.startsWith('image/'))
    if (!files.length) return
    e.preventDefault()
    const at = point(e)
    files.forEach((file, i) => addImage(file, [at[0] + i * 40, at[1] + i * 40]))
  }

  const onMenu = (e: RME) => {
    e.preventDefault()
    const r = area.current!.getBoundingClientRect()
    setMenu({ x: Math.min(e.clientX - r.left, r.width - 220), y: Math.min(e.clientY - r.top, r.height - 330) })
  }

  const multi = sel.length > 1 ? boundsOf(sel) : null
  const transparent = d.bg === 'transparent'
  const px = (n: number) => n * scale

  return (
    <div className="fixed inset-0 pt-[88px] pb-[112px] flex flex-col" style={{ paddingInlineStart: panel ? 372 : 0 }}>
      <div className="h-14 shrink-0 flex items-center justify-center px-4 relative z-20">
        <Toolbar sel={sel} crop={!!cropId} onCrop={(on) => setCropId(on && one ? one.id : null)} />
      </div>
      <div ref={area} className="flex-1 min-h-0 overflow-auto thin flex relative" onContextMenu={onMenu} onDragOver={(e) => e.preventDefault()} onDrop={onDrop} onPointerDown={(e) => { if (e.target === e.currentTarget) onBgDown(e) }}>
        <div ref={stage} className="relative m-auto shrink-0" style={{ width: px(f.w), height: px(f.h) }}>
          {transparent && <div className="absolute inset-0 rounded-[6px] checker" />}
          <DesignView
            design={d} brand={brand} scale={scale} editingId={editingId}
            onElDown={onElDown} onElDouble={onElDouble} onCommit={onCommit} onBgDown={onBgDown}
            className="rounded-[6px] shadow-[0_24px_70px_rgba(24,24,48,.2)]"
          />
          {rulers && <Rulers w={f.w} h={f.h} scale={scale} guides={guides} setGuides={setGuides} />}
          <div className="absolute inset-0 pointer-events-none" dir="ltr">
            {rulers && <div className="absolute border border-dashed" style={{ left: px(f.margin), top: px(f.margin), width: px(f.w - f.margin * 2), height: px(f.h - f.margin * 2), borderColor: CYAN, opacity: 0.6 }} />}
            {guides.x.map((x) => <i key={'gx' + x} className="absolute top-0 bottom-0 w-px" style={{ left: px(x), background: CYAN }} />)}
            {guides.y.map((y) => <i key={'gy' + y} className="absolute left-0 right-0 h-px" style={{ top: px(y), background: CYAN }} />)}
            {snaps.x.map((x) => <i key={'x' + x} className="absolute top-0 bottom-0 w-px" style={{ left: px(x), background: PINK }} />)}
            {snaps.y.map((y) => <i key={'y' + y} className="absolute left-0 right-0 h-px" style={{ top: px(y), background: PINK }} />)}
            {sel.map((el) => (
              <div
                key={el.id} data-sel={el.id} className="absolute"
                style={{ left: px(el.x), top: px(el.y), width: px(el.w), height: px(el.h), transform: el.rot ? `rotate(${el.rot}deg)` : undefined, outline: `1.5px ${cropId === el.id ? 'dashed' : 'solid'} ${el.locked ? '#9ca3af' : VIOLET}`, outlineOffset: 1 }}
              >
                {one && editingId !== el.id && cropId !== el.id && (
                  <>
                    {handlesFor(el).map(([h, hx, hy, cur]) => {
                      const side = h === 'l' || h === 'r', flat = h === 't' || h === 'b'
                      return (
                        <span
                          key={h}
                          onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); dragResize(el, e, h) }}
                          className="absolute bg-white border-[1.5px] border-[#a35cf2] pointer-events-auto shadow-sm"
                          style={{ left: `calc(${hx * 100}% - ${flat ? 10 : 6}px)`, top: `calc(${hy * 100}% - ${side ? 10 : 6}px)`, width: flat ? 20 : 12, height: side ? 20 : 12, borderRadius: 6, cursor: cur }}
                        />
                      )
                    })}
                    {!el.locked && (
                      <span
                        title="סיבוב"
                        onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); dragRotate(el, e) }}
                        className="absolute w-6 h-6 rounded-full bg-white border border-neutral-200 shadow pointer-events-auto flex items-center justify-center text-neutral-600 cursor-grab"
                        style={{ left: 'calc(50% - 12px)', top: 'calc(100% + 14px)' }}
                      >
                        <RotateCw size={12} strokeWidth={2} />
                      </span>
                    )}
                    {el.locked && <span className="absolute -top-3 -left-3 w-6 h-6 rounded-full bg-white border border-neutral-200 shadow flex items-center justify-center text-neutral-500"><Lock size={12} /></span>}
                  </>
                )}
                {angle !== null && one && <span className="absolute left-1/2 -translate-x-1/2 -top-9 bg-[#1c1c24] text-white text-[11px] num rounded-md px-1.5 py-0.5" style={{ transform: `rotate(${-(el.rot ?? 0)}deg)` }}>{angle}°</span>}
              </div>
            ))}
            {multi && (
              <div className="absolute" style={{ left: px(multi.x), top: px(multi.y), width: px(multi.w), height: px(multi.h), outline: `1.5px dashed ${VIOLET}`, outlineOffset: 4 }}>
                {HANDLES.slice(0, 4).map(([h, hx, hy, cur]) => (
                  <span
                    key={h}
                    onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); dragScale(e, h) }}
                    className="absolute bg-white border-[1.5px] border-[#a35cf2] pointer-events-auto shadow-sm"
                    style={{ left: `calc(${hx * 100}% - 6px + ${hx ? 4 : -4}px)`, top: `calc(${hy * 100}% - 6px + ${hy ? 4 : -4}px)`, width: 12, height: 12, borderRadius: 6, cursor: cur }}
                  />
                ))}
              </div>
            )}
            {marquee && <div className="absolute border border-[#a35cf2] bg-[#a35cf2]/10" style={{ left: px(marquee.x), top: px(marquee.y), width: px(marquee.w), height: px(marquee.h) }} />}
          </div>
        </div>
        {menu && <ContextMenu x={menu.x} y={menu.y} sel={sel} onClose={() => setMenu(null)} />}
      </div>
      <Pages d={d} />
      <div className="fixed bottom-6 left-6 glass rounded-2xl p-1 flex items-center z-30" dir="ltr">
        <IconBtn label="הקטנה (Ctrl -)" onClick={() => setZoom((z) => Math.max(0.2, z - 0.25))}><Minus {...ICON} /></IconBtn>
        <span className="w-12 text-center text-xs num text-neutral-600">{Math.round(scale * 100)}%</span>
        <IconBtn label="הגדלה (Ctrl +)" onClick={() => setZoom((z) => Math.min(5, z + 0.25))}><Plus {...ICON} /></IconBtn>
        <IconBtn label="התאמה למסך (Ctrl 0)" onClick={() => setZoom(1)}><Maximize {...ICON} /></IconBtn>
        <IconBtn label="סרגלים וקווי עזר (Shift R)" active={rulers} onClick={() => setRulers(!rulers)}><Ruler {...ICON} /></IconBtn>
      </div>
    </div>
  )
}

/** Rulers along the top and left edge. A click on a ruler drops a guide, a click on its marker removes it. */
function Rulers({ w, h, scale, guides, setGuides }: { w: number; h: number; scale: number; guides: { x: number[]; y: number[] }; setGuides: (g: { x: number[]; y: number[] }) => void }) {
  const step = [10, 20, 50, 100, 200, 500, 1000].find((s) => s * scale >= 46) ?? 1000
  const ticks = (n: number) => Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => i * step)
  const add = (axis: 'x' | 'y', e: RME) => {
    const r = e.currentTarget.getBoundingClientRect()
    const v = Math.round((axis === 'x' ? e.clientX - r.left : e.clientY - r.top) / scale)
    setGuides({ ...guides, [axis]: [...guides[axis], v] })
  }
  const drop = (axis: 'x' | 'y', v: number) => setGuides({ ...guides, [axis]: guides[axis].filter((g) => g !== v) })
  const bar = 'absolute bg-white/80 backdrop-blur text-[9px] num text-neutral-400 cursor-crosshair select-none overflow-hidden rounded-[4px]'
  return (
    <div dir="ltr">
      <div className={bar} title="לחיצה מוסיפה קו עזר" style={{ left: 0, top: -24, width: w * scale, height: 18 }} onClick={(e) => add('x', e)}>
        {ticks(w).map((t) => <span key={t} className="absolute top-0 bottom-0 border-l border-neutral-300 pl-0.5 leading-[18px]" style={{ left: t * scale }}>{t}</span>)}
        {guides.x.map((g) => <i key={g} title="הסרת קו העזר" onClick={(e) => { e.stopPropagation(); drop('x', g) }} className="absolute top-0 bottom-0 w-[7px] -ml-[3px] cursor-pointer" style={{ left: g * scale, background: CYAN }} />)}
      </div>
      <div className={bar} title="לחיצה מוסיפה קו עזר" style={{ left: -24, top: 0, width: 18, height: h * scale }} onClick={(e) => add('y', e)}>
        {ticks(h).map((t) => <span key={t} className="absolute left-0 right-0 border-t border-neutral-300" style={{ top: t * scale }}><b className="absolute font-normal" style={{ top: 2, left: 1, writingMode: 'vertical-rl' }}>{t}</b></span>)}
        {guides.y.map((g) => <i key={g} title="הסרת קו העזר" onClick={(e) => { e.stopPropagation(); drop('y', g) }} className="absolute left-0 right-0 h-[7px] -mt-[3px] cursor-pointer" style={{ top: g * scale, background: CYAN }} />)}
      </div>
    </div>
  )
}

function ContextMenu({ x, y, sel, onClose }: { x: number; y: number; sel: El[]; onClose: () => void }) {
  const any = sel.length > 0
  const locked = any && sel.every((e) => e.locked)
  const grouped = sel.some((e) => e.group)
  const items: ([string, string, () => void, boolean?] | null)[] = [
    ['העתקה', 'Ctrl C', () => { copySel() }, !any],
    ['הדבקה', 'Ctrl V', paste],
    ['שכפול', 'Ctrl D', () => duplicateSel(), !any],
    ['מחיקה', 'Delete', removeSel, !any],
    null,
    ['הבאה לחזית', 'Ctrl Alt ]', () => reorderSel('front'), !any],
    ['שלב אחד קדימה', 'Ctrl ]', () => reorderSel('up'), !any],
    ['שלב אחד אחורה', 'Ctrl [', () => reorderSel('down'), !any],
    ['שליחה לרקע', 'Ctrl Alt [', () => reorderSel('back'), !any],
    null,
    grouped ? ['פירוק קבוצה', 'Ctrl Shift G', ungroupSel] : ['קיבוץ', 'Ctrl G', groupSel, sel.length < 2],
    [locked ? 'שחרור נעילה' : 'נעילה', 'Alt Shift L', () => patchSel({ locked: locked ? undefined : true }), !any],
    ['בחירת הכל', 'Ctrl A', selectAll],
  ]
  return (
    <div className="absolute z-40 bg-white border border-black/10 shadow-[0_18px_50px_rgba(24,24,48,.28)] rounded-2xl p-1.5 w-[210px] pop" style={{ left: x, top: y }} dir="rtl" onPointerDown={(e) => e.stopPropagation()} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation() }}>
      {items.map((it, i) => it === null
        ? <div key={i} className="h-px bg-black/10 my-1" />
        : (
          <button key={it[0]} disabled={it[3]} onClick={() => { it[2](); onClose() }} className="w-full h-8 px-2.5 rounded-lg flex items-center justify-between text-[13px] hover:bg-black/5 disabled:opacity-35 disabled:hover:bg-transparent">
            {it[0]}<span className="text-[10px] text-neutral-400 num" dir="ltr">{it[1]}</span>
          </button>
        ))}
    </div>
  )
}

/** The pages of the design, as a strip along the left edge. */
function Pages({ d }: { d: Design }) {
  const brand = useStore((s) => s.brand)
  const pages = pageDesigns(d)
  const cur = d.pageIndex ?? 0
  const n = allPages(d).length
  const Btn = ({ label, onClick, children, disabled }: { label: string; onClick: () => void; children: ReactNode; disabled?: boolean }) => (
    <button title={label} aria-label={label} disabled={disabled} onClick={onClick} className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-600 hover:bg-black/5 disabled:opacity-30">{children}</button>
  )
  return (
    <div className="fixed left-6 top-[152px] bottom-[84px] z-30 flex flex-col justify-end pointer-events-none">
      <div className="glass rounded-2xl p-2 flex flex-col items-center gap-2 max-h-full pointer-events-auto">
        <div className="text-[10px] text-neutral-500 num">עמוד {cur + 1} מתוך {n}</div>
        {n > 1 && (
          <div className="flex flex-col gap-2 overflow-auto thin min-h-0 px-0.5 py-0.5">
            {pages.map((p, i) => (
              <button key={i} onClick={() => gotoPage(i)} title={`עמוד ${i + 1}`} className={`relative shrink-0 rounded-md overflow-hidden ${i === cur ? 'ring-2 ring-[#a35cf2] ring-offset-1' : 'opacity-75 hover:opacity-100'}`}>
                <Thumb design={p} brand={brand} width={64} height={84} />
                <span className="absolute bottom-0.5 right-0.5 bg-black/60 text-white text-[9px] num rounded px-1">{i + 1}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex">
          <Btn label="עמוד חדש" onClick={() => addPage()}><Plus {...ICON} /></Btn>
          <Btn label="שכפול העמוד" onClick={() => addPage(true)}><CopyPlus {...ICON} /></Btn>
          <Btn label="מחיקת העמוד" disabled={n < 2} onClick={() => deletePage(cur)}><Trash2 {...ICON} /></Btn>
        </div>
      </div>
    </div>
  )
}
