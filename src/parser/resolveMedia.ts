import type { MediaFileType, ParsedMessage } from '../types/chat'

function basename(path: string): string {
  const parts = path.replace(/\\/g, '/').split('/')
  return parts[parts.length - 1] ?? path
}

function lookupBlobUrl(
  name: string | undefined,
  fileMap: Map<string, string>,
  basenameMap: Map<string, string>,
): string | undefined {
  if (!name) return undefined
  if (fileMap.has(name)) return fileMap.get(name)
  const base = basename(name)
  if (fileMap.has(base)) return fileMap.get(base)
  return basenameMap.get(base)
}

function blobTypeFromFileName(file: string): MediaFileType | undefined {
  const lower = file.toLowerCase()
  if (/\.(jpe?g|png|gif)$/.test(lower)) return 'image'
  if (/\.(mp4|mov)$/.test(lower)) return 'video'
  if (/\.(opus|ogg|mp3|m4a)$/.test(lower)) return 'audio'
  if (/\.webp$/.test(lower)) return 'sticker'
  if (/\.(pdf|docx?|xlsx?)$/.test(lower)) return 'document'
  return undefined
}

export function resolveMediaForMessages(
  messages: ParsedMessage[],
  blobUrlByFileName: Map<string, string>,
  blobUrlByBasename: Map<string, string>,
): ParsedMessage[] {
  return messages.map((m) => {
    if (m.type !== 'media' && m.type !== 'sticker') return m
    const url = lookupBlobUrl(m.mediaFileName, blobUrlByFileName, blobUrlByBasename)
    const inferred = m.mediaFileType ?? blobTypeFromFileName(m.mediaFileName ?? '')
    if (!url) {
      return {
        ...m,
        mediaBlobUrl: undefined,
        mediaFileType: inferred ?? m.mediaFileType,
      }
    }
    return {
      ...m,
      mediaBlobUrl: url,
      mediaFileType: inferred ?? m.mediaFileType,
    }
  })
}
