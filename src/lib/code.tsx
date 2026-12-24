import type { ReactNode } from 'react'
import type { Brand } from '../types'

const KW = /^(const|let|var|function|return|if|else|for|while|import|from|export|default|async|await|new|class|extends|try|catch|throw|true|false|null|undefined|def|print|in|of|type|interface)$/

/** A tiny tokenizer: comments, strings, numbers and keywords, coloured in the brand. */
export function highlight(code: string, brand: Brand): ReactNode[] {
  const c = brand.colors
  const re = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(\s*\()?|([^\w\s"'`/#]+|[/#])|(\s+)/g
  const out: ReactNode[] = []
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(code))) {
    const k = i++
    if (m[1]) out.push(<span key={k} style={{ color: '#7d7aa8', fontStyle: 'italic' }}>{m[1]}</span>)
    else if (m[2]) out.push(<span key={k} style={{ color: '#7df0c8' }}>{m[2]}</span>)
    else if (m[3]) out.push(<span key={k} style={{ color: '#ffb86b' }}>{m[3]}</span>)
    else if (m[4]) {
      const col = KW.test(m[4]) ? c.secondary : m[5] ? c.accent : '#e9e7ff'
      out.push(<span key={k} style={{ color: col }}>{m[4]}</span>)
      if (m[5]) out.push(m[5])
    } else if (m[6]) out.push(<span key={k} style={{ color: c.primary }}>{m[6]}</span>)
    else out.push(m[0])
  }
  return out
}
