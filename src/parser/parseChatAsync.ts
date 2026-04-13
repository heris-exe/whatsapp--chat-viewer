import type { ParsedMessage } from '../types/chat'
import { parseChatText } from './parseChatText'
import { resolveMediaForMessages } from './resolveMedia'

function mapsToEntries(pathMap: Map<string, string>, baseMap: Map<string, string>) {
  return {
    pathEntries: [...pathMap.entries()] as [string, string][],
    baseEntries: [...baseMap.entries()] as [string, string][],
  }
}

/** Runs parse + media resolve off the main thread; falls back to main thread on worker failure. */
export async function parseChatAsync(
  chatText: string,
  blobUrlByFileName: Map<string, string>,
  blobUrlByBasename: Map<string, string>,
  signal: AbortSignal,
): Promise<ParsedMessage[]> {
  const { pathEntries, baseEntries } = mapsToEntries(blobUrlByFileName, blobUrlByBasename)

  const worker = new Worker(new URL('../workers/parseChat.worker.ts', import.meta.url), {
    type: 'module',
  })

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      signal.removeEventListener('abort', onAbort)
      worker.onmessage = null
      worker.onerror = null
      worker.terminate()
      reject(new DOMException('Parse aborted', 'AbortError'))
    }

    if (signal.aborted) {
      worker.terminate()
      reject(new DOMException('Parse aborted', 'AbortError'))
      return
    }
    signal.addEventListener('abort', onAbort, { once: true })

    worker.onmessage = (e: MessageEvent<{ type: string; messages?: ParsedMessage[]; message?: string }>) => {
      signal.removeEventListener('abort', onAbort)
      worker.onmessage = null
      worker.onerror = null
      worker.terminate()
      const d = e.data
      if (d.type === 'error') {
        reject(new Error(d.message ?? 'Worker parse error'))
        return
      }
      if (d.type === 'ok' && d.messages) {
        resolve(reviveMessages(d.messages))
        return
      }
      reject(new Error('Unexpected worker response'))
    }

    worker.onerror = () => {
      signal.removeEventListener('abort', onAbort)
      worker.onmessage = null
      worker.onerror = null
      worker.terminate()
      reject(new Error('Worker failed to load or crashed'))
    }

    worker.postMessage({
      type: 'parse',
      chatText,
      pathEntries,
      baseEntries,
    })
  })
}

/** Ensure timestamps are Date instances (structured clone preserves them; JSON paths would not). */
function reviveMessages(messages: ParsedMessage[]): ParsedMessage[] {
  return messages.map((m) => ({
    ...m,
    timestamp: m.timestamp instanceof Date ? m.timestamp : new Date(m.timestamp as unknown as string),
  }))
}

export function parseChatSync(
  chatText: string,
  blobUrlByFileName: Map<string, string>,
  blobUrlByBasename: Map<string, string>,
): ParsedMessage[] {
  const parsed = parseChatText(chatText)
  return resolveMediaForMessages(parsed, blobUrlByFileName, blobUrlByBasename)
}
