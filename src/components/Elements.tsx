import { useLayoutEffect, useMemo, useRef } from 'react'
import qrcode from 'qrcode-generator'
import type { Brand, El } from '../types'
import { mix, on, resolve, solid } from '../lib/color'
import { family, pairingOf } from '../lib/fonts'
import { ICONS } from '../lib/icons'

interface P {
  el: El
  brand: Brand
  editing?: boolean
  onCommit?: (text: string) => void
}

/** Clip paths for the shapes that aren't a rounded box. */
export const CLIP: Record<string, string> = {
  triangle: 'polygon(50% 0, 100% 100%, 0 100%)',
  diamond: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)',
  pentagon: 'polygon(50% 0, 100% 38%, 82% 100%, 18% 100%, 0 38%)',
  hexagon: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)',
  star: 'polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
  arrow: 'polygon(0 30%, 60% 30%, 60% 0, 100% 50%, 60% 100%, 60% 70%, 0 70%)',
  bubble: 'polygon(0 0, 100% 0, 100% 76%, 42% 76%, 22% 100%, 24% 76%, 0 76%)',
}

export function LineEl({ el, brand }: P) {
  const sw = el.strokeW ?? 6
  const c = solid(brand, el.stroke ?? 'text')
  const y = el.h / 2
  const a = Math.max(sw * 3, 14)
  const head = (x: number, dir: 1 | -1) => (
    <polyline points={`${x - dir * a},${y - a * 0.7} ${x},${y} ${x - dir * a},${y + a * 0.7}`} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
  )
  const pad = sw / 2 + 1
  return (
    <svg width={el.w} height={el.h} style={{ display: 'block', overflow: 'visible' }}>
      <line x1={pad} y1={y} x2={el.w - pad} y2={y} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeDasharray={el.dashed ? `${sw * 2.5} ${sw * 2.5}` : undefined} />
      {(el.arrow === 'end' || el.arrow === 'both') && head(pad, -1)}
      {el.arrow === 'both' && head(el.w - pad, 1)}
    </svg>
  )
}

export function IconEl({ el, brand }: P) {
  const I = ICONS[el.icon ?? 'star']?.[0] ?? ICONS.star[0]
  const grad = el.color === 'grad'
  const s = Math.min(el.w, el.h)
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <I size={s} strokeWidth={el.strokeW ?? 1.75} color={grad ? brand.colors.primary : resolve(brand, el.color ?? 'text')} />
    </div>
  )
}

export function QrEl({ el, brand }: P) {
  const { n, path } = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(el.text || 'https://')
    q.make()
    const n = q.getModuleCount()
    let d = ''
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`
    return { n, path: d }
  }, [el.text])
  const fg = solid(brand, el.color ?? 'bg')
  const bg = resolve(brand, el.fill ?? 'white')
  return (
    <div style={{ width: '100%', height: '100%', background: bg, borderRadius: el.radius ?? 16, padding: '7%', boxSizing: 'border-box' }}>
      <svg viewBox={`0 0 ${n} ${n}`} width="100%" height="100%" shapeRendering="crispEdges" style={{ display: 'block' }}><path d={path} fill={fg} /></svg>
    </div>
  )
}

export function TableEl({ el, brand, editing, onCommit }: P) {
  const rows = el.rows ?? [['', '']]
  const draft = useRef<string[][]>(rows)
  const root = useRef<HTMLDivElement>(null)
  const picked = useRef('1-0')
  if (!editing) draft.current = rows
  // Editing starts in the cell that was double-clicked, with its text selected
  useLayoutEffect(() => {
    if (!editing) return
    const cell = root.current?.querySelector<HTMLElement>(`[data-cell="${picked.current}"]`) ?? root.current?.querySelector<HTMLElement>('[data-cell]')
    if (!cell) return
    cell.focus()
    const r = document.createRange()
    r.selectNodeContents(cell)
    const sel = getSelection()
    sel?.removeAllRanges()
    sel?.addRange(r)
  }, [editing])
  const p = pairingOf(brand.pairing)
  const cols = Math.max(...rows.map((r) => r.length))
  const fs = el.size ?? 30
  const headBg = solid(brand, el.fill ?? 'primary')
  const line = resolve(brand, 'line')
  return (
    <div
      ref={root}
      dir="rtl"
      onDoubleClickCapture={(e) => { const c = (e.target as HTMLElement).closest<HTMLElement>('[data-cell]'); if (c) picked.current = c.dataset.cell! }}
      onBlur={editing ? (e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) onCommit?.(JSON.stringify(draft.current)) } : undefined}
      style={{ width: '100%', height: '100%', display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gridAutoRows: '1fr', borderRadius: el.radius ?? 18, overflow: 'hidden', border: `2px solid ${line}`, boxSizing: 'border-box', fontFamily: family(p.body), fontSize: fs, color: resolve(brand, el.color ?? 'text'), background: resolve(brand, 'card') }}
    >
      {rows.flatMap((r, i) => Array.from({ length: cols }, (_, j) => {
        const head = el.header !== false && i === 0
        return (
          <div
            key={`${i}-${j}`}
            data-cell={`${i}-${j}`}
            contentEditable={editing}
            suppressContentEditableWarning
            onInput={editing ? (e) => { const next = draft.current.map((x) => [...x]); next[i][j] = e.currentTarget.innerText.replace(/\n/g, ' '); draft.current = next } : undefined}
            onKeyDown={editing ? (e) => { e.stopPropagation(); if (e.key === 'Escape') (e.currentTarget as HTMLElement).blur() } : undefined}
            onPointerDown={editing ? (e) => e.stopPropagation() : undefined}
            style={{ display: 'flex', alignItems: 'center', padding: `0 ${fs * 0.6}px`, borderTop: i ? `1px solid ${line}` : undefined, borderInlineStart: j ? `1px solid ${line}` : undefined, background: head ? headBg : undefined, color: head ? on(headBg) : undefined, fontWeight: head ? 700 : 400, outline: 'none', overflow: 'hidden', whiteSpace: 'nowrap', userSelect: editing ? 'text' : 'none', cursor: editing ? 'text' : undefined }}
          >
            {r[j] ?? ''}
          </div>
        )
      }))}
    </div>
  )
}

export function ChartEl({ el, brand }: P) {
  const data = el.data?.length ? el.data : [{ label: '', value: 1 }]
  const p = pairingOf(brand.pairing)
  const c = brand.colors
  const palette = [c.primary, c.secondary, c.accent, mix(c.primary, c.text, 0.45), mix(c.secondary, c.bg, 0.4), mix(c.accent, c.text, 0.4)]
  const text = resolve(brand, el.color ?? 'text')
  const muted = resolve(brand, 'muted')
  const W = el.w, H = el.h
  const fs = Math.max(14, Math.min(W, H) * 0.05)
  const font = { fontFamily: family(p.body), fontSize: fs }
  const kind = el.chart ?? 'bar'
  const max = Math.max(...data.map((d) => d.value), 1)
  const id = `g${el.id}`
  const defs = (
    <defs><linearGradient id={id} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={c.accent} /><stop offset=".55" stopColor={c.primary} /><stop offset="1" stopColor={c.secondary} /></linearGradient></defs>
  )
  if (kind === 'pie' || kind === 'donut') {
    const total = data.reduce((s, d) => s + Math.max(0, d.value), 0) || 1
    const r = Math.min(W * 0.26, H * 0.46), cx = W - r - 4, cy = H / 2
    let a = -Math.PI / 2
    const arcs = data.map((d, i) => {
      const t = (Math.max(0, d.value) / total) * Math.PI * 2
      const a2 = a + t
      const big = t > Math.PI ? 1 : 0
      const path = data.length === 1
        ? `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`
        : `M${cx} ${cy}L${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}A${r} ${r} 0 ${big} 1 ${cx + r * Math.cos(a2)} ${cy + r * Math.sin(a2)}Z`
      a = a2
      return <path key={i} d={path} fill={palette[i % palette.length]} />
    })
    const lh = fs * 1.9, y0 = cy - (data.length * lh) / 2 + lh / 2
    return (
      <svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }}>
        {arcs}
        {kind === 'donut' && <circle cx={cx} cy={cy} r={r * 0.56} fill={resolve(brand, 'bg')} />}
        {data.map((d, i) => (
          <g key={i}>
            <rect x={cx - r - fs * 2.6} y={y0 + i * lh - fs * 0.45} width={fs * 0.9} height={fs * 0.9} rx={fs * 0.2} fill={palette[i % palette.length]} />
            <text x={cx - r - fs * 3.1} y={y0 + i * lh + fs * 0.35} textAnchor="start" direction="rtl" fill={text} style={font}>{`${d.label} · ${Math.round((d.value / total) * 100)}%`}</text>
          </g>
        ))}
      </svg>
    )
  }
  const top = fs * 1.8, bottom = H - fs * 2, left = 4, right = W - 4
  const step = (right - left) / data.length
  // RTL: the first datum sits on the right
  const xOf = (i: number) => right - step * (i + 0.5)
  const yOf = (v: number) => bottom - ((bottom - top) * Math.max(0, v)) / max
  return (
    <svg width={W} height={H} style={{ display: 'block' }}>
      {defs}
      <line x1={left} x2={right} y1={bottom} y2={bottom} stroke={resolve(brand, 'line')} strokeWidth={2} />
      {kind === 'bar'
        ? data.map((d, i) => {
          const bw = step * 0.62
          return <rect key={i} x={xOf(i) - bw / 2} y={yOf(d.value)} width={bw} height={Math.max(0, bottom - yOf(d.value))} rx={Math.min(bw * 0.18, 14)} fill={`url(#${id})`} />
        })
        : (
          <>
            <polyline points={data.map((d, i) => `${xOf(i)},${yOf(d.value)}`).join(' ')} fill="none" stroke={c.primary} strokeWidth={Math.max(3, fs * 0.2)} strokeLinecap="round" strokeLinejoin="round" />
            {data.map((d, i) => <circle key={i} cx={xOf(i)} cy={yOf(d.value)} r={fs * 0.32} fill={c.secondary} />)}
          </>
        )}
      {data.map((d, i) => (
        <g key={i}>
          <text x={xOf(i)} y={yOf(d.value) - fs * 0.55} textAnchor="middle" fill={text} style={{ ...font, fontWeight: 700 }}>{d.value}</text>
          <text x={xOf(i)} y={H - fs * 0.5} textAnchor="middle" fill={muted} style={font}>{d.label}</text>
        </g>
      ))}
    </svg>
  )
}
