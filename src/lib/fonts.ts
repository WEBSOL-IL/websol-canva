import '@fontsource/ibm-plex-sans-hebrew/hebrew-400.css'
import '@fontsource/ibm-plex-sans-hebrew/hebrew-500.css'
import '@fontsource/ibm-plex-sans-hebrew/hebrew-600.css'
import '@fontsource/ibm-plex-sans-hebrew/latin-400.css'
import '@fontsource/ibm-plex-sans-hebrew/latin-500.css'
import '@fontsource/ibm-plex-sans-hebrew/latin-600.css'
import '@fontsource/amatic-sc/hebrew-400.css'
import '@fontsource/amatic-sc/hebrew-700.css'
import '@fontsource/amatic-sc/latin-400.css'
import '@fontsource/amatic-sc/latin-700.css'
import '@fontsource/varela-round/hebrew-400.css'
import '@fontsource/varela-round/latin-400.css'
import '@fontsource/frank-ruhl-libre/hebrew-500.css'
import '@fontsource/frank-ruhl-libre/hebrew-700.css'
import '@fontsource/frank-ruhl-libre/latin-500.css'
import '@fontsource/frank-ruhl-libre/latin-700.css'
import '@fontsource/heebo/hebrew-400.css'
import '@fontsource/heebo/hebrew-700.css'
import '@fontsource/heebo/latin-400.css'
import '@fontsource/heebo/latin-700.css'
import '@fontsource/bellefair/hebrew-400.css'
import '@fontsource/bellefair/latin-400.css'
import '@fontsource/assistant/hebrew-400.css'
import '@fontsource/assistant/hebrew-700.css'
import '@fontsource/assistant/latin-400.css'
import '@fontsource/assistant/latin-700.css'
import '@fontsource/karantina/hebrew-400.css'
import '@fontsource/karantina/hebrew-700.css'
import '@fontsource/karantina/latin-400.css'
import '@fontsource/karantina/latin-700.css'
import '@fontsource/suez-one/hebrew-400.css'
import '@fontsource/suez-one/latin-400.css'
import '@fontsource/rubik/hebrew-400.css'
import '@fontsource/rubik/hebrew-700.css'
import '@fontsource/rubik/latin-400.css'
import '@fontsource/rubik/latin-700.css'
import '@fontsource/secular-one/hebrew-400.css'
import '@fontsource/secular-one/latin-400.css'

export interface Pairing {
  id: string
  name: string
  head: string
  body: string
  /** size factor measured on the Hebrew letters, so headings of every face take the same room */
  factor: number
  headWeight: number
  headLh: number
}

export const PAIRINGS: Pairing[] = [
  { id: 'handwritten', name: 'ידני', head: 'Amatic SC', body: 'Varela Round', factor: 1.22, headWeight: 700, headLh: 1.02 },
  { id: 'craft', name: 'מלאכת יד', head: 'Frank Ruhl Libre', body: 'Heebo', factor: 0.92, headWeight: 700, headLh: 1.1 },
  { id: 'boutique', name: 'בוטיק', head: 'Bellefair', body: 'Assistant', factor: 1.14, headWeight: 400, headLh: 1.08 },
  { id: 'poster', name: 'פוסטר', head: 'Karantina', body: 'Heebo', factor: 1.18, headWeight: 700, headLh: 0.98 },
  { id: 'heritage', name: 'מסורת', head: 'Suez One', body: 'Rubik', factor: 0.84, headWeight: 400, headLh: 1.12 },
  { id: 'local', name: 'שכונתי', head: 'Secular One', body: 'Assistant', factor: 0.86, headWeight: 400, headLh: 1.12 },
]

export const pairingOf = (id: string) => PAIRINGS.find((p) => p.id === id) ?? PAIRINGS[0]
export const family = (name: string) => `"${name}", "Assistant", "Heebo", sans-serif`

/** Loads every face of a pairing, so measuring and export never run on a fallback font. */
export async function loadPairing(id: string) {
  const p = pairingOf(id)
  const jobs = [
    `${p.headWeight} 40px "${p.head}"`, `400 40px "${p.body}"`, `700 40px "${p.body}"`,
  ].flatMap((f) => [document.fonts.load(f, 'אבג'), document.fonts.load(f, 'abc 123')])
  await Promise.allSettled(jobs)
}
