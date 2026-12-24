import type { Brand, Role } from '../types'

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
export function rgbToHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
}
export function mix(a: string, b: string, t: number) {
  const A = hexToRgb(a), B = hexToRgb(b)
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t)
}
export function lum(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const on = (hex: string) => (lum(hex) > 0.42 ? '#15132b' : '#ffffff')

const ROLES: Role[] = ['primary', 'secondary', 'bg', 'accent', 'text']
export const isRole = (t: string): t is Role => (ROLES as string[]).includes(t)

export function gradient(brand: Brand, deg = 100) {
  const c = brand.colors
  return `linear-gradient(${deg}deg, ${c.accent}, ${c.primary} 50%, ${c.secondary})`
}

/** Resolves a colour token (a role, a derived token or a literal) to a CSS colour or gradient. */
export function resolve(brand: Brand, token?: string): string {
  if (!token) return 'transparent'
  const c = brand.colors
  if (isRole(token)) return c[token]
  switch (token) {
    case 'grad': return gradient(brand)
    case 'card': return mix(c.bg, c.text, 0.08)
    case 'line': return mix(c.bg, c.text, 0.2)
    case 'soft': return mix(c.bg, c.primary, 0.24)
    case 'muted': return mix(c.text, c.bg, 0.36)
    case 'white': return '#ffffff'
    case 'black': return '#000000'
  }
  if (token.startsWith('on-')) {
    const base = token.slice(3)
    return on(base === 'grad' ? c.primary : resolve(brand, base))
  }
  return token
}

/** A solid colour for places that can't take a gradient. */
export function solid(brand: Brand, token?: string) {
  return token === 'grad' ? brand.colors.primary : resolve(brand, token)
}
