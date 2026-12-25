import type { ReactNode } from 'react'
import { CalendarDays, Download, Image, Keyboard, LayoutTemplate, Layers, Palette, Presentation, Proportions, Redo2, Shapes, Smartphone, Type, Undo2, X } from 'lucide-react'
import { formatOf } from './lib/formats'
import { canRedo, canUndo, current, goHome, patchDesign, redo, set, undo, useStore, type Panel } from './store'
import { BrandBoard, BrandPanel, BrandSetup } from './components/BrandEditor'
import { Editor } from './components/Editor'
import { Home } from './components/Home'
import { CaseModal, ExportModal, KeysModal, PhoneModal, SizesModal, WeekModal } from './components/Modals'
import { ElementsPanel, LayersPanel, PhotosPanel, TemplatesPanel, TextPanel } from './components/Panels'
import { Sheet } from './components/Sheet'
import { GradBtn, ICON, IconBtn, SoftBtn } from './components/ui'

function Mark() {
  return (
    <span className="grad w-8 h-8 rounded-[10px] flex items-center justify-center shadow-[0_4px_12px_rgba(120,110,245,.4)]">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="1.5" width="8.5" height="8.5" rx="2.5" stroke="#fff" strokeWidth="1.6" /><circle cx="10.5" cy="10.5" r="4" fill="#fff" /></svg>
    </span>
  )
}

function TopBar() {
  const d = useStore(current)
  const brand = useStore((s) => s.brand)
  useStore((s) => s.designs)
  const f = d && formatOf(d.formatId)
  return (
    <header className="fixed top-4 inset-x-4 h-14 glass rounded-[20px] z-40 flex items-center px-3 gap-3">
      <button onClick={goHome} className="flex items-center gap-2.5 pe-2" title="למסך הבית"><Mark /><span className="font-semibold text-[15px]">סטודיו</span></button>
      <div className="flex-1 flex items-center justify-center gap-1 min-w-0">
        {d && f && (
          <>
            <IconBtn label="ביטול (Ctrl+Z)" onClick={undo} disabled={!canUndo()}><Redo2 {...ICON} /></IconBtn>
            <IconBtn label="ביצוע מחדש (Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo()}><Undo2 {...ICON} /></IconBtn>
            <input value={d.name} onChange={(e) => patchDesign((x) => ({ ...x, name: e.target.value }), false)} className="bg-transparent text-sm font-medium text-center w-56 h-9 rounded-xl px-2 outline-none hover:bg-black/5 focus:bg-white focus:shadow-[0_0_0_3px_rgba(163,92,242,.15)]" />
            <span className="text-[11px] text-neutral-400 num whitespace-nowrap hidden md:inline">{f.name} · <span dir="ltr">{f.w}×{f.h}</span></span>
          </>
        )}
      </div>
      {d ? (
        <div className="flex items-center gap-2">
          <IconBtn label="קיצורי מקלדת" onClick={() => set({ modal: 'keys' })}><Keyboard {...ICON} /></IconBtn>
          <SoftBtn className="!h-9" onClick={() => set({ modal: 'sizes' })}><Proportions {...ICON} />כל הגדלים</SoftBtn>
          <SoftBtn className="!h-9" onClick={() => set({ modal: 'phone' })}><Smartphone {...ICON} />בטלפון</SoftBtn>
          <GradBtn className="!h-9" onClick={() => set({ modal: 'export' })}><Download {...ICON} />הורדה</GradBtn>
        </div>
      ) : (
        <button onClick={() => set({ view: 'board' })} className="flex items-center gap-2 h-9 ps-1 pe-3 rounded-xl hover:bg-black/5 text-sm">
          <span className="w-7 h-7 rounded-lg flex items-center justify-center p-1" style={{ background: brand.colors.bg }}>{brand.logo && <img src={brand.logo} alt="" className="max-w-full max-h-full" />}</span>
          {brand.name}
        </button>
      )}
    </header>
  )
}

const DOCK: [Panel, string, ReactNode][] = [
  ['templates', 'תבניות', <LayoutTemplate size={20} strokeWidth={1.75} />],
  ['elements', 'אלמנטים', <Shapes size={20} strokeWidth={1.75} />],
  ['text', 'טקסט', <Type size={20} strokeWidth={1.75} />],
  ['photos', 'תמונות', <Image size={20} strokeWidth={1.75} />],
  ['layers', 'שכבות', <Layers size={20} strokeWidth={1.75} />],
  ['brand', 'מותג', <Palette size={20} strokeWidth={1.75} />],
]

function Dock() {
  const panel = useStore((s) => s.panel)
  return (
    <nav className="fixed bottom-5 left-1/2 -translate-x-1/2 glass rounded-[24px] z-40 p-2 flex items-center gap-1">
      {DOCK.map(([id, name, icon]) => (
        <button key={id} onClick={() => set({ panel: panel === id ? null : id })} className={`w-[64px] h-[58px] rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] transition ${panel === id ? 'grad shadow-[0_6px_16px_rgba(120,110,245,.35)]' : 'text-neutral-600 hover:bg-black/5'}`}>
          {icon}{name}
        </button>
      ))}
      <span className="w-px h-9 bg-black/10 mx-1.5" />
      <button onClick={() => set({ modal: 'case' })} className="h-[58px] px-4 rounded-2xl flex items-center gap-2 text-sm font-medium bg-white border border-neutral-200 hover:border-[#a35cf2] transition">
        <Presentation size={19} strokeWidth={1.75} className="text-[#7c4ddb]" />קייס סטאדי
      </button>
      <button onClick={() => set({ modal: 'week' })} className="grad h-[58px] px-5 rounded-2xl flex items-center gap-2 text-sm font-medium shadow-[0_8px_20px_rgba(120,110,245,.4)] hover:brightness-105 transition">
        <CalendarDays size={19} strokeWidth={1.75} />שבוע בלחיצה
      </button>
    </nav>
  )
}

const TITLES: Record<Panel, string> = { templates: 'תבניות', elements: 'אלמנטים', text: 'טקסט', photos: 'תמונות', layers: 'שכבות', brand: 'מותג' }

function PanelCard() {
  const panel = useStore((s) => s.panel)
  if (!panel) return null
  return (
    <aside className="fixed top-[88px] bottom-[112px] start-4 w-[340px] glass rounded-[24px] z-30 flex flex-col pop">
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h2 className="font-semibold">{TITLES[panel]}</h2>
        <IconBtn label="סגירה" onClick={() => set({ panel: null })}><X {...ICON} /></IconBtn>
      </div>
      <div className="flex-1 overflow-auto thin px-5 pb-5">
        {panel === 'templates' && <TemplatesPanel />}
        {panel === 'elements' && <ElementsPanel />}
        {panel === 'text' && <TextPanel />}
        {panel === 'layers' && <LayersPanel />}
        {panel === 'photos' && <PhotosPanel />}
        {panel === 'brand' && <BrandPanel />}
      </div>
    </aside>
  )
}

export function App() {
  const ready = useStore((s) => s.ready)
  const view = useStore((s) => s.view)
  const modal = useStore((s) => s.modal)
  const msg = useStore((s) => s.toast)
  const d = useStore(current)
  const panel = useStore((s) => s.panel)
  if (!ready) return null
  if (location.hash === '#sheet') return <Sheet />
  return (
    <>
      <TopBar />
      <main className="h-full overflow-auto thin" style={{ paddingInlineStart: panel && view !== 'editor' ? 356 : 0 }}>
        {view === 'editor' && d ? <Editor /> : view === 'board' ? <BrandBoard /> : <Home />}
      </main>
      <PanelCard />
      <Dock />
      {modal === 'setup' && <BrandSetup />}
      {modal === 'sizes' && d && <SizesModal />}
      {modal === 'phone' && d && <PhoneModal />}
      {modal === 'export' && d && <ExportModal />}
      {modal === 'keys' && <KeysModal />}
      {modal === 'week' && <WeekModal />}
      {modal === 'case' && <CaseModal />}
      {msg && <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-[60] bg-[#1c1c24] text-white text-sm rounded-full px-5 py-2.5 shadow-xl pop">{msg}</div>}
    </>
  )
}
