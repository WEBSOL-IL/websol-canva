import { useSyncExternalStore } from 'react'
import type { Brand, Design, El } from './types'
import { DEFAULT_BRAND } from './lib/brand'
import { dbGet, dbSet } from './lib/db'
import { loadPairing } from './lib/fonts'
import { uid } from './lib/templates'

export type Panel = 'templates' | 'text' | 'photos' | 'brand'
export type Modal = 'sizes' | 'phone' | 'week' | 'case' | 'setup'

export interface State {
  ready: boolean
  brand: Brand
  setupDone: boolean
  designs: Design[]
  view: 'home' | 'editor' | 'board'
  currentId: string | null
  selId: string | null
  panel: Panel | null
  modal: Modal | null
  formatFilter: string | null
  fontTick: number
  toast: string | null
}

let state: State = {
  ready: false, brand: DEFAULT_BRAND, setupDone: false, designs: [], view: 'home', currentId: null,
  selId: null, panel: null, modal: null, formatFilter: null, fontTick: 0, toast: null,
}
const listeners = new Set<() => void>()
let past: Design[] = []
let future: Design[] = []

export const get = () => state
export function set(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const p = typeof patch === 'function' ? patch(state) : patch
  state = { ...state, ...p }
  listeners.forEach((l) => l())
  if ('brand' in p || 'designs' in p || 'setupDone' in p) scheduleSave()
}
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => sel(state))
}

let timer: ReturnType<typeof setTimeout> | undefined
function scheduleSave() {
  clearTimeout(timer)
  timer = setTimeout(() => {
    dbSet('brand', state.brand)
    dbSet('designs', state.designs.slice(0, 40))
    dbSet('setupDone', state.setupDone)
  }, 400)
}

export async function init() {
  const [brand, designs, setupDone] = await Promise.all([
    dbGet<Brand>('brand'), dbGet<Design[]>('designs'), dbGet<boolean>('setupDone'),
  ])
  state = { ...state, ready: true, brand: brand ?? DEFAULT_BRAND, designs: designs ?? [], setupDone: !!setupDone, modal: setupDone ? null : 'setup' }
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

export function openDesign(d: Design) {
  past = []; future = []
  const exists = state.designs.some((x) => x.id === d.id)
  const fresh = { ...d, updatedAt: Date.now() }
  set((s) => ({
    designs: exists ? s.designs.map((x) => (x.id === d.id ? fresh : x)) : [fresh, ...s.designs],
    currentId: d.id, view: 'editor', selId: null, modal: null, panel: null,
  }))
}

export function goHome() { set({ view: 'home', currentId: null, selId: null, panel: null }) }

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
  if (history) snapshot()
  const next = { ...fn(d), updatedAt: Date.now() }
  set((s) => ({ designs: s.designs.map((x) => (x.id === d.id ? next : x)) }))
}

export function patchEl(id: string, patch: Partial<El>, history = true) {
  patchDesign((d) => ({ ...d, els: d.els.map((e) => (e.id === id ? { ...e, ...patch } : e)) }), history)
}

export function addEl(el: Omit<El, 'id'>) {
  const id = uid()
  patchDesign((d) => ({ ...d, els: [...d.els, { ...el, id }] }))
  set({ selId: id })
}

export function removeEl(id: string) {
  patchDesign((d) => ({ ...d, els: d.els.filter((e) => e.id !== id) }))
  set({ selId: null })
}

export function duplicateEl(id: string) {
  const d = current(); const e = d?.els.find((x) => x.id === id)
  if (!e) return
  const nid = uid()
  patchDesign((dd) => ({ ...dd, els: [...dd.els, { ...e, id: nid, x: e.x + 30, y: e.y + 30 }] }))
  set({ selId: nid })
}

export function reorder(id: string, dir: 1 | -1) {
  patchDesign((d) => {
    const i = d.els.findIndex((e) => e.id === id), j = i + dir
    if (i < 0 || j < 0 || j >= d.els.length) return d
    const els = [...d.els];[els[i], els[j]] = [els[j], els[i]]
    return { ...d, els }
  })
}

export function undo() {
  const d = current(); const prev = past.pop()
  if (!d || !prev) return
  future.push(d)
  set((s) => ({ designs: s.designs.map((x) => (x.id === d.id ? prev : x)), selId: null }))
}
export function redo() {
  const d = current(); const next = future.pop()
  if (!d || !next) return
  past.push(d)
  set((s) => ({ designs: s.designs.map((x) => (x.id === d.id ? next : x)), selId: null }))
}
export const canUndo = () => past.length > 0
export const canRedo = () => future.length > 0

export function deleteDesign(id: string) {
  set((s) => ({ designs: s.designs.filter((d) => d.id !== id) }))
}

let toastTimer: ReturnType<typeof setTimeout> | undefined
export function toast(msg: string) {
  set({ toast: msg })
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => set({ toast: null }), 2600)
}
