import { useSyncExternalStore } from 'react'
import type { Brand, Design, El, Page } from './types'
import { DEFAULT_BRAND } from './lib/brand'
import { dbGet, dbSet } from './lib/db'
import { loadPairing } from './lib/fonts'
import { formatOf } from './lib/formats'
import { uid } from './lib/templates'

export type Panel = 'templates' | 'elements' | 'text' | 'photos' | 'layers' | 'brand'
export type Modal = 'sizes' | 'phone' | 'week' | 'case' | 'setup' | 'export' | 'keys'

export interface State {
  ready: boolean
  brand: Brand
  setupDone: boolean
  designs: Design[]
  folders: string[]
  view: 'home' | 'editor' | 'board'
  currentId: string | null
  selIds: string[]
  panel: Panel | null
  modal: Modal | null
  formatFilter: string | null
  fontTick: number
  toast: string | null
}

let state: State = {
  ready: false, brand: DEFAULT_BRAND, setupDone: false, designs: [], folders: [], view: 'home', currentId: null,
  selIds: [], panel: null, modal: null, formatFilter: null, fontTick: 0, toast: null,
}
const listeners = new Set<() => void>()
let past: Design[] = []
let future: Design[] = []
let clipboard: El[] = []

export const get = () => state
export function set(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const p = typeof patch === 'function' ? patch(state) : patch
  state = { ...state, ...p }
  listeners.forEach((l) => l())
  if ('brand' in p || 'designs' in p || 'setupDone' in p || 'folders' in p) scheduleSave()
}
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => sel(state))
}

let timer: ReturnType<typeof setTimeout> | undefined
function scheduleSave() {
  clearTimeout(timer)
  timer = setTimeout(() => {
    dbSet('brand', state.brand)
    dbSet('designs', state.designs.slice(0, 60))
    dbSet('setupDone', state.setupDone)
    dbSet('folders', state.folders)
  }, 400)
}

export async function init() {
  const [brand, designs, setupDone, folders] = await Promise.all([
    dbGet<Brand>('brand'), dbGet<Design[]>('designs'), dbGet<boolean>('setupDone'), dbGet<string[]>('folders'),
  ])
  state = { ...state, ready: true, brand: brand ?? DEFAULT_BRAND, designs: designs ?? [], folders: folders ?? [], setupDone: !!setupDone, modal: setupDone ? null : 'setup' }
  listeners.forEach((l) => l())
  const tick = () => set((s) => ({ fontTick: s.fontTick + 1 }))
  loadPairing(state.brand.pairing).then(tick)
  document.fonts.addEventListener?.('loadingdone', tick)
}

export function setBrand(patch: Partial<Brand>) {
  set((s) => ({ brand: { ...s.brand, ...patch } }))
  if (patch.pairing) loadPairing(patch.pairing).then(() => set((s) => ({ fontTick: s.fontTick + 1 })))
}

export const current = (s: State = state) => s.designs.find((d) => d.id === s.currentId) ?? null
export const selected = (d: Design | null = current(), ids: string[] = state.selIds) => (d ? d.els.filter((e) => ids.includes(e.id)) : [])

export function openDesign(d: Design) {
  past = []; future = []
  const exists = state.designs.some((x) => x.id === d.id)
  const fresh = { ...d, updatedAt: Date.now() }
  set((s) => ({
    designs: exists ? s.designs.map((x) => (x.id === d.id ? fresh : x)) : [fresh, ...s.designs],
    currentId: d.id, view: 'editor', selIds: [], modal: null, panel: null,
  }))
}

export function goHome() { set({ view: 'home', currentId: null, selIds: [], panel: null }) }

/** Call once before a change (or a drag) to make it undoable. */
export function snapshot() {
  const d = current()
  if (!d) return
  past.push(d)
  if (past.length > 80) past.shift()
  future = []
}

export function patchDesign(fn: (d: Design) => Design, history = true) {
  const d = current()
  if (!d) return
  const next = fn(d)
  if (next === d) return
  if (history) snapshot()
  const stamped = { ...next, updatedAt: Date.now() }
  set((s) => ({ designs: s.designs.map((x) => (x.id === d.id ? stamped : x)) }))
}

export function patchEl(id: string, patch: Partial<El>, history = true) {
  patchDesign((d) => ({ ...d, els: d.els.map((e) => (e.id === id ? { ...e, ...patch } : e)) }), history)
}

/** Patches every selected element. */
export function patchSel(patch: Partial<El> | ((e: El) => Partial<El>), history = true) {
  const ids = state.selIds
  patchDesign((d) => ({ ...d, els: d.els.map((e) => (ids.includes(e.id) ? { ...e, ...(typeof patch === 'function' ? patch(e) : patch) } : e)) }), history)
}

export function addEl(el: Omit<El, 'id'>) {
  const id = uid()
  patchDesign((d) => ({ ...d, els: [...d.els, { ...el, id }] }))
  set({ selIds: [id] })
}

export function addEls(els: Omit<El, 'id'>[], grouped = false) {
  const g = grouped ? uid() : undefined
  const fresh = els.map((e) => ({ ...e, id: uid(), group: g ?? e.group }))
  patchDesign((d) => ({ ...d, els: [...d.els, ...fresh] }))
  set({ selIds: fresh.map((e) => e.id) })
}

export function removeEl(id: string) {
  patchDesign((d) => ({ ...d, els: d.els.filter((e) => e.id !== id) }))
  set((s) => ({ selIds: s.selIds.filter((x) => x !== id) }))
}

export function removeSel() {
  const ids = state.selIds
  if (!ids.length) return
  patchDesign((d) => ({ ...d, els: d.els.filter((e) => !ids.includes(e.id) || e.locked) }))
  set({ selIds: [] })
}

function clone(els: El[], dx: number, dy: number): El[] {
  const groups = new Map<string, string>()
  return els.map((e) => {
    let group = e.group
    if (group) { if (!groups.has(group)) groups.set(group, uid()); group = groups.get(group) }
    return { ...e, id: uid(), group, x: e.x + dx, y: e.y + dy, locked: false }
  })
}

export function duplicateSel(offset = 30) {
  const src = selected()
  if (!src.length) return
  const fresh = clone(src, offset, offset)
  patchDesign((d) => ({ ...d, els: [...d.els, ...fresh] }))
  set({ selIds: fresh.map((e) => e.id) })
}

export function copySel() {
  const src = selected()
  if (src.length) clipboard = src
  return src.length
}
export function paste() {
  if (!clipboard.length || !current()) return
  const fresh = clone(clipboard, 30, 30)
  clipboard = fresh
  patchDesign((d) => ({ ...d, els: [...d.els, ...fresh] }))
  set({ selIds: fresh.map((e) => e.id) })
}

export function selectAll() {
  const d = current()
  if (d) set({ selIds: d.els.filter((e) => !e.locked && !e.hidden).map((e) => e.id) })
}

export function groupSel() {
  const ids = state.selIds
  if (ids.length < 2) return
  const g = uid()
  patchDesign((d) => ({ ...d, els: d.els.map((e) => (ids.includes(e.id) ? { ...e, group: g } : e)) }))
}
export function ungroupSel() {
  const ids = state.selIds
  patchDesign((d) => ({ ...d, els: d.els.map((e) => (ids.includes(e.id) && e.group ? { ...e, group: undefined } : e)) }))
}

export type Order = 'front' | 'back' | 'up' | 'down'
export function reorderSel(how: Order) {
  const ids = state.selIds
  if (!ids.length) return
  patchDesign((d) => {
    const pick = d.els.filter((e) => ids.includes(e.id))
    const rest = d.els.filter((e) => !ids.includes(e.id))
    if (how === 'front') return { ...d, els: [...rest, ...pick] }
    if (how === 'back') return { ...d, els: [...pick, ...rest] }
    const els = [...d.els]
    const idx = els.map((e, i) => (ids.includes(e.id) ? i : -1)).filter((i) => i >= 0)
    if (how === 'up') {
      for (const i of idx.reverse()) if (i < els.length - 1 && !ids.includes(els[i + 1].id)) [els[i], els[i + 1]] = [els[i + 1], els[i]]
    } else {
      for (const i of idx) if (i > 0 && !ids.includes(els[i - 1].id)) [els[i], els[i - 1]] = [els[i - 1], els[i]]
    }
    return { ...d, els }
  })
}

export function moveLayer(id: string, dir: 1 | -1) {
  patchDesign((d) => {
    const i = d.els.findIndex((e) => e.id === id), j = i + dir
    if (i < 0 || j < 0 || j >= d.els.length) return d
    const els = [...d.els];[els[i], els[j]] = [els[j], els[i]]
    return { ...d, els }
  })
}

export type Align = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'
const bounds = (els: El[]) => {
  const x1 = Math.min(...els.map((e) => e.x)), y1 = Math.min(...els.map((e) => e.y))
  const x2 = Math.max(...els.map((e) => e.x + e.w)), y2 = Math.max(...els.map((e) => e.y + e.h))
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }
}

/** One element aligns to the page, several align to each other. */
export function alignSel(a: Align) {
  const d = current(); const els = selected().filter((e) => !e.locked)
  if (!d || !els.length) return
  const f = formatOf(d.formatId)
  const b = els.length > 1 ? bounds(els) : { x: 0, y: 0, w: f.w, h: f.h }
  patchSel((e) => {
    if (e.locked) return {}
    switch (a) {
      case 'left': return { x: Math.round(b.x) }
      case 'center': return { x: Math.round(b.x + (b.w - e.w) / 2) }
      case 'right': return { x: Math.round(b.x + b.w - e.w) }
      case 'top': return { y: Math.round(b.y) }
      case 'middle': return { y: Math.round(b.y + (b.h - e.h) / 2) }
      case 'bottom': return { y: Math.round(b.y + b.h - e.h) }
    }
  })
}

export function distributeSel(axis: 'x' | 'y') {
  const els = selected().filter((e) => !e.locked)
  if (els.length < 3) return
  const size = axis === 'x' ? 'w' : 'h'
  const sorted = [...els].sort((p, q) => p[axis] - q[axis])
  const first = sorted[0], last = sorted[sorted.length - 1]
  const total = sorted.reduce((s, e) => s + e[size], 0)
  const gap = (last[axis] + last[size] - first[axis] - total) / (sorted.length - 1)
  const pos = new Map<string, number>()
  let at = first[axis]
  for (const e of sorted) { pos.set(e.id, Math.round(at)); at += e[size] + gap }
  patchSel((e) => (pos.has(e.id) ? { [axis]: pos.get(e.id) } : {}))
}

// ───── pages ─────
export function allPages(d: Design): Page[] {
  const pages = d.pages ?? [{ id: 'p0', bg: d.bg, els: d.els }]
  const i = d.pageIndex ?? 0
  return pages.map((p, k) => (k === i ? { ...p, bg: d.bg, els: d.els } : p))
}
/** Each page as a design of its own, for previews and export. */
export function pageDesigns(d: Design): Design[] {
  const pages = allPages(d)
  if (pages.length === 1) return [d]
  return pages.map((p, k) => ({ ...d, id: `${d.id}-p${k}`, name: `${d.name}-${k + 1}`, bg: p.bg, els: p.els, pages: undefined, pageIndex: undefined }))
}
const show = (d: Design, pages: Page[], i: number): Design => ({ ...d, pages, pageIndex: i, bg: pages[i].bg, els: pages[i].els })

export function gotoPage(i: number) {
  patchDesign((d) => { const pages = allPages(d); return i >= 0 && i < pages.length && i !== (d.pageIndex ?? 0) ? show(d, pages, i) : d }, false)
  set({ selIds: [] })
}
export function addPage(copy = false) {
  patchDesign((d) => {
    const pages = allPages(d); const i = d.pageIndex ?? 0
    const fresh: Page = copy ? { id: uid(), bg: d.bg, els: clone(d.els, 0, 0).map((e, k) => ({ ...e, locked: d.els[k].locked })) } : { id: uid(), bg: d.bg, els: [] }
    const next = [...pages.slice(0, i + 1), fresh, ...pages.slice(i + 1)]
    return show(d, next, i + 1)
  })
  set({ selIds: [] })
}
export function deletePage(i: number) {
  patchDesign((d) => {
    const pages = allPages(d)
    if (pages.length < 2) return d
    const next = pages.filter((_, k) => k !== i)
    const cur = d.pageIndex ?? 0
    return show(d, next, cur > i ? cur - 1 : Math.min(cur, next.length - 1))
  })
  set({ selIds: [] })
}

export function undo() {
  const d = current(); const prev = past.pop()
  if (!d || !prev) return
  future.push(d)
  set((s) => ({ designs: s.designs.map((x) => (x.id === d.id ? prev : x)), selIds: [] }))
}
export function redo() {
  const d = current(); const next = future.pop()
  if (!d || !next) return
  past.push(d)
  set((s) => ({ designs: s.designs.map((x) => (x.id === d.id ? next : x)), selIds: [] }))
}
export const canUndo = () => past.length > 0
export const canRedo = () => future.length > 0

// ───── the design library ─────
export function deleteDesign(id: string) {
  set((s) => ({ designs: s.designs.filter((d) => d.id !== id) }))
}
export function duplicateDesign(id: string) {
  const d = state.designs.find((x) => x.id === id)
  if (d) set((s) => ({ designs: [{ ...d, id: uid(), name: `${d.name} (עותק)`, updatedAt: Date.now() }, ...s.designs] }))
}
export function moveDesign(id: string, folder: string | undefined) {
  set((s) => ({ designs: s.designs.map((d) => (d.id === id ? { ...d, folder } : d)) }))
}
export function addFolder(name: string) {
  const n = name.trim()
  if (n && !state.folders.includes(n)) set((s) => ({ folders: [...s.folders, n] }))
}
export function removeFolder(name: string) {
  set((s) => ({ folders: s.folders.filter((f) => f !== name), designs: s.designs.map((d) => (d.folder === name ? { ...d, folder: undefined } : d)) }))
}

let toastTimer: ReturnType<typeof setTimeout> | undefined
export function toast(msg: string) {
  set({ toast: msg })
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => set({ toast: null }), 2600)
}
