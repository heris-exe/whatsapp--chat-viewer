export function avatarInitials(title: string): string {
  const t = title.trim()
  if (!t) return '?'
  const words = t.split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    const a = words[0]?.[0] ?? ''
    const b = words[1]?.[0] ?? ''
    return (a + b).toUpperCase()
  }
  return t.slice(0, 2).toUpperCase()
}
