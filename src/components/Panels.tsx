import { useMemo, useRef } from 'react'
import { Code2, Heading1, MousePointerClick, Pilcrow, Upload } from 'lucide-react'
import { FORMATS, formatOf } from '../lib/formats'
import { fileToDataUrl } from '../lib/image'
import { B, H, T, TEMPLATES, instantiate } from '../lib/templates'
import { addEl, current, openDesign, patchEl, set, useStore } from '../store'
import { Thumb } from './DesignView'
import { ICON, Label, SoftBtn } from './ui'

export function TemplatesPanel() {
  const brand = useStore((s) => s.brand)
  const filter = useStore((s) => s.formatFilter)
  const previews = useMemo(() => TEMPLATES.map((t) => ({ t, d: instantiate(t) })), [])
  const list = previews.filter((p) => !filter || p.t.formatId === filter)
  const chip = (id: string | null, name: string) => (
    <button key={id ?? 'all'} onClick={() => set({ formatFilter: id })} className={`shrink-0 h-8 px-3 rounded-full text-xs transition ${filter === id ? 'grad' : 'bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-300'}`}>{name}</button>
  )
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-4">
        {chip(null, 'הכל')}
        {FORMATS.map((f) => chip(f.id, f.name))}
      </div>
      <div className="columns-2 gap-3">
        {list.map(({ t, d }) => (
          <button key={t.id} onClick={() => openDesign(instantiate(t))} className="card-hover block w-full mb-3 break-inside-avoid text-start">
            <Thumb design={d} brand={brand} width={143} className="rounded-xl shadow-[0_6px_16px_rgba(24,24,48,.14)]" />
            <div className="text-xs mt-1.5 text-neutral-700 truncate">{t.name}</div>
            <div className="text-[10px] text-neutral-400 truncate">{formatOf(t.formatId).name}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

const CODE = `// lead comes in, reply goes out
async function onNewLead(lead) {
  const reply = await ai.answer(lead.message)
  await crm.save({ ...lead, reply })
  return whatsapp.send(lead.phone, reply)
}`

export function TextPanel() {
  const d = useStore(current)
  if (!d) return <Empty />
  const f = formatOf(d.formatId)
  const w = f.w - f.margin * 2
  const items = [
    { icon: <Heading1 {...ICON} />, name: 'כותרת', sub: 'בפונט הכותרות של המותג', add: () => addEl(H('כותרת חדשה', f.margin, f.h / 2 - 80, w, 160, Math.round(f.w * 0.1), { align: 'center', valign: 'middle' })) },
    { icon: <Pilcrow {...ICON} />, name: 'פסקה', sub: 'טקסט רץ, שורה או שתיים', add: () => addEl(T('כתבו כאן את הטקסט שלכם', f.margin, f.h / 2 - 50, w, 100, Math.round(f.w * 0.035), { align: 'center' })) },
    { icon: <MousePointerClick {...ICON} />, name: 'כפתור', sub: 'קריאה לפעולה בגרדיאנט המותג', add: () => addEl(B('דברו איתנו', f.w / 2 - 170, f.h / 2 - 45, 340, 90, { slot: undefined })) },
    { icon: <Code2 {...ICON} />, name: 'בלוק קוד', sub: 'חלון קוד צבוע בצבעי המותג', add: () => addEl({ type: 'code', text: CODE, x: f.margin, y: f.h / 2 - 190, w, h: 380, size: Math.round(w / 36) }) },
  ]
  return (
    <div className="space-y-2">
      {items.map((it) => (
        <button key={it.name} onClick={it.add} className="w-full flex items-center gap-3 rounded-2xl bg-white border border-neutral-200 p-3 text-start hover:border-[#a35cf2] transition">
          <span className="w-10 h-10 rounded-xl bg-[#f3f1fb] text-[#7c4ddb] flex items-center justify-center">{it.icon}</span>
          <span><span className="block text-sm font-medium">{it.name}</span><span className="block text-xs text-neutral-500">{it.sub}</span></span>
        </button>
      ))}
      <p className="text-xs text-neutral-400 pt-2">לחיצה כפולה על טקסט בעיצוב עורכת אותו במקום.</p>
    </div>
  )
}

export function PhotosPanel() {
  const d = useStore(current)
  const brand = useStore((s) => s.brand)
  const selId = useStore((s) => s.selId)
  const input = useRef<HTMLInputElement>(null)
  if (!d) return <Empty />
  const f = formatOf(d.formatId)
  const sel = d.els.find((e) => e.id === selId)
  const place = (src: number | string) => {
    if (sel?.type === 'image') return patchEl(sel.id, { src })
    const s = Math.round(Math.min(f.w, f.h) * 0.56)
    addEl({ type: 'image', src, shape: 'rect', radius: 28, x: (f.w - s) / 2, y: (f.h - s) / 2, w: s, h: s })
  }
  return (
    <div>
      <Label>{sel?.type === 'image' ? 'לחצו על תמונה כדי להחליף את התמונה שבחרתם' : 'תמונות המותג'}</Label>
      <div className="grid grid-cols-2 gap-2">
        {brand.photos.map((p, i) => (
          <button key={i} onClick={() => place(i)} className="card-hover aspect-square rounded-xl overflow-hidden"><img src={p} alt="" className="w-full h-full object-cover" /></button>
        ))}
      </div>
      <SoftBtn className="w-full mt-4" onClick={() => input.current?.click()}><Upload {...ICON} />תמונה מהמחשב</SoftBtn>
      <input ref={input} type="file" accept="image/*" hidden onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) place(await fileToDataUrl(file)) }} />
    </div>
  )
}

function Empty() {
  return (
    <div className="text-sm text-neutral-500 leading-relaxed">
      כדי להוסיף טקסט או תמונה צריך עיצוב פתוח.
      <SoftBtn className="mt-4 w-full" onClick={() => set({ panel: 'templates' })}>בחירת תבנית</SoftBtn>
    </div>
  )
}
