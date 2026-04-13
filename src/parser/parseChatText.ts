import type { ParsedMessage } from '../types/chat'
import { classifyAll } from './classifyMessage'
import { detectPlatform } from './detectPlatform'
import { parseLinesToRawMessages, rawToParsedSkeleton } from './parseLines'

export function parseChatText(chatText: string): ParsedMessage[] {
  const platform = detectPlatform(chatText)
  const raw = parseLinesToRawMessages(chatText, platform)
  const skeleton = rawToParsedSkeleton(raw)
  return classifyAll(skeleton)
}
