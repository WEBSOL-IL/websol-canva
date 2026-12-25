import { memo, useLayoutEffect, useRef } from 'react'
import type { CSSProperties, PointerEvent as RPE } from 'react'
import type { Brand, Design, El } from '../types'
import { gradient, resolve, solid } from '../lib/color'
import { family, pairingOf } from '../lib/fonts'
import { formatOf } from '../lib/formats'
import { useStore } from '../store'
import { highlight } from '../lib/code'
import { CLIP, ChartEl, IconEl, LineEl, QrEl, TableEl } from './Elements'

export const fillText = (t: string, b: Brand) => t.replaceAll('{name}', b.name).replaceAll('{slogan}', b.slogan)

interface ElProps {
  el: El
  brand: Brand
  editing?: boolean
  onCommit?: (text: string) => void
}

function TextEl({ el, brand, editing, onCommit }: ElProps) {
  const ref = useRef<HTMLDivElement>(null)
  const tick = useStore((s) => s.fontTick)
  const p = pairingOf(brand.pairing)
  const head = el.font === 'head'
  const base = (el.size ?? 40) * (head ? p.factor : 1)
  const pad = el.bg ? Math.min(el.h * 0.2, 28) : 0
  const text = fillText(el.text ?? '', brand)

  // A text that doesn't fit its box steps down in size until it does.
  useLayoutEffect(() => {
    const n = ref.current
    if (!n) return
    n.style.fontSize = base + 'px'
    if (editing) return
    const maxW = el.w - pad * 2 + 1, maxH = el.h + 2
    let f = 1
    while (f > 0.35 && (n.scrollHeight > maxH || n.scrollWidth > maxW)) {
      f -= 0.03
      n.style.fontSize = base * f + 'px'
    }
    n.dataset.fit = f.toFixed(2)
  }, [text, el.w, el.h, base, el.weight, el.ls, el.lh, el.italic, brand.pairing, tick, editing, pad])

  useLayoutEffect(() => {
    if (!editing || !ref.current) return
    const n = ref.current
    n.innerText = text
    n.focus()
    const r = document.createRange()
    r.selectNodeContents(n)
    r.collapse(false)
    const sel = getSelection()
    sel?.removeAllRanges()
    sel?.addRange(r)
  }, [editing]) // eslint-disable-line

  const color = el.color === 'grad' ? undefined : resolve(brand, el.color ?? 'text')
  const effect = el.color === 'grad' ? 'gradient' : el.effect ?? 'none'
  const s: CSSProperties = {
    width: el.w - pad * 2,
    fontFamily: family(head ? p.head : p.body),
    fontWeight: el.weight ?? (head ? p.headWeight : 400),
    lineHeight: el.lh ?? (head ? p.headLh : 1.32),
    letterSpacing: el.ls ? el.ls + 'px' : undefined,
    fontStyle: el.italic ? 'italic' : undefined,
    textDecoration: el.underline ? 'underline' : undefined,
    textUnderlineOffset: el.underline ? '0.14em' : undefined,
    textAlign: el.align ?? 'right',
    color,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'break-word',
    outline: 'none',
    cursor: editing ? 'text' : undefined,
    userSelect: editing ? 'text' : 'none',
  }
  if (effect === 'shadow') s.textShadow = `0 ${base * 0.04}px ${base * 0.14}px rgba(0,0,0,.5)`
  if (effect === 'outline') { s.WebkitTextStroke = `${Math.max(1.5, base * 0.022)}px ${color}`; s.color = 'transparent' }
  if (effect === 'neon') {
    const c = solid(brand, el.color === 'text' || !el.color ? 'secondary' : el.color)
    s.color = '#fff'
    s.textShadow = `0 0 ${base * 0.06}px #fff, 0 0 ${base * 0.16}px ${c}, 0 0 ${base * 0.34}px ${c}, 0 0 ${base * 0.6}px ${c}`
  }
  if (effect === 'gradient') {
    s.backgroundImage = gradient(brand, 100)
    s.WebkitBackgroundClip = 'text'
    s.backgroundClip = 'text'
    s.color = 'transparent'
    s.WebkitTextFillColor = 'transparent'
  }
  return (
    <div
      style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column', boxSizing: 'border-box',
        justifyContent: el.valign === 'middle' ? 'center' : el.valign === 'bottom' ? 'flex-end' : 'flex-start',
        background: el.bg ? resolve(brand, el.bg) : undefined, borderRadius: el.bg ? el.radius ?? 0 : undefined,
        padding: `0 ${pad}px`,
      }}
    >
      <div
        ref={ref}
        dir={el.ltr ? 'ltr' : 'rtl'}
        style={s}
        contentEditable={editing}
        suppressContentEditableWarning
        onBlur={editing ? (e) => onCommit?.(e.currentTarget.innerText.replace(/\n$/, '')) : undefined}
        onKeyDown={editing ? (e) => { e.stopPropagation(); if (e.key === 'Escape') e.currentTarget.blur() } : undefined}
        onPointerDown={editing ? (e) => e.stopPropagation() : undefined}
      >
        {editing ? undefined : text}
      </div>
    </div>
  )
}

const filterOf = (el: El) => {
  const x = el.fx
  if (!x) return undefined
  const out = [
    x.b != null && x.b !== 100 && `brightness(${x.b}%)`, x.c != null && x.c !== 100 && `contrast(${x.c}%)`,
    x.s != null && x.s !== 100 && `saturate(${x.s}%)`, x.gray && `grayscale(${x.gray}%)`, x.sepia && `sepia(${x.sepia}%)`,
    x.hue && `hue-rotate(${x.hue}deg)`, x.blur && `blur(${x.blur}px)`,
  ].filter(Boolean).join(' ')
  return out || undefined
}

function ImageEl({ el, brand }: ElProps) {
  const src = typeof el.src === 'number' ? brand.photos[el.src % Math.max(1, brand.photos.length)] : el.src
  const shape = el.shape ?? 'rect'
  const r = shape === 'circle' ? '50%' : shape === 'arch' ? `${el.w / 2}px ${el.w / 2}px ${el.radius ?? 24}px ${el.radius ?? 24}px` : el.radius ?? 0
  const pos = `${el.px ?? 50}% ${el.py ?? 50}%`
  const img = (
    <div style={{ width: '100%', height: '100%', flex: 1, minHeight: 0, overflow: 'hidden', transform: el.flipX || el.flipY ? `scale(${el.flipX ? -1 : 1}, ${el.flipY ? -1 : 1})` : undefined }}>
      {src ? (
        <img src={src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, display: 'block', filter: filterOf(el), transform: el.zoom && el.zoom !== 1 ? `scale(${el.zoom})` : undefined, transformOrigin: pos }} />
      ) : (
        <div style={{ width: '100%', height: '100%', background: gradient(brand, 135), opacity: 0.85 }} />
      )}
    </div>
  )
  const veil = el.veil ? <div style={{ position: 'absolute', inset: 0, background: brand.colors.bg, opacity: el.veil }} /> : null
  if (shape === 'browser') {
    const bar = Math.max(28, Math.round(el.w * 0.055))
    return (
      <div style={{ width: '100%', height: '100%', borderRadius: bar * 0.5, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: resolve(brand, 'card'), boxShadow: `0 ${bar * 0.6}px ${bar * 1.6}px rgba(0,0,0,.35)` }}>
        <div style={{ height: bar, display: 'flex', alignItems: 'center', gap: bar * 0.22, padding: `0 ${bar * 0.45}px`, flexShrink: 0, direction: 'ltr' }}>
          {['#ff5f57', '#febc2e', '#28c840'].map((c) => <i key={c} style={{ width: bar * 0.3, height: bar * 0.3, borderRadius: '50%', background: c }} />)}
          <div style={{ flex: 1, height: bar * 0.46, borderRadius: bar, background: resolve(brand, 'line'), marginInlineStart: bar * 0.3 }} />
        </div>
        {img}
      </div>
    )
  }
  if (shape === 'phone') {
    const b = Math.max(8, Math.round(el.w * 0.035))
    return (
      <div style={{ width: '100%', height: '100%', boxSizing: 'border-box', borderRadius: el.w * 0.16, border: `${b}px solid #15141f`, overflow: 'hidden', position: 'relative', background: '#15141f', boxShadow: `0 ${b * 2}px ${b * 5}px rgba(0,0,0,.4)` }}>
        <div style={{ width: '100%', height: '100%', borderRadius: el.w * 0.12, overflow: 'hidden' }}>{img}</div>
        <div style={{ position: 'absolute', top: b * 0.9, left: '50%', width: el.w * 0.28, height: b * 1.8, marginLeft: -el.w * 0.14, borderRadius: b, background: '#15141f' }} />
      </div>
    )
  }
  const clip = CLIP[shape]
  return (
    <div style={{ width: '100%', height: '100%', boxSizing: 'border-box', borderRadius: clip ? undefined : r, clipPath: clip, overflow: 'hidden', position: 'relative', border: el.stroke && !clip ? `${el.strokeW ?? 8}px solid ${solid(brand, el.stroke)}` : undefined }}>
      {img}{veil}
    </div>
  )
}

function ShapeEl({ el, brand }: ElProps) {
  const r = el.shape === 'circle' ? '50%' : el.shape === 'arch' ? `${el.w / 2}px ${el.w / 2}px ${el.radius ?? 32}px ${el.radius ?? 32}px` : el.radius ?? 0
  const clip = el.shape ? CLIP[el.shape] : undefined
  return (
    <div
      style={{
        width: '100%', height: '100%', boxSizing: 'border-box', borderRadius: clip ? undefined : r, clipPath: clip,
        background: el.fill ? resolve(brand, el.fill) : undefined,
        border: el.stroke ? `${el.strokeW ?? 2}px ${el.dashed ? 'dashed' : 'solid'} ${solid(brand, el.stroke)}` : undefined,
        filter: el.blur ? `blur(${el.blur}px)` : undefined,
      }}
    />
  )
}

function LogoEl({ el, brand }: ElProps) {
  if (brand.logo) return <img src={brand.logo} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
  const d = Math.min(el.w, el.h)
  return (
    <div style={{ width: d, height: d, borderRadius: '50%', background: gradient(brand, 135), color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: d * 0.5, fontWeight: 700, fontFamily: family(pairingOf(brand.pairing).body) }}>
      {brand.name.trim()[0] ?? 'ס'}
    </div>
  )
}

function CodeEl({ el, brand, editing, onCommit }: ElProps) {
  const ref = useRef<HTMLPreElement>(null)
  const fs = el.size ?? 26
  useLayoutEffect(() => { if (editing && ref.current) { ref.current.innerText = el.text ?? ''; ref.current.focus() } }, [editing]) // eslint-disable-line
  return (
    <div dir="ltr" style={{ width: '100%', height: '100%', borderRadius: 24, overflow: 'hidden', background: '#14122b', border: '1.5px solid rgba(255,255,255,.12)', boxShadow: '0 30px 70px rgba(0,0,0,.4)', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }}>
      <div style={{ height: 52, display: 'flex', alignItems: 'center', gap: 10, padding: '0 22px', background: 'rgba(255,255,255,.05)', flexShrink: 0 }}>
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => <i key={c} style={{ width: 14, height: 14, borderRadius: '50%', background: c }} />)}
      </div>
      <pre
        ref={ref}
        contentEditable={editing}
        suppressContentEditableWarning
        spellCheck={false}
        onBlur={editing ? (e) => onCommit?.(e.currentTarget.innerText) : undefined}
        onKeyDown={editing ? (e) => { e.stopPropagation(); if (e.key === 'Escape') e.currentTarget.blur() } : undefined}
        onPointerDown={editing ? (e) => e.stopPropagation() : undefined}
        style={{ margin: 0, padding: '24px 30px', flex: 1, overflow: 'hidden', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: fs, lineHeight: 1.55, color: '#e9e7ff', whiteSpace: 'pre-wrap', textAlign: 'left', outline: 'none', userSelect: editing ? 'text' : 'none' }}
      >
        {editing ? undefined : highlight(el.text ?? '', brand)}
      </pre>
    </div>
  )
}

const ElView = memo(function ElView(p: ElProps) {
  switch (p.el.type) {
    case 'text': return <TextEl {...p} />
    case 'image': return <ImageEl {...p} />
    case 'shape': return <ShapeEl {...p} />
    case 'logo': return <LogoEl {...p} />
    case 'code': return <CodeEl {...p} />
    case 'line': return <LineEl {...p} />
    case 'icon': return <IconEl {...p} />
    case 'table': return <TableEl {...p} />
    case 'chart': return <ChartEl {...p} />
    case 'qr': return <QrEl {...p} />
  }
})

interface Props {
  design: Design
  brand: Brand
  scale: number
  className?: string
  style?: CSSProperties
  editingId?: string | null
  onElDown?: (el: El, e: RPE) => void
  onElDouble?: (el: El) => void
  onBgDown?: (e: RPE) => void
  onCommit?: (el: El, text: string) => void
}

export const DesignView = memo(function DesignView({ design, brand, scale, className, style, editingId, onElDown, onElDouble, onBgDown, onCommit }: Props) {
  const f = formatOf(design.formatId)
  return (
    <div className={className} style={{ width: f.w * scale, height: f.h * scale, position: 'relative', overflow: 'hidden', flexShrink: 0, ...style }}>
      <div
        dir="ltr"
        data-design
        onPointerDown={onBgDown ? (e) => { if (e.target === e.currentTarget) onBgDown(e) } : undefined}
        style={{ position: 'absolute', left: 0, top: 0, width: f.w, height: f.h, transform: `scale(${scale})`, transformOrigin: '0 0', background: resolve(brand, design.bg), overflow: 'hidden' }}
      >
        {design.els.map((el) => el.hidden ? null : (
          <div
            key={el.id}
            data-el={el.id}
            onPointerDown={onElDown ? (e) => onElDown(el, e) : undefined}
            onDoubleClick={onElDouble ? () => onElDouble(el) : undefined}
            style={{ position: 'absolute', left: el.x, top: el.y, width: el.w, height: el.h, opacity: el.opacity, pointerEvents: onElDown ? 'auto' : 'none', transform: el.rot ? `rotate(${el.rot}deg)` : undefined, filter: el.shadow ? `drop-shadow(0 ${Math.round(f.w * 0.012)}px ${Math.round(f.w * 0.022)}px rgba(0,0,0,.38))` : undefined }}
          >
            <ElView el={el} brand={brand} editing={editingId === el.id} onCommit={onCommit ? (t) => onCommit(el, t) : undefined} />
          </div>
        ))}
      </div>
    </div>
  )
})

/** A preview that fits a box, for galleries and cards. */
export function Thumb({ design, brand, width, height, className }: { design: Design; brand: Brand; width?: number; height?: number; className?: string }) {
  const f = formatOf(design.formatId)
  const scale = Math.min(width ? width / f.w : Infinity, height ? height / f.h : Infinity)
  return <DesignView design={design} brand={brand} scale={scale} className={className} />
}
