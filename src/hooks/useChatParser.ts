import { useCallback } from 'react'
import { parseChatAsync, parseChatSync } from '../parser/parseChatAsync'

export { parseChatText } from '../parser/parseChatText'

export function useChatParser() {
  return useCallback(
    async (
      text: string,
      blobUrlByFileName: Map<string, string>,
      blobUrlByBasename: Map<string, string>,
      signal: AbortSignal,
    ) => {
      try {
        return await parseChatAsync(text, blobUrlByFileName, blobUrlByBasename, signal)
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') throw e
        return parseChatSync(text, blobUrlByFileName, blobUrlByBasename)
      }
    },
    [],
  )
}
