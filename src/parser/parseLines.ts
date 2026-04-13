import type { ChatPlatform, ParsedMessage, RawParsedLine } from '../types/chat'
import { parseWhatsAppDateTime } from './dateUtils'
import {
  ANDROID_REGEX,
  ANDROID_SYSTEM_REGEX,
  IOS_REGEX,
  IOS_REGEX_24H,
  IOS_SYSTEM_REGEX,
  IOS_SYSTEM_REGEX_24H,
} from './regex'

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `m_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
}

/** Bracket timestamps are iOS-style; parse even if platform was mis-detected as Android. */
export function tryParseIosBracketLine(line: string): RawParsedLine | null {
  let m = IOS_REGEX.exec(line)
  if (m) {
    return {
      timestamp: parseWhatsAppDateTime(m[1], m[2]),
      author: m[3].trim(),
      body: m[4],
    }
  }
  m = IOS_REGEX_24H.exec(line)
  if (m) {
    return {
      timestamp: parseWhatsAppDateTime(m[1], m[2]),
      author: m[3].trim(),
      body: m[4],
    }
  }
  m = IOS_SYSTEM_REGEX.exec(line)
  if (m) {
    return {
      timestamp: parseWhatsAppDateTime(m[1], m[2]),
      author: null,
      body: m[3],
    }
  }
  m = IOS_SYSTEM_REGEX_24H.exec(line)
  if (m) {
    return {
      timestamp: parseWhatsAppDateTime(m[1], m[2]),
      author: null,
      body: m[3],
    }
  }
  return null
}

/**
 * If earlier lines failed to parse, multiple `[date] Author: …` blocks can land in one `body`.
 * Split on newline-before-bracket and re-parse each segment.
 */
function splitBodiesMergedWithIosHeaders(messages: RawParsedLine[]): RawParsedLine[] {
  const out: RawParsedLine[] = []
  for (const msg of messages) {
    if (msg.author === null) {
      out.push(msg)
      continue
    }

    const trimmed = msg.body.replace(/^\uFEFF/g, '').trimEnd()
    const parts = trimmed.split(/\n(?=\[)/)
    if (parts.length <= 1) {
      out.push({ ...msg, body: trimmed })
      continue
    }

    const head = (parts[0] ?? '').trimEnd()
    out.push({ ...msg, body: head })

    for (let i = 1; i < parts.length; i++) {
      const piece = parts[i].replace(/^\uFEFF/g, '').trimStart()
      if (!piece) continue
      const parsed = tryParseIosBracketLine(piece)
      if (parsed) {
        out.push(parsed)
      } else {
        const prev = out[out.length - 1]
        prev.body = `${prev.body}\n${piece}`
      }
    }
  }
  return out
}

function normalizeRawLine(raw: string): string {
  return raw.replace(/^\uFEFF/, '').replace(/\r$/, '')
}

export function parseLinesToRawMessages(
  chatText: string,
  platform: ChatPlatform,
): RawParsedLine[] {
  const lines = chatText.split(/\r?\n/)
  const messages: RawParsedLine[] = []

  const tryParseLine = (line: string): RawParsedLine | null => {
    if (line.trimStart().startsWith('[')) {
      return tryParseIosBracketLine(line)
    }

    if (platform === 'android') {
      let m = ANDROID_REGEX.exec(line)
      if (m) {
        return {
          timestamp: parseWhatsAppDateTime(m[1], m[2]),
          author: m[3].trim(),
          body: m[4],
        }
      }
      m = ANDROID_SYSTEM_REGEX.exec(line)
      if (m) {
        return {
          timestamp: parseWhatsAppDateTime(m[1], m[2]),
          author: null,
          body: m[3],
        }
      }
    }

    if (platform === 'ios') {
      return null
    }

    return null
  }

  for (const rawLine of lines) {
    const line = normalizeRawLine(rawLine)
    const parsed = tryParseLine(line)

    if (parsed) {
      messages.push(parsed)
      continue
    }

    if (messages.length === 0) {
      continue
    }

    const last = messages[messages.length - 1]
    last.body = `${last.body}\n${line}`
  }

  let merged = messages
  for (let iter = 0; iter < 8; iter++) {
    const next = splitBodiesMergedWithIosHeaders(merged)
    if (next.length === merged.length) break
    merged = next
  }
  return merged
}

/** Raw → ParsedMessage with placeholder id; classify step fills types */
export function rawToParsedSkeleton(raw: RawParsedLine[]): ParsedMessage[] {
  return raw.map((r) => ({
    id: newId(),
    timestamp: r.timestamp,
    author: r.author,
    body: r.body,
    type: 'text' as const,
  }))
}
