import type { Brand, Role } from '../types'

export const ROLE_NAMES: Record<Role, string> = {
  primary: 'ראשי', secondary: 'משני', bg: 'רקע', accent: 'הדגשה', text: 'טקסט',
}
export const ROLE_ORDER: Role[] = ['primary', 'secondary', 'accent', 'bg', 'text']

export const DEFAULT_PHOTOS = [1, 2, 3, 4, 5, 6].map((n) => `./photos/${n}.jpg`)

export const DEFAULT_BRAND: Brand = {
  name: 'WEBSOL',
  slogan: 'Your Business, Our Code',
  logo: './logo.svg',
  colors: { primary: '#9E4CF8', secondary: '#EB1DD9', accent: '#5D7CF9', bg: '#0F0E20', text: '#FFFFFF' },
  pairing: 'boutique',
  photos: DEFAULT_PHOTOS,
}

export const PALETTES: { name: string; colors: Record<Role, string> }[] = [
  { name: 'WEBSOL לילה', colors: DEFAULT_BRAND.colors },
  { name: 'WEBSOL יום', colors: { primary: '#7C3AED', secondary: '#D916C8', accent: '#3B6CF6', bg: '#F6F4FF', text: '#15132B' } },
  { name: 'חצות', colors: { primary: '#3CC8F5', secondary: '#A35CF2', accent: '#7DF0C8', bg: '#0B1020', text: '#F4F7FF' } },
  { name: 'אולטרה', colors: { primary: '#FFFFFF', secondary: '#FFD23F', accent: '#C9B8FF', bg: '#5B2EE6', text: '#FFFFFF' } },
  { name: 'נייר', colors: { primary: '#B4532A', secondary: '#6E7B4E', accent: '#E8D5BC', bg: '#F7EFE4', text: '#2E2622' } },
]
