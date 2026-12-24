import type { Design, El, Kind, Template } from '../types'
import { formatOf } from './formats'

type P = Partial<Omit<El, 'id'>>
export type Raw = Omit<El, 'id'>

export const T = (text: string, x: number, y: number, w: number, h: number, size: number, o: P = {}): Raw =>
  ({ type: 'text', text, x, y, w, h, size, font: 'body', color: 'text', align: 'right', ...o })
export const H = (text: string, x: number, y: number, w: number, h: number, size: number, o: P = {}): Raw =>
  T(text, x, y, w, h, size, { font: 'head', ...o })
export const S = (x: number, y: number, w: number, h: number, fill?: string, o: P = {}): Raw =>
  ({ type: 'shape', x, y, w, h, fill, ...o })
export const I = (src: number, x: number, y: number, w: number, h: number, o: P = {}): Raw =>
  ({ type: 'image', src, x, y, w, h, shape: 'rect', slot: 'img', ...o })
export const L = (x: number, y: number, s = 64): Raw => ({ type: 'logo', x, y, w: Math.round(s * 1.6), h: s })
/** a pill button: one text element with its own background */
export const B = (text: string, x: number, y: number, w: number, h: number, o: P = {}): Raw =>
  T(text, x, y, w, h, 34, { align: 'center', valign: 'middle', weight: 700, bg: 'grad', color: 'on-grad', radius: 999, slot: 'cta', ...o })
export const glow = (x: number, y: number, d: number, fill = 'primary', opacity = 0.35): Raw =>
  S(x, y, d, d, fill, { radius: 9999, blur: Math.round(d * 0.26), opacity })
const tag = (text: string, x: number, y: number, w: number, o: P = {}): Raw =>
  T(text, x, y, w, Math.round((o.size ?? 30) * 1.55), 30, { color: 'accent', weight: 700, ls: 2, slot: 'tag', ...o })
const foot = (x: number, y: number, w: number, o: P = {}): Raw =>
  T('{name}', x, y, w, 40, 24, { color: 'muted', weight: 700, ls: 6, ...o })
const GR: P = { weight: 700, effect: 'gradient', ltr: true, align: 'center', valign: 'middle', lh: 1, slot: 'num' }

const tpl = (id: string, name: string, kind: Kind, bg: string, els: Raw[]): Template =>
  ({ id, formatId: id.split('-')[0], name, kind, bg, els })

const ADDRESS = 'רחוב הדוגמה 12, תל אביב'

export const TEMPLATES: Template[] = [
  // ───────── פוסט לאינסטגרם 1080×1080 ─────────
  tpl('post-project', 'פרויקט חדש', 'photo', 'bg', [
    I(0, 0, 0, 1080, 700),
    S(0, 696, 1080, 6, 'grad'),
    L(88, 72),
    tag('פרויקט חדש באוויר', 88, 744, 904),
    H('אפליקציית הזמנות למסעדה', 88, 794, 904, 112, 88, { slot: 'title' }),
    T('אפיון, עיצוב ופיתוח מלא · החל מ-₪4,900', 88, 912, 904, 54, 36, { color: 'muted', slot: 'sub' }),
    foot(88, 992, 904),
  ]),
  tpl('post-webinar', 'וובינר', 'headline', 'bg', [
    glow(-260, -260, 760, 'primary', 0.4),
    I(1, 88, 150, 380, 600, { shape: 'arch' }),
    tag('וובינר חינם', 520, 160, 472),
    H('אוטומציות AI לעסק שלכם', 520, 212, 472, 330, 96, { slot: 'title' }),
    T('איך לחסוך 10 שעות עבודה בשבוע, בלי לגייס אף עובד', 520, 556, 472, 110, 34, { color: 'muted', slot: 'sub' }),
    T('יום שלישי · 20:00 · בזום', 520, 690, 472, 50, 34, { weight: 700, slot: 'detail' }),
    B('להרשמה', 692, 786, 300, 84),
    L(88, 912),
    foot(520, 926, 472),
  ]),
  tpl('post-quote', 'ציטוט', 'headline', 'grad', [
    T('”', 88, 80, 904, 380, 300, { font: 'head', color: 'on-grad', opacity: 0.35, lh: 1 }),
    H('קוד טוב הוא קוד שהעסק שלכם לא צריך לחשוב עליו', 88, 330, 904, 470, 104, { color: 'on-grad', valign: 'middle', slot: 'title' }),
    S(872, 852, 120, 6, 'on-grad'),
    T('{name} · {slogan}', 88, 884, 904, 44, 28, { color: 'on-grad', weight: 700, ls: 2, slot: 'sub' }),
  ]),
  tpl('post-sale', 'מבצע סוף שנה', 'number', 'bg', [
    glow(240, 120, 600, 'primary', 0.42),
    tag('מבצע סוף שנה', 88, 104, 904, { align: 'center', ls: 4 }),
    T('30%', 88, 160, 904, 430, 380, GR),
    H('הנחה על אפיון מערכת', 88, 606, 904, 112, 88, { align: 'center', slot: 'title' }),
    T('לעסקים שסוגרים פרויקט עד 31.12', 88, 726, 904, 54, 36, { align: 'center', color: 'muted', slot: 'sub' }),
    B('דברו איתנו', 390, 818, 300, 84),
    L(489, 940, 56),
  ]),
  tpl('post-testimonial', 'המלצה', 'headline', 'bg', [
    glow(560, -300, 700, 'secondary', 0.22),
    T('★★★★★', 88, 116, 904, 76, 54, { color: 'accent', ls: 8 }),
    H('תוך חודש המערכת החליפה שלוש טבלאות אקסל ויום עבודה שלם של תיאומים', 88, 216, 904, 420, 76, { slot: 'title' }),
    I(2, 832, 690, 160, 160, { shape: 'circle' }),
    T('מיכל לוי', 300, 706, 500, 56, 42, { weight: 700, slot: 'sub' }),
    T('מנכ״לית רשת קליניקות · מערכת ניהול תורים', 200, 768, 600, 48, 30, { color: 'muted', slot: 'detail' }),
    S(88, 904, 904, 2, 'line'),
    L(88, 938, 56),
    foot(520, 948, 472),
  ]),
  tpl('post-beforeafter', 'לפני ואחרי', 'photo', 'bg', [
    H('מאקסל לדשבורד חי', 88, 92, 904, 112, 88, { slot: 'title' }),
    I(0, 552, 244, 440, 540, { radius: 28 }),
    I(1, 88, 244, 440, 540, { radius: 28 }),
    B('לפני', 798, 268, 170, 60, { size: 28, bg: 'bg', color: 'text', slot: undefined }),
    B('אחרי', 334, 268, 170, 60, { size: 28, slot: undefined }),
    T('שלושה שבועות עבודה, אפס הזנה ידנית', 88, 822, 904, 54, 36, { color: 'muted', slot: 'sub' }),
    L(88, 938, 56),
    foot(520, 948, 472),
  ]),
  tpl('post-holiday', 'חנוכה שמח', 'headline', 'bg', [
    glow(190, 240, 700, 'primary', 0.3),
    tag('חג אורים', 88, 96, 904, { align: 'center', ls: 6 }),
    H('חנוכה שמח', 88, 146, 904, 160, 136, { align: 'center', slot: 'title' }),
    ...Array.from({ length: 9 }, (_, i) => {
      const x = 260 + i * 70, sh = i === 4, hh = sh ? 220 : 150
      return [
        S(x - 13, 660 - hh, 26, hh, i % 2 ? 'accent' : 'primary', { radius: 13 }),
        S(x - 13, 660 - hh - 46, 26, 36, 'secondary', { radius: 18 }),
      ]
    }).flat(),
    S(230, 660, 620, 18, 'grad', { radius: 9 }),
    S(531, 678, 18, 62, 'primary'),
    S(440, 736, 200, 18, 'grad', { radius: 9 }),
    T('בחג אנחנו זמינים בימים א׳-ה׳, 9:00-14:00', 88, 810, 904, 54, 36, { align: 'center', color: 'muted', slot: 'sub' }),
    L(489, 912, 56),
    foot(88, 984, 904, { align: 'center' }),
  ]),

  // ───────── קרוסלה 1080×1350 ─────────
  tpl('carousel-open', 'פתיחת קרוסלה', 'photo', 'bg', [
    glow(-300, -200, 800, 'primary', 0.3),
    tag('1/5 · מדריך קצר', 88, 104, 904),
    H('5 תהליכים שכל עסק צריך לאוטמט', 88, 160, 904, 370, 120, { slot: 'title' }),
    I(3, 88, 570, 904, 540, { radius: 36 }),
    T('החליקו לשקופית הבאה ←', 88, 1156, 904, 50, 34, { weight: 700, slot: 'sub' }),
    L(88, 1238, 56),
    foot(520, 1248, 472),
  ]),
  tpl('carousel-faq', 'שאלות נפוצות', 'headline', 'bg', [
    tag('3/5 · שאלות נפוצות', 88, 104, 904),
    H('שואלים אותנו הרבה', 88, 160, 904, 130, 104, { slot: 'title' }),
    ...[
      ['כמה זמן לוקח לבנות אפליקציה?', 'רוב הפרויקטים עולים לאוויר תוך 4 עד 8 שבועות, כולל אפיון ובדיקות.'],
      ['צריך לדעת מראש מה אני רוצה?', 'לא. מתחילים בפגישת אפיון של שעה ויוצאים ממנה עם תוכנית עבודה ומחיר.'],
      ['מה קורה אחרי ההשקה?', 'אנחנו נשארים: תחזוקה, שיפורים ותמיכה בוואטסאפ בימים א׳-ה׳.'],
    ].flatMap(([q, a], i) => {
      const y = 340 + i * 280
      return [
        S(88, y, 904, 2, 'line'),
        T(q, 88, y + 36, 904, 60, 44, { weight: 700 }),
        T(a, 88, y + 106, 904, 140, 34, { color: 'muted' }),
      ]
    }),
    L(88, 1238, 56),
    foot(520, 1248, 472),
  ]),
  tpl('carousel-steps', 'ארבעה שלבים', 'number', 'bg', [
    glow(500, -300, 800, 'secondary', 0.2),
    tag('4/5 · איך זה עובד', 88, 104, 904),
    H('ארבעה שלבים מרעיון למוצר', 88, 160, 904, 240, 104, { slot: 'title' }),
    ...[
      ['אפיון', 'פגישה אחת, מסמך אחד, מחיר סגור'],
      ['עיצוב', 'מסכים שאפשר ללחוץ עליהם לפני שנכתבת שורת קוד'],
      ['פיתוח', 'גרסה עובדת כל שבוע, בלי הפתעות בסוף'],
      ['השקה', 'עולים לאוויר, מודדים ומשפרים'],
    ].flatMap(([a, b], i) => {
      const y = 450 + i * 190
      return [
        T(String(i + 1), 896, y, 96, 96, 46, { align: 'center', valign: 'middle', weight: 700, bg: 'grad', color: 'on-grad', radius: 999, ltr: true }),
        T(a, 88, y - 2, 776, 54, 42, { weight: 700 }),
        T(b, 88, y + 54, 776, 48, 31, { color: 'muted' }),
      ]
    }),
    L(88, 1238, 56),
    foot(520, 1248, 472),
  ]),

  // ───────── סטורי 1080×1920 (טקסט בין 250 ל-1580) ─────────
  tpl('story-product', 'מוצר חדש', 'photo', 'bg', [
    I(4, 0, 0, 1080, 1130),
    S(0, 1100, 1080, 820, 'card'),
    S(0, 1100, 1080, 6, 'grad'),
    L(88, 270),
    tag('חדש אצלנו', 88, 1160, 904, { size: 32 }),
    H('בוט וואטסאפ שסוגר לכם פגישות', 88, 1214, 904, 190, 88, { slot: 'title' }),
    T('עונה ללקוחות, מתאם ביומן ומעדכן את ה-CRM. החל מ-₪2,400', 88, 1408, 560, 150, 32, { color: 'muted', slot: 'sub' }),
    B('לפרטים', 692, 1484, 300, 84),
  ]),
  tpl('story-signup', 'פתיחת הרשמה', 'headline', 'bg', [
    glow(-320, 120, 860, 'secondary', 0.25),
    L(88, 270),
    tag('ההרשמה נפתחה', 88, 400, 904, { size: 34 }),
    H('סדנת AI מעשית לבעלי עסקים', 88, 458, 904, 340, 116, { slot: 'title' }),
    S(88, 850, 904, 480, 'card', { radius: 40 }),
    ...[
      ['מתי', 'יום חמישי, 14.1 · 18:00-21:00'],
      ['איפה', `${ADDRESS} · קומה 3`],
      ['כמה', '₪390 · 20 מקומות בלבד'],
    ].flatMap(([a, b], i) => [
      T(a, 136, 896 + i * 144, 808, 40, 28, { color: 'accent', weight: 700 }),
      T(b, 136, 938 + i * 144, 808, 58, 40, { weight: 700 }),
    ]),
    B('לפרטים', 340, 1410, 400, 96, { size: 38 }),
  ]),
  tpl('story-tips', 'טיפ מהצוות', 'headline', 'bg', [
    L(88, 270),
    tag('טיפ מהצוות', 88, 400, 904, { size: 34 }),
    H('3 סימנים שהגיע הזמן לאוטומציה', 88, 458, 904, 250, 104, { slot: 'title' }),
    ...[
      ['מעתיקים נתונים ביד', 'אם אותו מידע מוקלד פעמיים, מחשב יכול לעשות את זה במקומכם'],
      ['לידים הולכים לאיבוד', 'פנייה שלא נענתה תוך שעה שווה חצי'],
      ['הכל תלוי באדם אחד', 'כשהוא בחופש, העסק נעצר'],
    ].flatMap(([a, b], i) => {
      const y = 780 + i * 250
      return [
        S(88, y, 904, 2, 'line'),
        T(a, 88, y + 38, 904, 60, 46, { color: 'primary', weight: 700 }),
        T(b, 88, y + 106, 904, 100, 33, { color: 'muted' }),
      ]
    }),
  ]),
  tpl('story-oneplusone', '1+1', 'number', 'bg', [
    glow(140, 300, 800, 'primary', 0.3),
    tag('מבצע השקה', 88, 300, 904, { align: 'center', size: 34, ls: 4 }),
    S(140, 390, 800, 620, 'card', { radius: 56 }),
    T('1+1', 140, 390, 800, 620, 340, GR),
    H('בונים אתר, מקבלים אוטומציה', 88, 1070, 904, 230, 92, { align: 'center', slot: 'title' }),
    T('לסוגרים עד סוף החודש: אוטומציית לידים מתנה, בשווי ₪1,800', 88, 1320, 904, 100, 34, { align: 'center', color: 'muted', slot: 'sub' }),
    B('לפרטים', 340, 1462, 400, 96, { size: 38 }),
  ]),
  tpl('story-countdown', 'ספירה לאחור', 'number', 'bg', [
    glow(140, 500, 800, 'secondary', 0.22),
    tag('עוד רגע זה קורה', 88, 320, 904, { align: 'center', size: 34, ls: 4 }),
    H('משיקים מוצר חדש', 88, 380, 904, 270, 120, { align: 'center', slot: 'title' }),
    ...[['03', 'ימים'], ['12', 'שעות'], ['45', 'דקות']].flatMap(([n, l], i) => {
      const x = 716 - i * 314
      return [
        S(x, 730, 276, 340, 'card', { radius: 36 }),
        T(n, x, 750, 276, 230, 150, { align: 'center', valign: 'middle', weight: 700, ltr: true, lh: 1 }),
        T(l, x, 986, 276, 50, 30, { align: 'center', color: 'muted' }),
      ]
    }),
    T('יום ראשון, 3.1 בשעה 10:00', 88, 1130, 904, 56, 38, { align: 'center', slot: 'sub' }),
    B('הזכירו לי', 340, 1250, 400, 96, { size: 38 }),
    L(489, 1440, 64),
  ]),
  tpl('story-launch', 'השקה', 'photo', 'bg', [
    L(88, 276, 56),
    tag('השקה · ינואר', 300, 284, 692, { size: 34 }),
    H('הדור הבא של מערכות ההזמנות', 88, 350, 904, 340, 112, { slot: 'title' }),
    I(2, 190, 730, 700, 720, { shape: 'arch' }),
    T('מערכת אחת במקום חמש. בקרוב אצלכם', 88, 1490, 904, 56, 36, { color: 'muted', align: 'center', slot: 'sub' }),
  ]),
  tpl('story-poll', 'סקר', 'photo', 'bg', [
    L(88, 276, 56),
    tag('סקר זריז', 300, 284, 692, { size: 34 }),
    H('מה הייתם בונים קודם?', 88, 350, 904, 250, 108, { slot: 'title' }),
    I(2, 552, 650, 440, 620, { radius: 32 }),
    I(1, 88, 650, 440, 620, { radius: 32 }),
    B('אפליקציה', 592, 1300, 360, 84, { slot: undefined }),
    B('דשבורד', 128, 1300, 360, 84, { slot: undefined }),
    T('עונים בהודעה ומקבלים הצעה', 88, 1440, 904, 50, 34, { color: 'muted', align: 'center', slot: 'sub' }),
  ]),

  // ───────── כיסוי לרילס 1080×1920 ─────────
  tpl('reels-cover', 'כיסוי לרילס', 'photo', 'bg', [
    I(0, 0, 0, 1080, 1920, { veil: 0.72 }),
    L(489, 560, 64),
    tag('פרק 3', 88, 690, 904, { align: 'center', size: 38, ls: 6 }),
    H('איך בנינו CRM בשבועיים', 88, 764, 904, 400, 132, { align: 'center', slot: 'title' }),
    foot(88, 1210, 904, { align: 'center', color: 'text' }),
  ]),

  // ───────── תמונה לוואטסאפ 1080×1350 ─────────
  tpl('whatsapp-openhouse', 'יום פתוח', 'photo', 'bg', [
    I(3, 0, 0, 1080, 600),
    S(0, 596, 1080, 6, 'grad'),
    L(88, 72),
    tag('אתם מוזמנים', 88, 660, 904, { size: 32 }),
    H('יום פתוח במשרד החדש', 88, 714, 904, 230, 100, { slot: 'title' }),
    T('יום חמישי, 14.1 · 16:00-20:00', 88, 962, 904, 56, 42, { weight: 700, slot: 'detail' }),
    T(`${ADDRESS} · קומה 3`, 88, 1028, 904, 50, 34, { color: 'muted', slot: 'sub' }),
    T('קפה, דמואים חיים וייעוץ קצר על חשבוננו', 88, 1100, 904, 50, 32, { color: 'muted' }),
    foot(88, 1244, 904),
  ]),
  tpl('whatsapp-hours', 'שעות פעילות', 'headline', 'bg', [
    L(88, 96),
    H('שעות פעילות', 88, 196, 904, 140, 120, { slot: 'title' }),
    T('כדי שתדעו מתי אנחנו עונים הכי מהר', 88, 340, 904, 50, 34, { color: 'muted', slot: 'sub' }),
    S(88, 440, 904, 620, 'card', { radius: 40 }),
    ...[['ראשון עד חמישי', '9:00-18:00'], ['שישי וערבי חג', '9:00-13:00'], ['שבת', 'סגור'], ['תמיכה דחופה', 'בוואטסאפ']].flatMap(([a, b], i) => {
      const y = 492 + i * 142
      return [
        T(a, 444, y, 500, 60, 40, { weight: 700 }),
        T(b, 136, y, 300, 60, 40, { align: 'left', color: 'accent', weight: 700 }),
        ...(i < 3 ? [S(136, y + 100, 808, 2, 'line')] : []),
      ]
    }),
    T('שלחו הודעה בכל שעה, נחזור אליכם בבוקר', 88, 1110, 904, 50, 32, { color: 'muted' }),
    foot(88, 1244, 904),
  ]),
  tpl('whatsapp-morning', 'בוקר טוב', 'headline', 'bg', [
    S(140, 130, 800, 930, 'soft', { shape: 'arch' }),
    H('כל מערכת גדולה מתחילה משורה אחת', 200, 380, 680, 440, 100, { align: 'center', valign: 'middle', slot: 'title' }),
    T('בוקר טוב', 200, 870, 680, 60, 44, { align: 'center', color: 'accent', weight: 700, ls: 4, slot: 'sub' }),
    L(489, 1120, 64),
    foot(88, 1220, 904, { align: 'center' }),
  ]),
  tpl('whatsapp-moving', 'עוברים משרד', 'headline', 'bg', [
    glow(-300, 700, 800, 'primary', 0.3),
    tag('הודעה חשובה', 88, 116, 904, { size: 32 }),
    H('עברנו משרד', 88, 172, 904, 150, 128, { slot: 'title' }),
    T('אותו צוות, אותו טלפון, יותר מקום לקפה', 88, 330, 904, 50, 34, { color: 'muted', slot: 'sub' }),
    S(88, 450, 904, 340, 'card', { radius: 40 }),
    T('הכתובת החדשה', 136, 500, 808, 44, 30, { color: 'accent', weight: 700 }),
    H(ADDRESS, 136, 556, 808, 110, 84, { slot: 'detail' }),
    T('קומה 3 · כניסה מהחניון', 136, 684, 808, 50, 34, { color: 'muted' }),
    T('החל מיום ראשון, 3.1', 88, 850, 904, 60, 44, { weight: 700 }),
    I(3, 88, 950, 904, 230, { radius: 32 }),
    L(88, 1234, 56),
    foot(520, 1244, 472),
  ]),
  tpl('whatsapp-reminder', 'תזכורת', 'headline', 'bg', [
    tag('תזכורת', 88, 116, 904, { size: 32 }),
    H('מחר נפגשים', 88, 172, 904, 150, 128, { slot: 'title' }),
    S(88, 390, 904, 720, 'card', { radius: 40 }),
    ...[['מתי', 'יום שלישי בשעה 10:00'], ['איפה', ADDRESS], ['מה להביא', 'גישה למערכות ורשימת שאלות'], ['חניה', 'חניון הבניין, שעתיים עלינו']].flatMap(([a, b], i) => {
      const y = 440 + i * 166
      return [
        T(a, 136, y, 808, 40, 28, { color: 'accent', weight: 700 }),
        T(b, 136, y + 44, 808, 60, 40, { weight: 700 }),
        ...(i < 3 ? [S(136, y + 134, 808, 2, 'line')] : []),
      ]
    }),
    L(88, 1234, 56),
    foot(520, 1244, 472),
  ]),

  // ───────── סטטוס לוואטסאפ 1080×1920 ─────────
  tpl('status-today', 'רק היום', 'number', 'primary', [
    tag('רק היום', 88, 330, 904, { align: 'center', color: 'on-primary', size: 44, ls: 6 }),
    T('20%', 88, 420, 904, 520, 400, { ...GR, effect: 'none', color: 'on-primary' }),
    H('הנחה על חבילת אוטומציה', 88, 980, 904, 230, 96, { align: 'center', color: 'on-primary', slot: 'title' }),
    T('לפניות שמגיעות בוואטסאפ עד 22:00', 88, 1230, 904, 56, 38, { align: 'center', color: 'on-primary', opacity: 0.85, slot: 'sub' }),
    B('שלחו הודעה', 340, 1360, 400, 96, { size: 38, bg: 'on-primary', color: 'primary' }),
  ]),
  tpl('status-shabbat', 'שבת שלום', 'photo', 'bg', [
    glow(140, 240, 800, 'primary', 0.35),
    I(5, 290, 340, 500, 500, { shape: 'circle' }),
    H('שבת שלום', 88, 910, 904, 200, 160, { align: 'center', slot: 'title' }),
    T('חוזרים אליכם ביום ראשון ב-9:00', 88, 1130, 904, 56, 40, { align: 'center', color: 'muted', slot: 'sub' }),
    L(489, 1300, 64),
  ]),

  // ───────── יוטיוב 1280×720 ─────────
  tpl('youtube-guide', 'מדריך', 'photo', 'bg', [
    I(0, 0, 0, 580, 720),
    B('מדריך למתחילים', 896, 84, 320, 62, { size: 27, slot: 'tag' }),
    H('בונים אפליקציה בלי לכתוב קוד', 640, 186, 576, 330, 100, { slot: 'title' }),
    T('מהרעיון ועד ההשקה ב-20 דקות', 640, 536, 576, 50, 32, { color: 'muted', slot: 'sub' }),
    L(1127, 612, 56),
  ]),
  tpl('youtube-list', 'רשימה', 'number', 'bg', [
    glow(700, 60, 600, 'primary', 0.4),
    T('5', 780, 40, 436, 640, 560, GR),
    H('כלי AI שחוסכים לי שעות', 64, 150, 700, 320, 108, { slot: 'title' }),
    T('ואחד שהפסקתי להשתמש בו', 264, 486, 500, 50, 34, { color: 'muted', slot: 'sub' }),
  ]),
  tpl('youtube-live', 'שידור חי', 'headline', 'bg', [
    glow(-200, 300, 700, 'secondary', 0.3),
    B('בשידור חי', 986, 76, 230, 62, { size: 27, bg: 'secondary', color: 'on-secondary', slot: 'tag' }),
    H('שאלות ותשובות על אוטומציות לעסקים', 164, 176, 1052, 310, 108, { slot: 'title' }),
    T('יום רביעי · 20:30', 364, 520, 852, 60, 44, { weight: 700, slot: 'sub' }),
    L(64, 76, 56),
  ]),
  tpl('youtube-vlog', 'וולוג', 'photo', 'bg', [
    I(1, 640, 0, 640, 720),
    tag('וולוג', 64, 84, 520, { size: 32, ls: 6 }),
    H('שבוע בחיי סוכנות פיתוח', 64, 146, 520, 330, 100, { slot: 'title' }),
    T('לקוח חדש, באג אחד ודדליין', 64, 496, 520, 50, 32, { color: 'muted', slot: 'sub' }),
  ]),

  // ───────── פייסבוק 1640×624 ─────────
  tpl('facebook-cover', 'תמונת נושא', 'photo', 'bg', [
    I(3, 0, 0, 720, 624),
    glow(1100, -300, 700, 'primary', 0.3),
    L(1453, 96, 72),
    H('{name}', 800, 196, 768, 130, 116, { slot: 'title' }),
    T('{slogan}', 800, 330, 768, 50, 36, { color: 'accent', weight: 700, slot: 'sub' }),
    T('אפליקציות, אוטומציות והטמעת AI לעסקים', 800, 392, 768, 50, 32, { color: 'muted' }),
  ]),

  // ───────── לינקדאין 1200×1200 ─────────
  tpl('linkedin-hiring', 'דרושים', 'headline', 'bg', [
    glow(-300, -300, 800, 'primary', 0.35),
    tag('אנחנו מגייסים', 96, 110, 1008, { size: 32 }),
    H('מגייסים מפתח/ת פולסטאק', 96, 168, 1008, 270, 116, { slot: 'title' }),
    ...['משרה מלאה, היברידי, תל אביב', 'שנתיים ניסיון ב-React וב-Node', 'בונים מוצרים אמיתיים ללקוחות אמיתיים', 'צוות קטן, בלי ישיבות מיותרות'].flatMap((b, i) => [
      S(1080, 500 + i * 104, 24, 24, 'grad', { radius: 999 }),
      T(b, 96, 482 + i * 104, 956, 60, 40),
    ]),
    B('שלחו קורות חיים', 744, 966, 360, 90, { slot: 'cta' }),
    L(96, 983, 56),
  ]),
  tpl('linkedin-year', 'שנה במספרים', 'number', 'bg', [
    tag('סיכום 2026', 96, 110, 1008, { size: 32 }),
    H('שנה במספרים', 96, 168, 1008, 150, 124, { slot: 'title' }),
    ...[['42', 'פרויקטים באוויר'], ['130', 'אוטומציות פעילות'], ['28', 'לקוחות חדשים']].flatMap(([n, c], i) => {
      const x = 804 - i * 354
      return [
        S(x, 390, 300, 340, 'card', { radius: 32 }),
        T(n, x, 410, 300, 210, 130, { ...GR, slot: undefined }),
        T(c, x, 636, 300, 50, 31, { align: 'center', color: 'muted' }),
      ]
    }),
    T('תודה לכל מי שנתן לנו לבנות לו משהו', 96, 810, 1008, 60, 42, { slot: 'sub' }),
    S(96, 960, 1008, 2, 'line'),
    L(96, 1002, 56),
    foot(604, 1012, 500),
  ]),

  // ───────── פלייר A4 1240×1754 ─────────
  tpl('flyer-workshop', 'פלייר סדנה', 'photo', 'bg', [
    glow(-300, -300, 900, 'primary', 0.3),
    L(100, 96, 72),
    tag('סדנה מעשית', 400, 108, 740, { size: 36 }),
    H('בונים סוכן AI ראשון לעסק', 100, 220, 1040, 330, 140, { slot: 'title' }),
    I(4, 100, 600, 1040, 580, { radius: 40 }),
    ...[['מתי', 'יום חמישי, 14.1 · 18:00'], ['איפה', ADDRESS], ['כמה', '₪390 כולל חומרים']].flatMap(([a, b], i) => {
      const x = 800 - i * 350
      return [
        T(a, x, 1240, 340, 44, 30, { color: 'accent', weight: 700 }),
        T(b, x, 1288, 340, 110, 32, { weight: 700 }),
      ]
    }),
    S(100, 1450, 1040, 2, 'line'),
    T('להרשמה: שלחו "סדנה" בוואטסאפ 050-000-0000', 100, 1490, 1040, 60, 40, { weight: 700, slot: 'sub' }),
    foot(100, 1620, 1040),
  ]),
  tpl('flyer-prices', 'מחירון', 'headline', 'bg', [
    L(100, 96, 72),
    H('מחירון 2027', 100, 190, 1040, 170, 140, { slot: 'title' }),
    ...[
      ['אפליקציות', [['אפליקציית ווב', '₪14,900'], ['אפליקציית מובייל', '₪24,900'], ['דף נחיתה', '₪2,900']]],
      ['אוטומציות', [['חיבור לידים ל-CRM', '₪1,800'], ['בוט וואטסאפ', '₪2,400'], ['דוחות אוטומטיים', '₪1,200']]],
      ['בינה מלאכותית', [['הטמעת עוזר AI', '₪4,900'], ['סדנה לצוות', '₪3,200'], ['ליווי חודשי', '₪1,900']]],
    ].flatMap(([name, rows], i) => {
      const y0 = 410 + i * 400
      return [
        T(name as string, 100, y0, 1040, 50, 36, { color: 'accent', weight: 700, ls: 2 }),
        ...(rows as string[][]).flatMap(([a, b], j) => [
          T(a, 440, y0 + 72 + j * 92, 700, 56, 40),
          T(b, 100, y0 + 72 + j * 92, 320, 56, 40, { align: 'left', weight: 700, ltr: true }),
          S(100, y0 + 144 + j * 92, 1040, 2, 'line'),
        ]),
      ]
    }),
    T('המחירים לפני מע״מ וכוללים אפיון, בדיקות וחודש תמיכה', 100, 1630, 1040, 50, 30, { color: 'muted', slot: 'sub' }),
  ]),

  // ───────── הזמנה 1200×1680 ─────────
  tpl('invite-opening', 'הזמנה לפתיחה', 'headline', 'bg', [
    glow(200, 300, 800, 'primary', 0.25),
    S(40, 40, 1120, 1600, undefined, { stroke: 'primary', strokeW: 3, radius: 24 }),
    S(64, 64, 1072, 1552, undefined, { stroke: 'line', strokeW: 2, radius: 14 }),
    L(536, 190, 80),
    tag('אתם מוזמנים', 100, 340, 1000, { align: 'center', size: 38, ls: 8 }),
    H('ערב השקה\nלמשרד החדש\nשל {name}', 100, 430, 1000, 520, 150, { align: 'center', slot: 'title' }),
    S(540, 1004, 120, 4, 'grad'),
    T('יום חמישי · 14 בינואר 2027 · 19:30', 100, 1054, 1000, 60, 44, { align: 'center', weight: 700, slot: 'detail' }),
    T(ADDRESS, 100, 1126, 1000, 50, 36, { align: 'center', color: 'muted', slot: 'sub' }),
    T('אישור הגעה בוואטסאפ עד 10.1', 100, 1380, 1000, 50, 32, { align: 'center', color: 'muted' }),
  ]),

  // ───────── שובר מתנה 1600×800 ─────────
  tpl('voucher-gift', 'שובר מתנה', 'number', 'bg', [
    glow(-200, 100, 700, 'primary', 0.3),
    S(40, 40, 1520, 720, undefined, { stroke: 'primary', strokeW: 4, dashed: true, radius: 32 }),
    S(640, 110, 2, 580, 'line'),
    L(1385, 110, 72),
    tag('שובר מתנה', 720, 230, 780, { size: 36, ls: 6 }),
    H('שעת ייעוץ AI לעסק', 720, 292, 780, 240, 110, { slot: 'title' }),
    T('פגישה אחד על אחד עם מומחה אוטומציות', 720, 546, 780, 50, 32, { color: 'muted', slot: 'sub' }),
    foot(720, 650, 780),
    T('₪450', 100, 160, 480, 230, 170, GR),
    T('בתוקף עד 30.6.2027', 100, 410, 480, 44, 30, { align: 'center', color: 'muted' }),
    B('WS-2027-AI', 170, 500, 340, 80, { bg: 'card', color: 'text', size: 32, ltr: true, slot: undefined }),
  ]),

  // ───────── כרטיס ביקור 1050×600 ─────────
  tpl('card-front', 'כרטיס ביקור', 'headline', 'bg', [
    S(750, 0, 300, 600, 'card'),
    S(748, 0, 4, 600, 'grad'),
    L(828, 255, 90),
    H('ישראל ישראלי', 64, 100, 620, 96, 76, { slot: 'title' }),
    T('מייסד ומנהל פיתוח', 64, 200, 620, 44, 30, { color: 'accent', weight: 700, slot: 'sub' }),
    S(64, 284, 620, 2, 'line'),
    T('050-000-0000', 64, 322, 620, 44, 30, { ltr: true }),
    T('hello@example.co.il', 64, 372, 620, 44, 30, { ltr: true }),
    T('www.example.co.il', 64, 422, 620, 44, 30, { ltr: true }),
    T(ADDRESS, 64, 472, 620, 44, 30, { color: 'muted' }),
  ]),
  tpl('card-back', 'כרטיס ביקור, גב', 'headline', 'bg', [
    glow(225, 0, 600, 'primary', 0.4),
    L(405, 130, 150),
    H('{name}', 64, 312, 922, 110, 92, { align: 'center', slot: 'title' }),
    T('{slogan}', 64, 430, 922, 44, 30, { align: 'center', color: 'accent', weight: 700, ls: 2, slot: 'sub' }),
  ]),
]

let seq = 0
export const uid = () => `${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`
export const withIds = (els: Raw[]): El[] => els.map((e) => ({ ...e, id: uid() }))

export function instantiate(t: Template): Design {
  return { id: uid(), name: t.name, formatId: t.formatId, templateId: t.id, kind: t.kind, bg: t.bg, els: withIds(t.els), updatedAt: Date.now() }
}

export const templatesOf = (formatId: string) => TEMPLATES.filter((t) => t.formatId === formatId)

/** The same design in another format: the template of the same kind there, with this design's texts and photos. */
export function resize(d: Design, formatId: string): Design {
  if (formatId === d.formatId) return { ...d, id: uid(), els: d.els.map((e) => ({ ...e, id: uid() })) }
  const list = templatesOf(formatId)
  const t = list.find((x) => x.kind === d.kind) ?? list[0]
  const out = instantiate(t)
  const texts = new Map<string, string>()
  for (const e of d.els) if (e.type === 'text' && e.slot && e.text && !texts.has(e.slot)) texts.set(e.slot, e.text)
  const imgs = d.els.filter((e) => e.type === 'image').map((e) => e.src)
  let k = 0
  out.els = out.els.map((e) => {
    if (e.type === 'text' && e.slot && texts.has(e.slot)) return { ...e, text: texts.get(e.slot) }
    if (e.type === 'image' && imgs.length) return { ...e, src: imgs[k++ % imgs.length] }
    return e
  })
  out.name = `${d.name} · ${formatOf(formatId).name}`
  return out
}
