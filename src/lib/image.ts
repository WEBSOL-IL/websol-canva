import type { Role } from '../types'
import { lum, on, rgbToHex, hexToRgb } from './color'

const load = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const i = new Image()
  i.onload = () => res(i)
  i.onerror = rej
  i.src = src
})
const read = (file: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader()
  r.onload = () => res(r.result as string)
  r.onerror = rej
  r.readAsDataURL(file)
})

/** Reads an image file as a data URL, resized so its long side is at most `max`. */
export async function fileToDataUrl(file: File, max = 1400, keepAlpha = false): Promise<string> {
  const raw = await read(file)
  if (file.type === 'image/svg+xml') return raw
  const img = await load(raw)
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return keepAlpha || file.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.88)
}

const sat = (hex: string) => { const [r, g, b] = hexToRgb(hex); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx }
const dist = (a: string, b: string) => { const A = hexToRgb(a), B = hexToRgb(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) }

/** Pulls the main colours out of a logo and gives each a role. */
export async function extractPalette(src: string): Promise<Record<Role, string> | null> {
  try {
    const img = await load(src)
    const c = document.createElement('canvas'); c.width = c.height = 80
    const ctx = c.getContext('2d')!
    ctx.drawImage(img, 0, 0, 80, 80)
    const px = ctx.getImageData(0, 0, 80, 80).data
    const buckets = new Map<number, [number, number, number, number]>()
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 128) continue
      const key = ((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4)
      const b = buckets.get(key) ?? [0, 0, 0, 0]
      b[0] += px[i]; b[1] += px[i + 1]; b[2] += px[i + 2]; b[3]++
      buckets.set(key, b)
    }
    const all = [...buckets.values()].sort((a, b) => b[3] - a[3]).map((b) => ({ hex: rgbToHex(b[0] / b[3], b[1] / b[3], b[2] / b[3]), n: b[3] }))
    if (!all.length) return null
    // the background: the most common colour when it is near black or white, else a light paper
    const top = all[0].hex
    const l = lum(top)
    const bg = l < 0.08 || l > 0.8 ? top : '#F7F6F2'
    const vivid: string[] = []
    for (const c of all.filter((c) => sat(c.hex) > 0.35 && lum(c.hex) > 0.04 && lum(c.hex) < 0.8).sort((a, b) => b.n * sat(b.hex) - a.n * sat(a.hex))) {
      if (vivid.every((v) => dist(v, c.hex) > 70)) vivid.push(c.hex)
      if (vivid.length === 3) break
    }
    if (!vivid.length) vivid.push(lum(bg) > 0.5 ? '#2E2622' : '#FFFFFF')
    const primary = vivid[0], secondary = vivid[1] ?? primary, accent = vivid[2] ?? secondary
    return { primary, secondary, accent, bg, text: on(bg) }
  } catch {
    return null
  }
}
