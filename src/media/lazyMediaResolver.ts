import type JSZip from 'jszip'
import type { MediaUrlResolverApi } from '../types/chat'
import { createConcurrencyLimiter } from '../utils/decodeConcurrency'
import { lookupZipEntryPath } from './zipPathLookup'

const LRU_MAX = 48

type ZipPath = string

export type LazyMediaResolverOptions = {
  /** Max parallel JSZip blob decodes (lower on large archives to cap memory). */
  decodeConcurrency?: number
}

/**
 * Lazy blob URLs from a loaded JSZip + path maps (no eager decode).
 * Keeps the zip in memory until dispose; URLs are LRU-evicted with pin support.
 */
export function createLazyMediaResolver(
  zip: JSZip,
  zipEntryByFileName: Map<ZipPath, ZipPath>,
  zipEntryByBasename: Map<ZipPath, ZipPath>,
  options?: LazyMediaResolverOptions,
): { api: MediaUrlResolverApi; dispose: () => void } {
  const decodeConcurrency = Math.max(1, options?.decodeConcurrency ?? 6)
  const limitDecode = createConcurrencyLimiter(decodeConcurrency)

  let dead = false
  let zipRef: JSZip | null = zip
  /** zipPath -> blob URL */
  const cache = new Map<ZipPath, { url: string; pins: number }>()
  /** Coalesce concurrent decode for the same zip entry */
  const inFlightDecode = new Map<ZipPath, Promise<Blob>>()
  /** LRU order: oldest first */
  const lru: ZipPath[] = []
  /** URLs created when cache was full of pinned rows; revoked on dispose */
  const overflowUrls: string[] = []

  const touch = (zipPath: ZipPath) => {
    const i = lru.indexOf(zipPath)
    if (i >= 0) lru.splice(i, 1)
    lru.push(zipPath)
  }

  const evictOneUnpinned = (): boolean => {
    for (let i = 0; i < lru.length; i++) {
      const zipPath = lru[i]!
      const row = cache.get(zipPath)
      if (!row || row.pins > 0) continue
      URL.revokeObjectURL(row.url)
      cache.delete(zipPath)
      lru.splice(i, 1)
      return true
    }
    return false
  }

  const dispose = () => {
    dead = true
    zipRef = null
    inFlightDecode.clear()
    for (const row of cache.values()) {
      URL.revokeObjectURL(row.url)
    }
    cache.clear()
    lru.length = 0
    for (const u of overflowUrls) {
      URL.revokeObjectURL(u)
    }
    overflowUrls.length = 0
  }

  const loadBlob = (zipPath: ZipPath): Promise<Blob> => {
    const existing = inFlightDecode.get(zipPath)
    if (existing) return existing

    const p = limitDecode(async () => {
      const z = zipRef
      if (!z || dead) throw new Error('disposed')
      const entry = z.file(zipPath)
      if (!entry) throw new Error('missing')
      return entry.async('blob')
    })
    inFlightDecode.set(zipPath, p)
    void p.finally(() => {
      inFlightDecode.delete(zipPath)
    })
    return p
  }

  const ensureMediaUrl = async (logicalName: string): Promise<string | undefined> => {
    if (dead) return undefined
    const zipPath = lookupZipEntryPath(logicalName, zipEntryByFileName, zipEntryByBasename)
    if (!zipPath) return undefined

    const existing = cache.get(zipPath)
    if (existing) {
      touch(zipPath)
      return existing.url
    }

    while (cache.size >= LRU_MAX && !dead) {
      if (!evictOneUnpinned()) break
    }

    let blob: Blob
    try {
      blob = await loadBlob(zipPath)
    } catch {
      return undefined
    }
    if (dead) return undefined

    const url = URL.createObjectURL(blob)
    if (dead) {
      URL.revokeObjectURL(url)
      return undefined
    }

    if (cache.size >= LRU_MAX) {
      overflowUrls.push(url)
      return url
    }

    cache.set(zipPath, { url, pins: 0 })
    lru.push(zipPath)
    return url
  }

  const pinUrl = (url: string) => {
    for (const row of cache.values()) {
      if (row.url === url) {
        row.pins += 1
        return
      }
    }
  }

  const unpinUrl = (url: string) => {
    for (const row of cache.values()) {
      if (row.url === url) {
        row.pins = Math.max(0, row.pins - 1)
        return
      }
    }
  }

  const api: MediaUrlResolverApi = {
    ensureMediaUrl,
    pinUrl,
    unpinUrl,
  }

  return { api, dispose }
}
