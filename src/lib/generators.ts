import type { Design } from '../types'
import { B, H, I, L, S, T, glow, uid, withIds, type Raw } from './templates'

export const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']

export const WEEK_SAMPLE = [
  'פרויקט חדש עלה לאוויר: מערכת הזמנות לרשת מסעדות',
  'טיפ: אוטומציה אחת שחוסכת שעתיים ביום',
  'קוד טוב הוא קוד שהלקוח לא מרגיש',
  'מאחורי הקלעים: ככה נראה ספרינט אצלנו',
  'וובינר ביום חמישי ב-20:00: AI לעסקים קטנים',
  'שלושה סימנים שהאקסל שלכם צריך להפוך למערכת',
  'שבת שלום, נחים וחוזרים עם רעיונות חדשים',
].join('\n')

const post = (name: string, kind: Design['kind'], bg: string, els: Raw[]): Design =>
  ({ id: uid(), name, formatId: 'post', kind, bg, els: withIds(els), updatedAt: Date.now() })

const foot = (x: number, y: number, w: number, o = {}) => T('{name}', x, y, w, 40, 24, { color: 'muted', weight: 700, ls: 6, ...o })
const day = (d: string, x: number, y: number, o = {}) => B(`יום ${d}`, x, y, 220, 60, { size: 28, slot: 'tag', ...o })

/** Seven lines become seven Instagram posts, each day in its own design. */
export function weekPosts(lines: string[]): Design[] {
  const layouts: ((d: string, t: string) => Design)[] = [
    (d, t) => post(d, 'photo', 'bg', [
      I(0, 0, 0, 1080, 610), S(0, 606, 1080, 6, 'grad'), day(d, 772, 80),
      H(t, 88, 664, 904, 290, 84, { slot: 'title' }), L(88, 80, 56), foot(88, 992, 904),
    ]),
    (d, t) => post(d, 'headline', 'bg', [
      glow(-260, -260, 760, 'primary', 0.42), day(d, 772, 96, { bg: 'card', color: 'text' }),
      H(t, 88, 220, 904, 600, 116, { valign: 'middle', slot: 'title' }),
      S(88, 880, 904, 2, 'line'), L(88, 928, 56), foot(520, 938, 472),
    ]),
    (d, t) => post(d, 'headline', 'grad', [
      T('”', 88, 60, 904, 380, 300, { font: 'head', color: 'on-grad', opacity: 0.35, lh: 1 }),
      H(t, 88, 310, 904, 500, 108, { color: 'on-grad', valign: 'middle', slot: 'title' }),
      T(`יום ${d} · {name}`, 88, 892, 904, 44, 28, { color: 'on-grad', weight: 700, ls: 2 }),
    ]),
    (d, t) => post(d, 'number', 'bg', [
      glow(240, 60, 600, 'secondary', 0.3),
      H(d, 60, 110, 960, 400, 330, { align: 'center', valign: 'middle', effect: 'gradient', lh: 1.1 }),
      T(t, 128, 560, 824, 260, 50, { align: 'center', weight: 700, slot: 'title' }),
      L(489, 900, 56), foot(88, 980, 904, { align: 'center' }),
    ]),
    (d, t) => post(d, 'photo', 'bg', [
      I(4, 88, 130, 380, 640, { shape: 'arch' }), day(d, 772, 140),
      H(t, 520, 240, 472, 520, 88, { valign: 'middle', slot: 'title' }),
      S(88, 850, 904, 2, 'line'), L(88, 912, 56), foot(520, 922, 472),
    ]),
    (d, t) => post(d, 'headline', 'primary', [
      S(64, 64, 952, 952, 'bg', { radius: 56 }), day(d, 716, 136),
      H(t, 136, 250, 808, 520, 100, { valign: 'middle', slot: 'title' }),
      L(136, 860, 56), foot(520, 870, 424),
    ]),
    (d, t) => post(d, 'photo', 'bg', [
      I(3, 0, 0, 1080, 1080, { veil: 0.72 }), day(d, 430, 170),
      H(t, 108, 280, 864, 520, 112, { align: 'center', valign: 'middle', slot: 'title' }),
      foot(88, 900, 904, { align: 'center', color: 'text' }),
    ]),
  ]
  return DAYS.map((d, i) => layouts[i](d, (lines[i] ?? '').trim() || `יום ${d}`))
}

export interface CaseFields {
  client: string
  built: string
  challenge: string
  solution: string
  number: string
  numberLabel: string
  quote: string
}

export const CASE_SAMPLE: CaseFields = {
  client: 'רשת קפה שכונתי',
  built: 'מערכת הזמנות ומלאי אחת לשישה סניפים',
  challenge: 'שישה סניפים, שש טבלאות אקסל ואף אחד לא ידע כמה חלב נשאר. הזמנות מהספקים נעשו בטלפון, ופעם בשבוע משהו נגמר באמצע משמרת.',
  solution: 'בנינו אפליקציה אחת לכל הסניפים: ספירת מלאי מהטלפון, הזמנה אוטומטית לספק כשהמלאי יורד, ודשבורד למנהלת הרשת.',
  number: '70%',
  numberLabel: 'פחות זמן על הזמנות מלאי, כבר בחודש הראשון',
  quote: 'בפעם הראשונה אני יודעת מה קורה בכל הסניפים בלי להרים טלפון',
}

const slide = (name: string, kind: Design['kind'], bg: string, els: Raw[]): Design =>
  ({ id: uid(), name, formatId: 'carousel', kind, bg, els: withIds(els), updatedAt: Date.now() })
const stag = (t: string) => T(t, 88, 104, 904, 46, 30, { color: 'accent', weight: 700, ls: 2, slot: 'tag' })
const sfoot = (): Raw[] => [L(88, 1238, 56), foot(520, 1248, 472)]
const big = (n: string): Raw => T(n, 88, 150, 400, 300, 240, { weight: 700, effect: 'gradient', ltr: true, align: 'left', lh: 1, opacity: 0.9 })

/** A filled form becomes a five-slide case study carousel. */
export function caseStudy(c: CaseFields): Design[] {
  return [
    slide('קייס סטאדי 1 · פתיחה', 'photo', 'bg', [
      glow(-300, -200, 800, 'primary', 0.32), stag('קייס סטאדי · 1/5'),
      H(c.built, 88, 160, 904, 300, 96, { slot: 'title' }),
      T(`נבנה עבור ${c.client}`, 88, 470, 904, 50, 36, { color: 'muted', slot: 'sub' }),
      I(1, 88, 570, 904, 540, { shape: 'browser' }),
      T('החליקו לסיפור המלא ←', 88, 1156, 904, 50, 34, { weight: 700 }), ...sfoot(),
    ]),
    slide('קייס סטאדי 2 · האתגר', 'headline', 'bg', [
      stag('האתגר · 2/5'), big('01'),
      H('מאיפה התחלנו', 88, 470, 904, 130, 104, { slot: 'title' }),
      S(872, 620, 120, 6, 'grad'),
      T(c.challenge, 88, 670, 904, 500, 48, { lh: 1.5, slot: 'sub' }), ...sfoot(),
    ]),
    slide('קייס סטאדי 3 · הפתרון', 'headline', 'bg', [
      glow(500, -300, 800, 'secondary', 0.2), stag('הפתרון · 3/5'), big('02'),
      H('מה בנינו', 88, 470, 904, 130, 104, { slot: 'title' }),
      S(872, 620, 120, 6, 'grad'),
      T(c.solution, 88, 670, 904, 500, 48, { lh: 1.5, slot: 'sub' }), ...sfoot(),
    ]),
    slide('קייס סטאדי 4 · התוצאה', 'number', 'bg', [
      glow(240, 160, 600, 'primary', 0.42), stag('התוצאה · 4/5'),
      T(c.number, 88, 190, 904, 420, 340, { weight: 700, effect: 'gradient', ltr: true, align: 'center', valign: 'middle', lh: 1, slot: 'num' }),
      H(c.numberLabel, 88, 630, 904, 230, 76, { align: 'center', slot: 'title' }),
      S(88, 900, 904, 300, 'card', { radius: 36 }),
      T(`"${c.quote}"`, 136, 930, 808, 170, 36, { valign: 'middle', lh: 1.45, slot: 'sub' }),
      T(c.client, 136, 1124, 808, 44, 28, { color: 'accent', weight: 700 }),
      foot(88, 1256, 904, { align: 'center' }),
    ]),
    slide('קייס סטאדי 5 · סיום', 'headline', 'grad', [
      T('5/5', 88, 104, 904, 46, 30, { color: 'on-grad', weight: 700, ls: 2 }),
      H('רוצים תוצאה כזאת גם אצלכם?', 88, 360, 904, 380, 124, { color: 'on-grad', valign: 'middle', slot: 'title' }),
      T('פגישת אפיון ראשונה עלינו. שעה אחת, תוכנית עבודה ומחיר.', 88, 770, 904, 120, 40, { color: 'on-grad', slot: 'sub' }),
      B('דברו איתנו', 632, 940, 360, 96, { size: 38, bg: 'on-grad', color: 'primary' }),
      T('{name} · {slogan}', 88, 1240, 904, 44, 28, { color: 'on-grad', weight: 700, ls: 2 }),
    ]),
  ]
}
