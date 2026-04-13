import { useCallback, useRef } from 'react'
import type JSZip from 'jszip'
import { createLazyMediaResolver } from '../media/lazyMediaResolver'
import type { ZipExtractionProgress, ZipExtractionResult } from '../types/chat'

const LARGE_ZIP_BYTES = 50 * 1024 * 1024
/** Parallel lazy blob decodes; lower on large ZIPs to limit peak memory. */
const DECODE_CONCURRENCY_DEFAULT = 6
const DECODE_CONCURRENCY_LARGE = 3
/** Index paths in chunks and yield frames so onProgress does not flood React. */
const INDEX_CHUNK_SIZE = 2500

function listTxtPaths(zip: JSZip): string[] {
  return Object.keys(zip.files).filter((path) => {
    const entry = zip.files[path]
    return !entry.dir && path.toLowerCase().endsWith('.txt')
  })
}

/** Prefer shallowest path, then lexical order */
function pickChatTxtPath(paths: string[]): string | null {
  if (!paths.length) return null
  const sorted = [...paths].sort((a, b) => {
    const depthA = a.split('/').length
    const depthB = b.split('/').length
    if (depthA !== depthB) return depthA - depthB
    return a.localeCompare(b)
  })
  return sorted[0] ?? null
}

function deriveBlobKey(path: string): string {
  const parts = path.replace(/\\/g, '/').split('/')
  return parts[parts.length - 1] ?? path
}

export type ZipProgressCallback = (p: ZipExtractionProgress) => void

export async function extractZipFile(
  file: File,
  onProgress?: ZipProgressCallback,
): Promise<ZipExtractionResult> {
  const large = file.size >= LARGE_ZIP_BYTES

  onProgress?.({
    phase: 'reading',
    percent: 0,
    label: large ? 'Reading large ZIP…' : 'Reading ZIP…',
  })

  const buffer = await file.arrayBuffer()

  onProgress?.({
    phase: 'reading',
    percent: 30,
    label: 'Parsing archive…',
  })

  const { default: JSZipCtor } = await import('jszip')
  const zip = new JSZipCtor()
  await zip.loadAsync(buffer)

  const txtPaths = listTxtPaths(zip)
  const txtPath = pickChatTxtPath(txtPaths)
  if (!txtPath) {
    onProgress?.({ phase: 'error', percent: 0, label: 'No chat text file found' })
    throw new Error('This ZIP does not contain a .txt chat export.')
  }

  const txtFile = zip.file(txtPath)
  if (!txtFile) {
    onProgress?.({ phase: 'error', percent: 0, label: 'Chat file missing' })
    throw new Error('Could not read the chat .txt file from the ZIP.')
  }

  const chatText = await txtFile.async('string')
  const chatFileName = deriveBlobKey(txtPath)

  const mediaPaths = Object.keys(zip.files).filter((path) => {
    if (path === txtPath) return false
    const entry = zip.files[path]
    return !entry.dir && !path.toLowerCase().endsWith('.txt')
  })

  const zipEntryByFileName = new Map<string, string>()
  const zipEntryByBasename = new Map<string, string>()
  const total = mediaPaths.length || 1
  let done = 0

  for (let offset = 0; offset < mediaPaths.length; offset += INDEX_CHUNK_SIZE) {
    const end = Math.min(offset + INDEX_CHUNK_SIZE, mediaPaths.length)
    for (let i = offset; i < end; i++) {
      const path = mediaPaths[i]!
      const norm = path.replace(/\\/g, '/')
      const key = deriveBlobKey(path)
      if (!zipEntryByFileName.has(key)) {
        zipEntryByFileName.set(key, norm)
      }
      if (!zipEntryByBasename.has(key)) {
        zipEntryByBasename.set(key, norm)
      }
      zipEntryByFileName.set(norm, norm)
      done++
    }
    const pct = 30 + Math.round((70 * done) / total)
    onProgress?.({
      phase: 'extracting',
      percent: Math.min(99, pct),
      label: `Indexing media (${done}/${total})…`,
    })
    if (end < mediaPaths.length) {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve())
      })
    }
  }

  const decodeConcurrency = large ? DECODE_CONCURRENCY_LARGE : DECODE_CONCURRENCY_DEFAULT
  const { api: lazyMedia, dispose: disposeLazy } = createLazyMediaResolver(
    zip,
    zipEntryByFileName,
    zipEntryByBasename,
    { decodeConcurrency },
  )

  const revokeAll = () => {
    disposeLazy()
    zipEntryByFileName.clear()
    zipEntryByBasename.clear()
  }

  onProgress?.({ phase: 'done', percent: 100, label: 'Done' })

  return {
    chatText,
    chatFileName,
    blobUrlByFileName: new Map<string, string>(),
    blobUrlByBasename: new Map<string, string>(),
    lazyMedia,
    revokeAll,
  }
}

export async function readTextFile(file: File): Promise<{ text: string; name: string }> {
  const text = await file.text()
  return { text, name: file.name }
}

/** Keeps latest revoke ref for consumers */
export function useZipExtractor() {
  const revokeRef = useRef<(() => void) | null>(null)

  const dispose = useCallback(() => {
    revokeRef.current?.()
    revokeRef.current = null
  }, [])

  const extract = useCallback(
    async (file: File, onProgress?: ZipProgressCallback) => {
      dispose()
      const ext = file.name.toLowerCase().split('.').pop()
      if (ext === 'txt') {
        const { text, name } = await readTextFile(file)
        const noop = () => {
          /* plain text has no blob URLs */
        }
        revokeRef.current = noop
        return {
          chatText: text,
          chatFileName: name,
          blobUrlByFileName: new Map<string, string>(),
          blobUrlByBasename: new Map<string, string>(),
          lazyMedia: undefined,
          revokeAll: noop,
        } satisfies ZipExtractionResult
      }
      if (ext === 'zip') {
        const result = await extractZipFile(file, onProgress)
        revokeRef.current = result.revokeAll
        return result
      }
      throw new Error('Please upload a .zip or .txt WhatsApp export.')
    },
    [dispose],
  )

  return { extract, dispose }
}
