import type { MediaFileType, ParsedMessage } from '../types/chat'

const ZWSP = '\u200E'

const MEDIA_EXTENSIONS =
  /\.(jpe?g|png|gif|mp4|mov|opus|ogg|mp3|m4a|pdf|webp|docx?|xlsx?)$/i

const LOCATION_RE = /https?:\/\/(maps\.google\.|goo\.gl\/maps|www\.google\.com\/maps)/i

const DELETED_RE =
  /^(This message was deleted\.|You deleted this message\.?|This message was deleted)$/i

function stripLeadingZwsp(s: string): string {
  return s.replace(new RegExp(`^${ZWSP}+`), '')
}

function isMediaOmittedBody(body: string): boolean {
  const t = stripLeadingZwsp(body).trim()
  if (t === '<Media omitted>') return true
  if (/^(image|video|audio|document)\s+omitted\.?$/i.test(t)) return true
  return false
}

/** `filename.ext (file attached)` */
const FILE_ATTACHED_RE = /^(.+?\.\w{2,6})\s*\(file attached\)\s*$/i

/** Newer exports: `<attached: 000123-AUDIO-....opus>` (case-insensitive tag) */
const ATTACHED_TAG_RE = /<attached:\s*([^>]+)>/gi

function firstAttachedMediaFileName(body: string): string | undefined {
  let m: RegExpExecArray | null
  ATTACHED_TAG_RE.lastIndex = 0
  while ((m = ATTACHED_TAG_RE.exec(body)) !== null) {
    const name = m[1].trim()
    if (MEDIA_EXTENSIONS.test(name)) return name
  }
  return undefined
}

function extractMediaFileName(body: string): string | undefined {
  const attached = firstAttachedMediaFileName(body)
  if (attached) return attached

  const t = body.trim()
  const m = FILE_ATTACHED_RE.exec(t.split('\n')[0]?.trim() ?? t)
  if (m) return m[1].trim()
  const firstLine = t.split('\n')[0]?.trim() ?? ''
  if (MEDIA_EXTENSIONS.test(firstLine) && !firstLine.includes(' ')) return firstLine
  return undefined
}

function extensionMediaType(file: string): MediaFileType | undefined {
  const lower = file.toLowerCase()
  if (/\.(jpe?g|png|gif)$/.test(lower)) return 'image'
  if (/\.(mp4|mov)$/.test(lower)) return 'video'
  if (/\.(opus|ogg|mp3|m4a)$/.test(lower)) return 'audio'
  if (/\.webp$/.test(lower)) return 'sticker'
  if (/\.(pdf|docx?|xlsx?)$/.test(lower)) return 'document'
  return undefined
}

export function classifyMessage(msg: ParsedMessage): ParsedMessage {
  if (msg.author === null) {
    return { ...msg, type: 'system' }
  }

  const body = msg.body
  const trimmed = body.trim()

  if (DELETED_RE.test(trimmed)) {
    return { ...msg, type: 'deleted' }
  }

  if (isMediaOmittedBody(body)) {
    return { ...msg, type: 'media_omitted' }
  }

  if (LOCATION_RE.test(body)) {
    return { ...msg, type: 'location' }
  }

  const mediaName = extractMediaFileName(body)
  if (mediaName && MEDIA_EXTENSIONS.test(mediaName)) {
    const extType = extensionMediaType(mediaName)
    const isSticker = extType === 'sticker'
    return {
      ...msg,
      type: isSticker ? 'sticker' : 'media',
      mediaFileName: mediaName,
      mediaFileType: extType === 'sticker' ? 'sticker' : (extType ?? 'document'),
    }
  }

  if (MEDIA_EXTENSIONS.test(trimmed.split(/\s+/)[0] ?? '') && !trimmed.includes(' ')) {
    const name = trimmed
    const extType = extensionMediaType(name)
    if (extType === 'sticker') {
      return {
        ...msg,
        type: 'sticker',
        mediaFileName: name,
        mediaFileType: 'sticker',
      }
    }
    if (extType) {
      return {
        ...msg,
        type: 'media',
        mediaFileName: name,
        mediaFileType: extType,
      }
    }
  }

  return { ...msg, type: 'text' }
}

export function classifyAll(messages: ParsedMessage[]): ParsedMessage[] {
  return messages.map(classifyMessage)
}
