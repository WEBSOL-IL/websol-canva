import { useMemo, useState } from 'react'
import { Copy, Folder, FolderPlus, Search, Trash2, X } from 'lucide-react'
import { FORMATS, formatOf } from '../lib/formats'
import { TEMPLATES, instantiate, templatesOf } from '../lib/templates'
import { addFolder, allPages, deleteDesign, duplicateDesign, moveDesign, openDesign, removeFolder, set, useStore } from '../store'
import { Thumb } from './DesignView'
import { CustomSize } from './Panels'

export function Home() {
  const brand = useStore((s) => s.brand)
  const designs = useStore((s) => s.designs)
  const folders = useStore((s) => s.folders)
  const [folder, setFolder] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [naming, setNaming] = useState<string | null>(null)
  const firsts = useMemo(() => FORMATS.map((f) => ({ f, d: instantiate(templatesOf(f.id)[0]), n: templatesOf(f.id).length })), [])
  const picks = useMemo(() => ['post-sale', 'story-countdown', 'youtube-list'].map((id) => TEMPLATES.find((t) => t.id === id)!), [])
  const pickDesigns = useMemo(() => picks.map(instantiate), [picks])
  const active = folder && folders.includes(folder) ? folder : null
  const shown = designs.filter((d) => (!active || d.folder === active) && (!q.trim() || d.name.includes(q.trim())))
  const chip = (on: boolean) => `shrink-0 h-8 px-3 rounded-full text-xs flex items-center gap-1.5 transition ${on ? 'grad' : 'bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-300'}`
  const saveFolder = () => { if (naming?.trim()) { addFolder(naming); setFolder(naming.trim()) } setNaming(null) }
  const mini = 'w-7 h-7 rounded-lg bg-white/95 shadow flex items-center justify-center text-neutral-700 hover:text-black'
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

      <div className="max-w-sm mt-2"><CustomSize /></div>

      {designs.length ? (
        <>
          <div className="flex items-center justify-between gap-4 mt-8 mb-3 flex-wrap">
            <h2 className="text-lg font-semibold">העיצובים שלי</h2>
            <label className="flex items-center gap-2 h-9 w-64 rounded-xl bg-white border border-neutral-200 px-2.5 focus-within:border-[#a35cf2]">
              <Search size={15} className="text-neutral-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש לפי שם" className="flex-1 text-sm outline-none bg-transparent" />
            </label>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap mb-5">
            <button className={chip(!active)} onClick={() => setFolder(null)}>הכל <span className="num opacity-70">{designs.length}</span></button>
            {folders.map((name) => (
              <button key={name} className={chip(active === name)} onClick={() => setFolder(name)}>
                <Folder size={13} />{name} <span className="num opacity-70">{designs.filter((d) => d.folder === name).length}</span>
                {active === name && <span role="button" title="מחיקת התיקייה (העיצובים נשארים)" onClick={(e) => { e.stopPropagation(); removeFolder(name); setFolder(null) }} className="-me-1 w-4 h-4 rounded-full flex items-center justify-center hover:bg-white/30"><X size={11} /></span>}
              </button>
            ))}
            {naming === null
              ? <button className={chip(false)} onClick={() => setNaming('')}><FolderPlus size={13} />תיקייה חדשה</button>
              : <input autoFocus value={naming} onChange={(e) => setNaming(e.target.value)} onBlur={saveFolder} onKeyDown={(e) => { if (e.key === 'Enter') saveFolder(); if (e.key === 'Escape') setNaming(null) }} placeholder="שם התיקייה" className="h-8 w-36 rounded-full bg-white border border-[#a35cf2] px-3 text-xs outline-none" />}
          </div>
          <div className="flex flex-wrap gap-5">
            {shown.map((d) => {
              const n = allPages(d).length
              return (
                <div key={d.id} className="group relative">
                  <button onClick={() => openDesign(d)} className="card-hover block rounded-2xl overflow-hidden shadow-[0_8px_22px_rgba(24,24,48,.12)]">
                    <Thumb design={d} brand={brand} height={190} />
                  </button>
                  <div className="mt-2 text-xs text-neutral-600 max-w-44 truncate">{d.name}</div>
                  <div className="text-[11px] text-neutral-400 num">{formatOf(d.formatId).name}{n > 1 ? ` · ${n} עמודים` : ''}{d.folder ? ` · ${d.folder}` : ''}</div>
                  <div className="absolute top-2 end-2 hidden group-hover:flex group-focus-within:flex gap-1">
                    {folders.length > 0 && (
                      <label className={`${mini} relative cursor-pointer`} title="העברה לתיקייה">
                        <Folder size={14} />
                        <select value={d.folder ?? ''} onChange={(e) => moveDesign(d.id, e.target.value || undefined)} className="absolute inset-0 opacity-0 cursor-pointer">
                          <option value="">ללא תיקייה</option>
                          {folders.map((name) => <option key={name} value={name}>{name}</option>)}
                        </select>
                      </label>
                    )}
                    <button title="שכפול" onClick={() => duplicateDesign(d.id)} className={mini}><Copy size={14} /></button>
                    <button title="מחיקה" onClick={() => deleteDesign(d.id)} className={mini}><Trash2 size={14} /></button>
                  </div>
                </div>
              )
            })}
            {!shown.length && <p className="text-sm text-neutral-500 py-6">{q.trim() ? 'אין עיצוב בשם הזה.' : 'התיקייה ריקה. רחפו מעל עיצוב ולחצו על סמל התיקייה כדי להעביר אותו לכאן.'}</p>}
          </div>
        </>
      ) : (
        <>
          <h2 className="text-lg font-semibold mt-8 mb-4">שלוש תבניות להתחיל מהן</h2>
          <div className="flex flex-wrap gap-5">
            {pickDesigns.map((d, i) => (
              <div key={d.id}>
                <button onClick={() => openDesign(instantiate(picks[i]))} className="card-hover block rounded-2xl overflow-hidden shadow-[0_8px_22px_rgba(24,24,48,.12)]">
                  <Thumb design={d} brand={brand} height={230} />
                </button>
                <div className="mt-2 text-xs text-neutral-600">{d.name}</div>
                <div className="text-[11px] text-neutral-400">{formatOf(d.formatId).name}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
