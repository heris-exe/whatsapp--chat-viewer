import { parseChatText } from '../parser/parseChatText'
import { resolveMediaForMessages } from '../parser/resolveMedia'
import type { ParsedMessage } from '../types/chat'

export type ParseWorkerRequest = {
  type: 'parse'
  chatText: string
  pathEntries: [string, string][]
  baseEntries: [string, string][]
}

type ParseWorkerResponse =
  | { type: 'ok'; messages: ParsedMessage[] }
  | { type: 'error'; message: string }

self.onmessage = (event: MessageEvent<ParseWorkerRequest>) => {
  const data = event.data
  if (data.type !== 'parse') return

  try {
    const blobUrlByFileName = new Map<string, string>(data.pathEntries)
    const blobUrlByBasename = new Map<string, string>(data.baseEntries)
    const parsed = parseChatText(data.chatText)
    const messages = resolveMediaForMessages(parsed, blobUrlByFileName, blobUrlByBasename)
    const out: ParseWorkerResponse = { type: 'ok', messages }
    postMessage(out)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const out: ParseWorkerResponse = { type: 'error', message }
    postMessage(out)
  }
}
