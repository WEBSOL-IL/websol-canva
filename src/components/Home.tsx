import { useMemo } from 'react'
import { Trash2 } from 'lucide-react'
import { FORMATS, formatOf } from '../lib/formats'
import { TEMPLATES, instantiate, templatesOf } from '../lib/templates'
import { deleteDesign, openDesign, set, useStore } from '../store'
import { Thumb } from './DesignView'

export function Home() {
  const brand = useStore((s) => s.brand)
  const designs = useStore((s) => s.designs)
  const firsts = useMemo(() => FORMATS.map((f) => ({ f, d: instantiate(templatesOf(f.id)[0]), n: templatesOf(f.id).length })), [])
  const picks = useMemo(() => ['post-sale', 'story-countdown', 'youtube-list'].map((id) => TEMPLATES.find((t) => t.id === id)!), [])
  const pickDesigns = useMemo(() => picks.map(instantiate), [picks])
  const recent = designs.slice(0, 10)
  return (
    <div className="max-w-6xl mx-auto px-6 pt-28 pb-40">
      <p className="text-sm text-neutral-500">שלום, {brand.name}</p>
      <h1 className="text-5xl font-semibold mt-2 tracking-tight">מה <span className="grad-text">מעצבים</span> היום?</h1>

      <div className="flex gap-4 overflow-x-auto thin pt-8 pb-5 -mx-2 px-2">
        {firsts.map(({ f, d, n }) => (
          <button key={f.id} onClick={() => set({ panel: 'templates', formatFilter: f.id })} className="card-hover shrink-0 bg-white rounded-[22px] p-3 border border-black/5 text-start shadow-[0_4px_14px_rgba(24,24,48,.05)]">
            <div className="h-44 w-44 flex items-center justify-center rounded-2xl bg-[#f3f3f0]">
              <Thumb design={d} brand={brand} width={150} height={150} className="rounded-lg shadow-md" />
            </div>
            <div className="mt-3 px-1 text-sm font-medium">{f.name}</div>
            <div className="px-1 mt-0.5 flex items-center justify-between text-[11px] text-neutral-400">
              <span className="num" dir="ltr">{f.w}×{f.h}</span>
              <span className="num">{n} תבניות · {f.platform}</span>
            </div>
          </button>
        ))}
      </div>

      <h2 className="text-lg font-semibold mt-8 mb-4">{recent.length ? 'העיצובים האחרונים' : 'שלוש תבניות להתחיל מהן'}</h2>
      <div className="flex flex-wrap gap-5">
        {recent.length
          ? recent.map((d) => (
            <div key={d.id} className="group relative">
              <button onClick={() => openDesign(d)} className="card-hover block rounded-2xl overflow-hidden shadow-[0_8px_22px_rgba(24,24,48,.12)]">
                <Thumb design={d} brand={brand} height={190} />
              </button>
              <div className="mt-2 text-xs text-neutral-600 max-w-44 truncate">{d.name}</div>
              <div className="text-[11px] text-neutral-400">{formatOf(d.formatId).name}</div>
              <button title="מחיקה" onClick={() => deleteDesign(d.id)} className="absolute top-2 end-2 w-7 h-7 rounded-lg bg-white/95 shadow items-center justify-center hidden group-hover:flex"><Trash2 size={14} /></button>
            </div>
          ))
          : pickDesigns.map((d, i) => (
            <div key={d.id}>
              <button onClick={() => openDesign(instantiate(picks[i]))} className="card-hover block rounded-2xl overflow-hidden shadow-[0_8px_22px_rgba(24,24,48,.12)]">
                <Thumb design={d} brand={brand} height={230} />
              </button>
              <div className="mt-2 text-xs text-neutral-600">{d.name}</div>
              <div className="text-[11px] text-neutral-400">{formatOf(d.formatId).name}</div>
            </div>
          ))}
      </div>
    </div>
  )
}
