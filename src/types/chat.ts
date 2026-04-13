export type MessageType =
  | 'text'
  | 'media'
  | 'media_omitted'
  | 'system'
  | 'deleted'
  | 'sticker'
  | 'location'

export type MediaFileType = 'image' | 'video' | 'audio' | 'document' | 'sticker'

export interface ParsedMessage {
  id: string
  timestamp: Date
  author: string | null
  body: string
  type: MessageType
  mediaFileName?: string
  mediaBlobUrl?: string
  mediaFileType?: MediaFileType
}

export type ChatPlatform = 'ios' | 'android'

export interface RawParsedLine {
  timestamp: Date
  author: string | null
  body: string
}

/** Lazy ZIP media: create object URLs on demand (see createLazyMediaResolver). */
export type MediaUrlResolverApi = {
  ensureMediaUrl: (logicalName: string) => Promise<string | undefined>
  pinUrl: (url: string) => void
  unpinUrl: (url: string) => void
}

export interface ZipExtractionResult {
  chatText: string
  chatFileName: string
  /** Eager maps; empty for ZIP when lazyMedia is set (parse + UI resolve later). */
  blobUrlByFileName: Map<string, string>
  blobUrlByBasename: Map<string, string>
  /** Present for .zip exports: resolve blob URLs per media file with LRU + pin. */
  lazyMedia?: MediaUrlResolverApi
  revokeAll: () => void
}

export interface ZipExtractionProgress {
  phase: 'reading' | 'extracting' | 'done' | 'error'
  percent: number
  label: string
}
