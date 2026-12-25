import type { Format } from '../types'

export const FORMATS: Format[] = [
  { id: 'post', name: 'פוסט לאינסטגרם', w: 1080, h: 1080, platform: 'אינסטגרם', margin: 88 },
  { id: 'carousel', name: 'קרוסלה לאינסטגרם', w: 1080, h: 1350, platform: 'אינסטגרם', margin: 88 },
  { id: 'story', name: 'סטורי', w: 1080, h: 1920, platform: 'אינסטגרם', margin: 88 },
  { id: 'reels', name: 'כיסוי לרילס', w: 1080, h: 1920, platform: 'אינסטגרם', margin: 88 },
  { id: 'whatsapp', name: 'תמונה לוואטסאפ', w: 1080, h: 1350, platform: 'וואטסאפ', margin: 88 },
  { id: 'status', name: 'סטטוס לוואטסאפ', w: 1080, h: 1920, platform: 'וואטסאפ', margin: 88 },
  { id: 'youtube', name: 'תמונה ממוזערת ליוטיוב', w: 1280, h: 720, platform: 'יוטיוב', margin: 64 },
  { id: 'facebook', name: 'תמונת נושא לפייסבוק', w: 1640, h: 624, platform: 'פייסבוק', margin: 72 },
  { id: 'linkedin', name: 'פוסט ללינקדאין', w: 1200, h: 1200, platform: 'לינקדאין', margin: 96 },
  { id: 'flyer', name: 'פלייר A4', w: 1240, h: 1754, platform: 'דפוס', margin: 100 },
  { id: 'invite', name: 'הזמנה', w: 1200, h: 1680, platform: 'דפוס', margin: 100 },
  { id: 'voucher', name: 'שובר מתנה', w: 1600, h: 800, platform: 'דפוס', margin: 80 },
  { id: 'card', name: 'כרטיס ביקור', w: 1050, h: 600, platform: 'דפוס', margin: 64 },
]

export const customId = (w: number, h: number) => `custom-${Math.round(w)}x${Math.round(h)}`

export function formatOf(id: string): Format {
  const f = FORMATS.find((x) => x.id === id)
  if (f) return f
  const m = /^custom-(\d+)x(\d+)$/.exec(id)
  if (m) {
    const w = +m[1], h = +m[2]
    return { id, name: 'גודל מותאם', w, h, platform: 'מותאם', margin: Math.round(Math.min(w, h) * 0.08) }
  }
  return FORMATS[0]
}
