const WITH_PREFIX = /^WhatsApp Chat with\s+(.+?)\s*$/i

export function deriveChatTitle(chatFileName: string): string {
  const base = chatFileName.replace(/\.txt$/i, '').trim()
  const m = WITH_PREFIX.exec(base)
  if (m) return m[1].trim()
  if (base.toLowerCase() === '_chat') return 'WhatsApp Chat'
  return base || 'WhatsApp Chat'
}
