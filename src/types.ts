export type Role = 'primary' | 'secondary' | 'bg' | 'accent' | 'text'

export interface Brand {
  name: string
  slogan: string
  logo: string | null
  colors: Record<Role, string>
  pairing: string
  photos: string[]
}

export type ElType = 'text' | 'image' | 'shape' | 'logo' | 'code'
export type Effect = 'none' | 'shadow' | 'outline' | 'neon' | 'gradient'
export type ImgShape = 'rect' | 'arch' | 'circle' | 'browser' | 'phone'

export interface El {
  id: string
  type: ElType
  x: number
  y: number
  w: number
  h: number
  opacity?: number
  slot?: string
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
