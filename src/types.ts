export type Role = 'primary' | 'secondary' | 'bg' | 'accent' | 'text'

export interface Brand {
  name: string
  slogan: string
  logo: string | null
  colors: Record<Role, string>
  pairing: string
  photos: string[]
}

export type ElType = 'text' | 'image' | 'shape' | 'logo' | 'code' | 'line' | 'icon' | 'table' | 'chart' | 'qr'
export type Effect = 'none' | 'shadow' | 'outline' | 'neon' | 'gradient'
export type ImgShape = 'rect' | 'arch' | 'circle' | 'browser' | 'phone' | 'triangle' | 'diamond' | 'star' | 'hexagon' | 'pentagon' | 'arrow' | 'bubble'
export interface Fx { b?: number; c?: number; s?: number; blur?: number; gray?: number; sepia?: number; hue?: number }
export interface Datum { label: string; value: number }

export interface El {
  id: string
  type: ElType
  x: number
  y: number
  w: number
  h: number
  opacity?: number
  slot?: string
  rot?: number
  locked?: boolean
  hidden?: boolean
  group?: string
  shadow?: boolean
  // line
  arrow?: 'none' | 'end' | 'both'
  // icon
  icon?: string
  // table
  rows?: string[][]
  header?: boolean
  // chart
  chart?: 'bar' | 'line' | 'pie' | 'donut'
  data?: Datum[]
  // image adjustments
  zoom?: number
  px?: number
  py?: number
  flipX?: boolean
  flipY?: boolean
  fx?: Fx
  // text
  text?: string
  font?: 'head' | 'body'
  size?: number
  weight?: number
  align?: 'right' | 'center' | 'left'
  valign?: 'top' | 'middle' | 'bottom'
  color?: string
  lh?: number
  ls?: number
  effect?: Effect
  ltr?: boolean
  italic?: boolean
  underline?: boolean
  bg?: string
  // shape
  fill?: string
  radius?: number
  stroke?: string
  strokeW?: number
  dashed?: boolean
  blur?: number
  // image
  src?: number | string
  shape?: ImgShape
  veil?: number
}

export type Kind = 'photo' | 'headline' | 'number'

export interface Design {
  id: string
  name: string
  formatId: string
  templateId?: string
  kind: Kind
  bg: string
  els: El[]
  updatedAt: number
  /** bg and els hold the open page; the other pages wait here */
  pages?: Page[]
  pageIndex?: number
  folder?: string
}

export interface Page {
  id: string
  bg: string
  els: El[]
}

export interface Format {
  id: string
  name: string
  w: number
  h: number
  platform: string
  margin: number
}

export interface Template {
  id: string
  formatId: string
  name: string
  kind: Kind
  bg: string
  els: Omit<El, 'id'>[]
}
