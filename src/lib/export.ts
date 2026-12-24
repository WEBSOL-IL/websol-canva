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

export function fileName(brand: Brand, d: Design) {
  const f = formatOf(d.formatId)
  return `${clean(brand.name)}-${clean(d.name)}-${f.w}x${f.h}.png`
}

/** Renders a design at its exact size, off screen, with the Hebrew fonts embedded and no selection frames. */
export async function renderPng(d: Design, brand: Brand): Promise<Blob> {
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
    const opts = { width: f.w, height: f.h, pixelRatio: 1, fontEmbedCSS: fontCss.css, cacheBust: false }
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

export async function downloadPng(d: Design, brand: Brand) {
  save(await renderPng(d, brand), fileName(brand, d))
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
