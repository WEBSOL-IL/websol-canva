import { dbGet, dbSet } from './db'
import { fileToDataUrl } from './image'

/** Free stock photos from Pexels. The key is the user's own and stays in their browser. */
export interface StockPhoto { id: number; thumb: string; full: string; alt: string; author: string; page: string; ratio: number }

export const getKey = () => dbGet<string>('pexelsKey').then((k) => k ?? '')
export const setKey = (k: string) => dbSet('pexelsKey', k.trim())

interface Raw { id: number; width: number; height: number; url: string; alt: string; photographer: string; src: { medium: string; large2x: string } }

export class StockError extends Error {
  kind: 'key' | 'limit' | 'network'
  constructor(kind: 'key' | 'limit' | 'network') { super(kind); this.kind = kind }
}

export async function searchStock(key: string, query: string, page = 1): Promise<{ photos: StockPhoto[]; more: boolean }> {
  const q = query.trim()
  const p = new URLSearchParams({ per_page: '24', page: String(page) })
  if (q) { p.set('query', q); if (/[\u0590-\u05ff]/.test(q)) p.set('locale', 'he-IL') }
  let res: Response
  try {
    res = await fetch(`https://api.pexels.com/v1/${q ? 'search' : 'curated'}?${p}`, { headers: { Authorization: key } })
  } catch { throw new StockError('network') }
  if (res.status === 401 || res.status === 403) throw new StockError('key')
  if (res.status === 429) throw new StockError('limit')
  if (!res.ok) throw new StockError('network')
  const data = (await res.json()) as { photos: Raw[]; next_page?: string }
  return {
    more: !!data.next_page,
    photos: data.photos.map((x) => ({ id: x.id, thumb: x.src.medium, full: x.src.large2x, alt: x.alt, author: x.photographer, page: x.url, ratio: x.height / x.width })),
  }
}

/** Downloads the photo into the design itself, so it keeps working offline and in exports. */
export async function fetchStock(photo: StockPhoto): Promise<string> {
  let res: Response
  try { res = await fetch(photo.full) } catch { throw new StockError('network') }
  if (!res.ok) throw new StockError('network')
  const blob = await res.blob()
  return fileToDataUrl(new File([blob], 'stock.jpg', { type: blob.type || 'image/jpeg' }), 1600)
}
