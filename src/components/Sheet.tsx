import { useMemo } from 'react'
import { caseStudy, CASE_SAMPLE, weekPosts, WEEK_SAMPLE } from '../lib/generators'
import { TEMPLATES, instantiate } from '../lib/templates'
import { useStore } from '../store'
import { Thumb } from './DesignView'

/** Every design on one page, for checking that nothing clips. Open with #sheet in the address. */
export function Sheet() {
  const brand = useStore((s) => s.brand)
  const all = useMemo(() => [...TEMPLATES.map(instantiate), ...weekPosts(WEEK_SAMPLE.split('\n')), ...caseStudy(CASE_SAMPLE)], [])
  return (
    <div className="flex flex-wrap gap-4 p-4 items-start bg-neutral-300">
      {all.map((d) => <div key={d.id} data-sheet={d.templateId ?? d.name}><Thumb design={d} brand={brand} height={560} /></div>)}
    </div>
  )
}
