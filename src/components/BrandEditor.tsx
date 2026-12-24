import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ImagePlus, Trash2, Upload } from 'lucide-react'
import type { Brand, Role } from '../types'
import { PALETTES, ROLE_NAMES, ROLE_ORDER, DEFAULT_BRAND } from '../lib/brand'
import { PAIRINGS, family, loadPairing } from '../lib/fonts'
import { extractPalette, fileToDataUrl } from '../lib/image'
import { TEMPLATES, instantiate } from '../lib/templates'
import { set, setBrand, useStore } from '../store'
import { Thumb } from './DesignView'
import { GradBtn, ICON, Label, SoftBtn } from './ui'

export function NameFields() {
  const brand = useStore((s) => s.brand)
  return (
    <div className="space-y-3">
      <div><Label>שם העסק</Label><input className="field" value={brand.name} onChange={(e) => setBrand({ name: e.target.value })} /></div>
      <div><Label>סלוגן</Label><input className="field" value={brand.slogan} onChange={(e) => setBrand({ slogan: e.target.value })} /></div>
    </div>
  )
}

export function LogoField({ onPalette }: { onPalette?: (p: Record<Role, string>) => void }) {
  const brand = useStore((s) => s.brand)
  const input = useRef<HTMLInputElement>(null)
  const pick = async (f?: File) => {
    if (!f) return
    const url = await fileToDataUrl(f, 800, true)
    setBrand({ logo: url })
    const p = await extractPalette(url)
    if (p) onPalette?.(p)
  }
  return (
    <div className="flex items-center gap-4">
      <div className="w-28 h-20 rounded-2xl flex items-center justify-center p-3 border border-black/5" style={{ background: brand.colors.bg }}>
        {brand.logo ? <img src={brand.logo} alt="" className="max-w-full max-h-full object-contain" /> : <span className="text-xs" style={{ color: brand.colors.text }}>אין לוגו</span>}
      </div>
      <div className="flex flex-col gap-2">
        <SoftBtn onClick={() => input.current?.click()}><Upload {...ICON} />העלאת לוגו</SoftBtn>
        {brand.logo && <button className="text-xs text-neutral-500 hover:text-neutral-800 text-start" onClick={() => setBrand({ logo: null })}>בלי לוגו, רק אות ראשונה</button>}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
    </div>
  )
}

export function PaletteChips({ extra }: { extra?: { name: string; colors: Record<Role, string> } | null }) {
  const brand = useStore((s) => s.brand)
  const list = extra ? [extra, ...PALETTES] : PALETTES
  return (
    <div className="flex flex-wrap gap-2">
      {list.map((p) => {
        const on = ROLE_ORDER.every((r) => p.colors[r].toLowerCase() === brand.colors[r].toLowerCase())
        return (
          <button key={p.name} onClick={() => setBrand({ colors: p.colors })} className={`flex items-center gap-2 rounded-full border bg-white ps-1.5 pe-3 py-1.5 text-xs transition ${on ? 'border-[#a35cf2] shadow-[0_0_0_3px_rgba(163,92,242,.15)]' : 'border-neutral-200 hover:border-neutral-300'}`}>
            <span className="flex -space-x-1 rtl:space-x-reverse">
              {ROLE_ORDER.map((r) => <i key={r} className="w-4 h-4 rounded-full border border-white" style={{ background: p.colors[r] }} />)}
            </span>
            {p.name}
          </button>
        )
      })}
    </div>
  )
}

export function ColorFields() {
  const brand = useStore((s) => s.brand)
  return (
    <div className="grid grid-cols-5 gap-2">
      {ROLE_ORDER.map((r) => (
        <label key={r} className="flex flex-col items-center gap-1.5 cursor-pointer">
          <span className="relative w-full h-14 rounded-xl border border-black/10 overflow-hidden" style={{ background: brand.colors[r] }}>
            <input type="color" value={brand.colors[r]} onChange={(e) => setBrand({ colors: { ...brand.colors, [r]: e.target.value } })} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
          </span>
          <span className="text-xs font-medium">{ROLE_NAMES[r]}</span>
          <span className="text-[10px] text-neutral-500 num uppercase" dir="ltr">{brand.colors[r]}</span>
        </label>
      ))}
    </div>
  )
}

export function PairingCards() {
  const brand = useStore((s) => s.brand)
  useStore((s) => s.fontTick)
  useEffect(() => { PAIRINGS.forEach((p) => loadPairing(p.id)) }, [])
  return (
    <div className="grid grid-cols-2 gap-2">
      {PAIRINGS.map((p) => {
        const on = brand.pairing === p.id
        return (
          <button key={p.id} onClick={() => setBrand({ pairing: p.id })} className={`relative text-start rounded-2xl border bg-white p-3 transition ${on ? 'border-[#a35cf2] shadow-[0_0_0_3px_rgba(163,92,242,.15)]' : 'border-neutral-200 hover:border-neutral-300'}`}>
            {on && <span className="absolute top-2 end-2 grad w-5 h-5 rounded-full flex items-center justify-center"><Check size={12} strokeWidth={3} /></span>}
            <div className="truncate leading-tight" style={{ fontFamily: family(p.head), fontWeight: p.headWeight, fontSize: 26 * p.factor }}>{brand.name || 'סטודיו'}</div>
            <div className="text-xs text-neutral-600 truncate mt-1" style={{ fontFamily: family(p.body) }}>מעצבים בעברית</div>
            <div className="text-[11px] text-neutral-400 mt-2">{p.name}</div>
          </button>
        )
      })}
    </div>
  )
}

export function PhotosField() {
  const brand = useStore((s) => s.brand)
  const input = useRef<HTMLInputElement>(null)
  const add = async (files: FileList | null) => {
    if (!files) return
    const room = 8 - brand.photos.length
    const urls = await Promise.all(Array.from(files).slice(0, room).map((f) => fileToDataUrl(f)))
    setBrand({ photos: [...brand.photos, ...urls] })
  }
  return (
    <div>
      <div className="grid grid-cols-4 gap-2">
        {brand.photos.map((p, i) => (
          <div key={i} className="relative group aspect-square rounded-xl overflow-hidden bg-neutral-100">
            <img src={p} alt="" className="w-full h-full object-cover" />
            <button title="הסרה" onClick={() => setBrand({ photos: brand.photos.filter((_, j) => j !== i) })} className="absolute top-1 end-1 w-6 h-6 rounded-lg bg-white/90 items-center justify-center hidden group-hover:flex"><Trash2 size={13} /></button>
          </div>
        ))}
        {brand.photos.length < 8 && (
          <button onClick={() => input.current?.click()} className="aspect-square rounded-xl bg-white border border-neutral-200 flex flex-col items-center justify-center gap-1 text-[11px] text-neutral-500 hover:border-[#a35cf2] hover:text-[#7c4ddb] transition">
            <ImagePlus {...ICON} />העלאה
          </button>
        )}
      </div>
      <p className="text-[11px] text-neutral-400 mt-2 num">{brand.photos.length} מתוך 8. התבניות משתמשות בתמונות לפי הסדר</p>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
    </div>
  )
}

const PREVIEW = instantiate(TEMPLATES.find((t) => t.id === 'post-webinar')!)

/** First entry: three short steps, with a live post in the brand beside them. */
export function BrandSetup() {
  const brand = useStore((s) => s.brand)
  const [step, setStep] = useState(0)
  const [fromLogo, setFromLogo] = useState<Record<Role, string> | null>(null)
  useEffect(() => {
    if (brand.logo === DEFAULT_BRAND.logo) extractPalette('./logo-original.jpg').then((p) => p && setFromLogo(p))
  }, []) // eslint-disable-line
  const finish = () => set({ setupDone: true, modal: null, view: 'board' })
  const steps = ['שם וסלוגן', 'לוגו', 'צבעים וכתב']
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center gap-10 p-8 bg-[#f8f8f6]/80 backdrop-blur-md">
      <div className="glass pop rounded-[28px] w-[520px] max-h-[92vh] flex flex-col">
        <div className="px-8 pt-7">
          <div className="flex items-center justify-between">
            <div className="text-xs text-neutral-500 num">שלב {step + 1} מתוך 3</div>
            <button className="text-xs text-neutral-500 hover:text-neutral-900" onClick={finish}>דילוג</button>
          </div>
          <div className="flex gap-1.5 mt-3">
            {steps.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'grad' : 'bg-black/10'}`} />)}
          </div>
          <h2 className="text-2xl font-semibold mt-6">{['נעים להכיר, איך קוראים לעסק?', 'הלוגו שלכם', 'הצבעים והכתב'][step]}</h2>
          <p className="text-sm text-neutral-500 mt-1.5">
            {['מילאנו את הפרטים שלכם. אפשר לשנות, וכל שינוי נראה מיד בפוסט שלצד.', 'העלו קובץ, והסטודיו יחלץ ממנו את הצבעים המרכזיים.', 'לכל צבע יש תפקיד. כל התבניות יתעדכנו לפי הבחירה.'][step]}
          </p>
        </div>
        <div className="px-8 py-6 overflow-auto thin space-y-5">
          {step === 0 && <NameFields />}
          {step === 1 && (
            <>
              <LogoField onPalette={setFromLogo} />
              {fromLogo && (
                <div className="rounded-2xl bg-white border border-neutral-200 p-4">
                  <Label>הצבעים שמצאנו בלוגו</Label>
                  <div className="flex gap-2 mb-3">{ROLE_ORDER.map((r) => <span key={r} className="h-9 flex-1 rounded-lg border border-black/10" style={{ background: fromLogo[r] }} />)}</div>
                  <SoftBtn onClick={() => setBrand({ colors: fromLogo })}>שימוש בצבעים האלה</SoftBtn>
                </div>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <ColorFields />
              <div><Label>פלטות מוכנות</Label><PaletteChips extra={fromLogo ? { name: 'מהלוגו', colors: fromLogo } : null} /></div>
              <div><Label>זוגות פונטים</Label><PairingCards /></div>
            </>
          )}
        </div>
        <div className="px-8 pb-7 flex justify-between">
          <SoftBtn onClick={() => setStep(step - 1)} disabled={step === 0}><ArrowRight {...ICON} />הקודם</SoftBtn>
          {step < 2 ? <GradBtn onClick={() => setStep(step + 1)}>הבא<ArrowLeft {...ICON} /></GradBtn> : <GradBtn onClick={finish}><Check {...ICON} />סיימנו, ללוח המותג</GradBtn>}
        </div>
      </div>
      <div className="hidden lg:block pop">
        <div className="text-xs text-neutral-500 mb-3">כך ייראה פוסט במותג שלכם</div>
        <Thumb design={PREVIEW} brand={brand} width={400} className="rounded-[20px] shadow-[0_30px_70px_rgba(24,24,48,.22)]" />
      </div>
    </div>
  )
}

/** The dock's brand panel: everything about the brand, in one place. */
export function BrandPanel() {
  return (
    <div className="space-y-6">
      <NameFields />
      <div><Label>לוגו</Label><LogoField /></div>
      <div><Label>צבעים</Label><ColorFields /><div className="mt-3"><PaletteChips /></div></div>
      <div><Label>זוגות פונטים</Label><PairingCards /></div>
      <div><Label>תמונות המותג</Label><PhotosField /></div>
      <div className="flex gap-2">
        <SoftBtn className="flex-1" onClick={() => set({ view: 'board', currentId: null, selId: null })}>לוח המותג</SoftBtn>
        <SoftBtn className="flex-1" onClick={() => set({ modal: 'setup' })}>הגדרה מחדש</SoftBtn>
      </div>
    </div>
  )
}

export function BrandBoard() {
  const brand = useStore((s) => s.brand) as Brand
  useStore((s) => s.fontTick)
  const c = brand.colors
  const p = PAIRINGS.find((x) => x.id === brand.pairing) ?? PAIRINGS[0]
  const line = `${c.text}26`
  return (
    <div className="max-w-5xl mx-auto px-6 pt-28 pb-36">
      <div className="flex items-end justify-between mb-5">
        <div>
          <h1 className="text-2xl font-semibold">לוח המותג</h1>
          <p className="text-sm text-neutral-500 mt-1">עמוד אחד שמסכם את הזהות. כל שינוי בפאנל "מותג" מתעדכן כאן ובכל התבניות.</p>
        </div>
        <GradBtn onClick={() => set({ view: 'home' })}>ממשיכים לעצב<ArrowLeft {...ICON} /></GradBtn>
      </div>
      <div className="rounded-[32px] overflow-hidden shadow-[0_30px_80px_rgba(24,24,48,.18)] pop" style={{ background: c.bg, color: c.text, fontFamily: family(p.body) }}>
        <div className="p-12 flex items-center gap-8" style={{ borderBottom: `1px solid ${line}` }}>
          {brand.logo && <img src={brand.logo} alt="" className="h-24 max-w-52 object-contain" />}
          <div>
            <div style={{ fontFamily: family(p.head), fontWeight: p.headWeight, fontSize: 84 * p.factor, lineHeight: 1 }}>{brand.name}</div>
            <div className="mt-3 text-xl" style={{ color: c.accent }}>{brand.slogan}</div>
          </div>
        </div>
        <div className="p-12" style={{ borderBottom: `1px solid ${line}` }}>
          <div className="text-sm opacity-60 mb-5 tracking-widest">צבעים</div>
          <div className="grid grid-cols-5 gap-4">
            {ROLE_ORDER.map((r) => (
              <div key={r}>
                <div className="h-56 rounded-3xl" style={{ background: c[r], border: `1px solid ${line}` }} />
                <div className="mt-3 font-bold">{ROLE_NAMES[r]}</div>
                <div className="text-sm opacity-60 num uppercase" dir="ltr" style={{ textAlign: 'right' }}>{c[r]}</div>
              </div>
            ))}
          </div>
          <div className="h-4 rounded-full mt-8" style={{ background: `linear-gradient(90deg, ${c.accent}, ${c.primary}, ${c.secondary})` }} />
        </div>
        <div className="p-12 grid grid-cols-2 gap-12">
          <div>
            <div className="text-sm opacity-60 mb-4 tracking-widest">כותרות · {p.head}</div>
            <div style={{ fontFamily: family(p.head), fontWeight: p.headWeight, fontSize: 64 * p.factor, lineHeight: 1.05 }}>העסק שלכם, הקוד שלנו</div>
            <div className="mt-4 opacity-70" style={{ fontFamily: family(p.head), fontWeight: p.headWeight, fontSize: 30 * p.factor }}>אבגדהוזחטיכלמנסעפצקרשת</div>
          </div>
          <div>
            <div className="text-sm opacity-60 mb-4 tracking-widest">טקסט · {p.body}</div>
            <div className="text-2xl leading-relaxed">אפליקציות, אוטומציות והטמעת מערכות AI לעסקים. בונים בדיוק את מה שהעסק צריך, ולא שורה אחת יותר.</div>
            <div className="mt-4 text-lg opacity-70 num" dir="ltr" style={{ textAlign: 'right' }}>ABC abc 0123456789 ₪</div>
          </div>
        </div>
      </div>
    </div>
  )
}
