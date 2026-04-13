import { Fragment, type ReactNode } from 'react'

export function highlightText(text: string, query: string): ReactNode {
  const q = query.trim()
  if (!q) return text

  const lower = text.toLowerCase()
  const needle = q.toLowerCase()
  const parts: ReactNode[] = []
  let start = 0
  let i = lower.indexOf(needle, start)
  let key = 0

  while (i !== -1) {
    if (i > start) {
      parts.push(<Fragment key={key++}>{text.slice(start, i)}</Fragment>)
    }
    parts.push(
      <mark key={key++} className="wa-search-hit">
        {text.slice(i, i + q.length)}
      </mark>,
    )
    start = i + q.length
    i = lower.indexOf(needle, start)
  }
  if (start < text.length) {
    parts.push(<Fragment key={key++}>{text.slice(start)}</Fragment>)
  }

  return <>{parts}</>
}
