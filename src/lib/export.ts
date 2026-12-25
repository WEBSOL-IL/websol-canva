import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { toBlob, getFontEmbedCSS } from 'html-to-image'
import { zipSync } from 'fflate'
import type { Brand, Design } from '../types'
import { formatOf } from './formats'
import { loadPairing } from './fonts'
import { DesignView } from '../components/DesignView'

let fontCss: { key: string; css: string } | null = null

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const clean = (s: string) => s.replace(/[\\/:*?"<>|]/g, '').trim().replace(/\s+/g, '-')

export function fileName(brand: Brand, d: Design, ext = 'png') {
  const f = formatOf(d.formatId)
  return `${clean(brand.name)}-${clean(d.name)}-${f.w}x${f.h}.${ext}`
}

export interface RenderOpts { type?: 'png' | 'jpg'; scale?: number; transparent?: boolean }

/** Renders a design at its exact size, off screen, with the Hebrew fonts embedded and no selection frames. */
export async function renderPng(d: Design, brand: Brand, o: RenderOpts = {}): Promise<Blob> {
  if (o.transparent && o.type !== 'jpg') d = { ...d, bg: 'transparent' }
  const f = formatOf(d.formatId)
  await loadPairing(brand.pairing)
  const host = document.createElement('div')
  host.style.cssText = `position:fixed;left:0;top:0;width:${f.w}px;height:${f.h}px;opacity:0;pointer-events:none;z-index:-1;overflow:hidden`
  document.body.appendChild(host)
  const root = createRoot(host)
  try {
    root.render(createElement(DesignView, { design: d, brand, scale: 1 }))
    await wait(60)
    await document.fonts.ready
    await Promise.all(Array.from(host.querySelectorAll('img')).map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())))
    await wait(60)
    const node = host.firstElementChild as HTMLElement
    if (!fontCss || fontCss.key !== brand.pairing) fontCss = { key: brand.pairing, css: await getFontEmbedCSS(node) }
    const jpg = o.type === 'jpg'
    const opts = { width: f.w, height: f.h, pixelRatio: o.scale ?? 1, fontEmbedCSS: fontCss.css, cacheBust: false, type: jpg ? 'image/jpeg' : 'image/png', quality: 0.92, backgroundColor: jpg ? '#ffffff' : undefined }
    await toBlob(node, opts) // the first pass warms the image cache; Safari needs it
    const blob = await toBlob(node, opts)
    if (!blob) throw new Error('export failed')
    return blob
  } finally {
    root.unmount()
    host.remove()
  }
}

export function save(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

export interface ExportOpts extends RenderOpts { format: 'png' | 'jpg' | 'pdf' }

/** Downloads the pages of one design: a single file, a ZIP of images, or one PDF with a page per page. */
export async function exportDesign(pages: Design[], base: Design, brand: Brand, o: ExportOpts, onProgress?: (n: number) => void) {
  const f = formatOf(base.formatId)
  if (o.format === 'pdf') {
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF({ unit: 'px', format: [f.w, f.h], orientation: f.w > f.h ? 'landscape' : 'portrait', hotfixes: ['px_scaling'], compress: true })
    let n = 0
    for (const p of pages) {
      const blob = await renderPng(p, brand, { type: 'jpg', scale: o.scale })
      if (n) pdf.addPage([f.w, f.h], f.w > f.h ? 'landscape' : 'portrait')
      pdf.addImage(new Uint8Array(await blob.arrayBuffer()), 'JPEG', 0, 0, f.w, f.h, undefined, 'FAST')
      onProgress?.(++n)
    }
    save(pdf.output('blob'), fileName(brand, base, 'pdf'))
    return
  }
  const opts: RenderOpts = { type: o.format, scale: o.scale, transparent: o.transparent }
  if (pages.length === 1) {
    save(await renderPng(pages[0], brand, opts), fileName(brand, base, o.format))
    onProgress?.(1)
    return
  }
  const files: Record<string, Uint8Array> = {}
  let n = 0
  for (const p of pages) {
    const blob = await renderPng(p, brand, opts)
    files[`${String(n + 1).padStart(2, '0')}-${fileName(brand, base, o.format)}`] = new Uint8Array(await blob.arrayBuffer())
    onProgress?.(++n)
  }
  const zip = zipSync(files, { level: 0 })
  save(new Blob([zip.buffer as ArrayBuffer], { type: 'application/zip' }), `${clean(brand.name)}-${clean(base.name)}.zip`)
}

export async function downloadZip(items: { design: Design; name?: string }[], brand: Brand, zipName: string, onProgress?: (n: number) => void) {
  const files: Record<string, Uint8Array> = {}
  let n = 0
  for (const it of items) {
    const blob = await renderPng(it.design, brand)
    let name = it.name ?? fileName(brand, it.design)
    while (files[name]) name = name.replace(/\.png$/, '-2.png')
    files[name] = new Uint8Array(await blob.arrayBuffer())
    onProgress?.(++n)
  }
  const zip = zipSync(files, { level: 0 })
  save(new Blob([zip.buffer as ArrayBuffer], { type: 'application/zip' }), `${clean(zipName)}.zip`)
}
