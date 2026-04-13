const MS_PER_DAY = 86400000

function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / MS_PER_DAY)
}

/** Chip label: Today / Yesterday / full date */
export function formatDateSeparator(date: Date, now = new Date()): string {
  const diff = daysBetween(date, now)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Bubble footer time HH:MM (24h local) */
export function formatBubbleTime(date: Date): string {
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

/** Parse DD/MM/YY(YY) + time string into Date (local) */
export function parseWhatsAppDateTime(datePart: string, timePart: string): Date {
  const parts = datePart.split('/').map((p) => parseInt(p, 10))
  const day = parts[0]
  const month = parts[1] - 1
  let year = parts[2]
  if (year < 100) year += 2000

  const trimmed = timePart.trim()
  let hours = 0
  let minutes = 0
  let seconds = 0

  /** `10:30 PM`, `10:30PM`, `10:30:00 PM` — some exports omit the space before AM/PM */
  const ampm = /\s*([AP]M)$/i.exec(trimmed)
  let clock = trimmed
  if (ampm) {
    clock = trimmed.slice(0, ampm.index).trim()
  }

  const segs = clock.split(':').map((s) => parseInt(s, 10))
  hours = segs[0] ?? 0
  minutes = segs[1] ?? 0
  seconds = segs[2] ?? 0

  if (ampm) {
    const isPm = ampm[1].toUpperCase() === 'PM'
    if (isPm && hours < 12) hours += 12
    if (!isPm && hours === 12) hours = 0
  }

  return new Date(year, month, day, hours, minutes, seconds)
}

const GROUP_WINDOW_MS = 60_000

export interface MessageGroupFlags {
  isFirstInGroup: boolean
  isLastInGroup: boolean
}

function sameAuthor(a: string | null, b: string | null): boolean {
  return a !== null && b !== null && a === b
}

export function computeGroupFlags<T extends { timestamp: Date; author: string | null }>(
  messages: T[],
): MessageGroupFlags[] {
  const flags: MessageGroupFlags[] = messages.map(() => ({
    isFirstInGroup: true,
    isLastInGroup: true,
  }))

  const within = (a: Date, b: Date) =>
    Math.abs(a.getTime() - b.getTime()) <= GROUP_WINDOW_MS

  for (let i = 0; i < messages.length; i++) {
    const cur = messages[i]
    if (cur.author === null) continue

    const prev = i > 0 ? messages[i - 1] : null
    if (
      prev &&
      sameAuthor(prev.author, cur.author) &&
      within(cur.timestamp, prev.timestamp)
    ) {
      flags[i].isFirstInGroup = false
    }

    const next = i < messages.length - 1 ? messages[i + 1] : null
    if (
      next &&
      sameAuthor(next.author, cur.author) &&
      within(next.timestamp, cur.timestamp)
    ) {
      flags[i].isLastInGroup = false
    }
  }

  return flags
}
