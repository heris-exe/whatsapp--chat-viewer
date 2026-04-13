import type { ChatPlatform } from '../types/chat'
import {
  ANDROID_REGEX,
  ANDROID_SYSTEM_REGEX,
  IOS_REGEX,
  IOS_REGEX_24H,
  IOS_SYSTEM_REGEX,
  IOS_SYSTEM_REGEX_24H,
} from './regex'

function firstNonEmptyLines(text: string, max = 8): string[] {
  const out: string[] = []
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim()
    if (t) {
      out.push(t)
      if (out.length >= max) break
    }
  }
  return out
}

export function detectPlatform(chatText: string): ChatPlatform {
  const lines = firstNonEmptyLines(chatText)
  let iosScore = 0
  let androidScore = 0

  for (const line of lines) {
    if (
      IOS_REGEX.test(line) ||
      IOS_REGEX_24H.test(line) ||
      IOS_SYSTEM_REGEX.test(line) ||
      IOS_SYSTEM_REGEX_24H.test(line)
    ) {
      iosScore++
    }
    if (ANDROID_REGEX.test(line) || ANDROID_SYSTEM_REGEX.test(line)) androidScore++
  }

  if (iosScore > androidScore) return 'ios'
  if (androidScore > iosScore) return 'android'

  const first = lines[0] ?? ''
  if (first.startsWith('[')) return 'ios'
  return 'android'
}
