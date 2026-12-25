import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { X } from 'lucide-react'
import type { Brand } from '../types'
import { resolve } from '../lib/color'

export const ICON = { size: 18, strokeWidth: 1.75 } as const

export function IconBtn({ active, label, className = '', children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; label: string }) {
  return (
    <button
      {...p}
      title={label}
      aria-label={label}
      className={`h-9 min-w-9 px-2 rounded-xl flex items-center justify-center gap-1.5 text-[13px] transition-colors disabled:opacity-30 ${active ? 'grad shadow-sm' : 'text-neutral-700 hover:bg-black/5'} ${className}`}
    >
      {children}
    </button>
  )
}

export function GradBtn({ className = '', children, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p} className={`grad h-10 px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(120,110,245,.35)] hover:brightness-105 active:scale-[.98] transition disabled:opacity-60 ${className}`}>
      {children}
    </button>
  )
}

export function SoftBtn({ className = '', children, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p} className={`h-10 px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 bg-white border border-neutral-200 text-neutral-800 hover:bg-neutral-50 active:scale-[.98] transition disabled:opacity-50 ${className}`}>
      {children}
    </button>
  )
}

export function Sep() { return <span className="w-px h-6 bg-black/10 mx-1 shrink-0" /> }

export function Swatches({ brand, tokens, value, onPick, custom }: { brand: Brand; tokens: string[]; value?: string; onPick: (t: string) => void; custom?: { begin: () => void; live: (hex: string) => void } }) {
  const hex = !!value && value.startsWith('#')
  return (
    <div className="flex items-center gap-1.5">
      {tokens.map((t) => (
        <button
          key={t}
          title={t}
          onClick={() => onPick(t)}
          className={`w-6 h-6 rounded-full border border-black/10 transition-transform hover:scale-110 ${value === t ? 'ring-2 ring-offset-2 ring-[#a35cf2]' : ''}`}
          style={{ background: resolve(brand, t) }}
        />
      ))}
      {custom && (
        <label title="צבע מותאם אישית" className={`relative w-6 h-6 rounded-full border border-black/10 overflow-hidden cursor-pointer transition-transform hover:scale-110 ${hex ? 'ring-2 ring-offset-2 ring-[#a35cf2]' : ''}`} style={{ background: hex ? value : 'conic-gradient(#f43f5e, #f59e0b, #84cc16, #06b6d4, #6366f1, #d946ef, #f43f5e)' }}>
          <input type="color" value={hex ? value : '#a35cf2'} onPointerDown={custom.begin} onChange={(e) => custom.live(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
        </label>
      )}
    </div>
  )
}

export function Modal({ title, sub, onClose, children, wide }: { title: ReactNode; sub?: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#f8f8f6]/70 backdrop-blur-sm" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={`glass pop rounded-[28px] w-full ${wide ? 'max-w-6xl' : 'max-w-3xl'} max-h-[90vh] flex flex-col`}>
        <div className="flex items-start justify-between gap-4 px-7 pt-6 pb-4">
          <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            {sub && <p className="text-sm text-neutral-500 mt-1">{sub}</p>}
          </div>
          <IconBtn label="סגירה" onClick={onClose}><X {...ICON} /></IconBtn>
        </div>
        <div className="px-7 pb-7 overflow-auto thin">{children}</div>
      </div>
    </div>
  )
}

export function Label({ children }: { children: ReactNode }) {
  return <div className="text-xs font-medium text-neutral-500 mb-1.5">{children}</div>
}
