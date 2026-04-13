import { memo, type ReactNode } from 'react'
import { useMediaUrl } from '../../context/MediaUrlContext'
import type { MessageGroupFlags } from '../../parser/dateUtils'
import type { ParsedMessage } from '../../types/chat'
import { formatBubbleTime } from '../../parser/dateUtils'
import { authorColor } from '../../utils/authorColor'
import { highlightText } from '../../utils/highlight'
import { AudioPlayer } from '../AudioPlayer/AudioPlayer'
import styles from './MessageBubble.module.css'

type Props = {
  message: ParsedMessage
  isSelf: boolean
  isGroup: boolean
  group: MessageGroupFlags
  searchQuery: string
  onImageClick?: (src: string) => void
}

/** WhatsApp iOS-style `<attached: file.ext>` removed for display */
function stripAttachedTags(s: string): string {
  return s.replace(/<attached:\s*[^>]+\s*>/gi, '').trim()
}

function imageCaption(body: string, mediaFileName: string | undefined): string {
  const cleaned = stripAttachedTags(body)
  if (!mediaFileName) return cleaned
  const esc = mediaFileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return cleaned
    .replace(new RegExp(`^\\s*${esc}\\s*(\\(file attached\\))?\\s*`, 'i'), '')
    .replace(/\s*\(file attached\)\s*$/i, '')
    .trim()
}

function docBadge(file: string): string {
  const e = file.split('.').pop()?.toLowerCase()
  if (!e) return 'FILE'
  if (e === 'pdf') return 'PDF'
  if (e === 'doc' || e === 'docx') return 'DOC'
  if (e === 'xls' || e === 'xlsx') return 'XLS'
  return e.length > 4 ? e.slice(0, 4).toUpperCase() : e.toUpperCase()
}

function Ticks({ blue = true }: { blue?: boolean }) {
  return (
    <span className={`${styles.ticks} ${blue ? styles.ticksBlue : styles.ticksGray}`} aria-hidden>
      <svg viewBox="0 0 16 11" fill="currentColor">
        <path d="M11.071.653a.75.75 0 0 1 1.06 1.061L6.72 7.125l-.53-.531 4.88-5.94zM1.22 5.47l4.5 4.5-.53.53-4.5-4.5L1.22 5.47zm5.5 4.5-1.06-1.061L11.07 2.8l1.061 1.06-5.41 6.11z" />
      </svg>
    </span>
  )
}

function messageBubblePropsEqual(prev: Props, next: Props): boolean {
  if (prev.message.id !== next.message.id) return false
  if (prev.isSelf !== next.isSelf) return false
  if (prev.isGroup !== next.isGroup) return false
  if (prev.searchQuery !== next.searchQuery) return false
  if (prev.onImageClick !== next.onImageClick) return false
  const pm = prev.message
  const nm = next.message
  if (
    pm.type !== nm.type ||
    pm.body !== nm.body ||
    pm.author !== nm.author ||
    pm.mediaFileName !== nm.mediaFileName ||
    pm.mediaBlobUrl !== nm.mediaBlobUrl ||
    pm.mediaFileType !== nm.mediaFileType
  ) {
    return false
  }
  if (pm.timestamp.getTime() !== nm.timestamp.getTime()) return false
  if (
    prev.group.isFirstInGroup !== next.group.isFirstInGroup ||
    prev.group.isLastInGroup !== next.group.isLastInGroup
  ) {
    return false
  }
  return true
}

function MessageBubbleImpl({ message, isSelf, isGroup, group, searchQuery, onImageClick }: Props) {
  const isSticker = message.type === 'sticker'
  const isMediaAttachment = message.type === 'media' && Boolean(message.mediaFileName)
  const fileForLazy = isSticker || isMediaAttachment ? message.mediaFileName : undefined
  const pinWhileActive =
    message.type === 'media' &&
    (message.mediaFileType === 'audio' ||
      message.mediaFileType === 'video' ||
      message.mediaFileType === 'document')
  const lazy = useMediaUrl(fileForLazy, { pinWhileActive })
  const mediaSrc = message.mediaBlobUrl ?? lazy.url

  const showAuthor = isGroup && !isSelf && message.author && group.isFirstInGroup
  const color = message.author ? authorColor(message.author) : undefined

  const rowClass = [
    styles.row,
    isSelf ? styles.self : styles.other,
    !group.isFirstInGroup ? styles.tight : '',
    !group.isLastInGroup ? styles.grouped : '',
    group.isLastInGroup ? styles.spaced : '',
  ]
    .filter(Boolean)
    .join(' ')

  const bubbleShell = (inner: ReactNode, showTicks?: boolean) => {
    const bubbleClass = [
      styles.bubble,
      isSelf ? styles.selfBg : styles.otherBg,
      group.isLastInGroup ? styles.withTail : '',
    ]
      .filter(Boolean)
      .join(' ')

    return (
      <div className={bubbleClass}>
        <div className={styles.clearfix}>
          <div className={styles.inner}>{inner}</div>
          <div className={styles.meta}>
            <span className={styles.time}>{formatBubbleTime(message.timestamp)}</span>
            {isSelf && showTicks ? <Ticks /> : null}
          </div>
        </div>
      </div>
    )
  }

  if (message.type === 'sticker') {
    if (lazy.loading) {
      return (
        <div className={rowClass}>
          {showAuthor && message.author && (
            <span className={styles.author} style={{ color }}>
              {message.author}
            </span>
          )}
          {bubbleShell(
            <div className={styles.mediaCard}>
              <span>Loading sticker…</span>
            </div>,
            true,
          )}
        </div>
      )
    }
    if (!mediaSrc || lazy.error) {
      return (
        <div className={rowClass}>
          {showAuthor && message.author && (
            <span className={styles.author} style={{ color }}>
              {message.author}
            </span>
          )}
          {bubbleShell(
            <div className={styles.mediaCard}>
              <span aria-hidden>⚠️</span>
              <span>Sticker unavailable</span>
            </div>,
            true,
          )}
        </div>
      )
    }
    return (
      <div className={rowClass}>
        {showAuthor && (
          <span className={styles.author} style={{ color }}>
            {message.author}
          </span>
        )}
        <div className={styles.stickerWrap}>
          <img src={mediaSrc} alt="Sticker" className={styles.sticker} />
          <span className={styles.stickerMeta}>{formatBubbleTime(message.timestamp)}</span>
        </div>
      </div>
    )
  }

  const q = searchQuery

  const renderBody = () => {
    switch (message.type) {
      case 'deleted':
        return (
          <div className={styles.deletedMsg}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728A9 9 0 0 1 5.636 5.636m12.728 12.728L5.636 5.636"
              />
            </svg>
            This message was deleted
          </div>
        )
      case 'media_omitted':
        return (
          <div className={styles.mediaOmitted}>
            <div className={styles.mediaOmittedIcon}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
                />
              </svg>
            </div>
            <div className={styles.mediaOmittedText}>Media not included in export</div>
          </div>
        )
      case 'location':
        return (
          <div className={styles.text}>
            {highlightText(message.body, q)}
            {/\S/.test(message.body) && (
              <div className={styles.locHint}>Open the maps link from the original export if needed.</div>
            )}
          </div>
        )
      case 'media':
        if (message.mediaFileType === 'image') {
          const lineRest = stripAttachedTags(message.body.split('\n').slice(1).join('\n').trim())
          const cap =
            lineRest ||
            imageCaption(message.body.split('\n')[0]?.trim() ?? '', message.mediaFileName)
          if (lazy.loading) {
            return (
              <div className={styles.mediaCard}>
                <span>Loading image…</span>
              </div>
            )
          }
          if (!mediaSrc || lazy.error) {
            return (
              <div className={styles.mediaCard}>
                <span aria-hidden>⚠️</span>
                <span>Media unavailable</span>
              </div>
            )
          }
          return (
            <>
              <button
                type="button"
                className={`${styles.imgBtn} ${styles.msgImage}`}
                onClick={() => onImageClick?.(mediaSrc)}
                aria-label="View image"
              >
                <img src={mediaSrc} alt="" decoding="async" loading="lazy" />
              </button>
              {cap ? <div className={styles.caption}>{highlightText(cap, q)}</div> : null}
            </>
          )
        }
        if (message.mediaFileType === 'video') {
          const vidCap =
            stripAttachedTags(message.body.split('\n').slice(1).join('\n').trim()) ||
            imageCaption(message.body.split('\n')[0]?.trim() ?? '', message.mediaFileName)
          if (lazy.loading) {
            return (
              <div className={styles.mediaCard}>
                <span>Loading video…</span>
              </div>
            )
          }
          if (!mediaSrc || lazy.error) {
            return (
              <div className={styles.mediaCard}>
                <span aria-hidden>⚠️</span>
                <span>Media unavailable</span>
              </div>
            )
          }
          return (
            <>
              <video className={styles.video} src={mediaSrc} controls playsInline />
              {vidCap ? <div className={styles.caption}>{highlightText(vidCap, q)}</div> : null}
            </>
          )
        }
        if (message.mediaFileType === 'audio') {
          const audioCap =
            stripAttachedTags(message.body.split('\n').slice(1).join('\n').trim()) ||
            imageCaption(message.body.split('\n')[0]?.trim() ?? '', message.mediaFileName)
          if (lazy.loading) {
            return (
              <div className={styles.mediaCard}>
                <span>Loading audio…</span>
              </div>
            )
          }
          if (!mediaSrc || lazy.error) {
            return (
              <div className={styles.mediaCard}>
                <span aria-hidden>⚠️</span>
                <span>Media unavailable</span>
              </div>
            )
          }
          return (
            <>
              <AudioPlayer src={mediaSrc} variant={isSelf ? 'self' : 'other'} />
              {audioCap ? (
                <div className={styles.caption}>{highlightText(audioCap, q)}</div>
              ) : null}
            </>
          )
        }
        if (message.mediaFileType === 'document') {
          const name = message.mediaFileName ?? 'document'
          const docCap =
            stripAttachedTags(message.body.split('\n').slice(1).join('\n').trim()) ||
            imageCaption(message.body.split('\n')[0]?.trim() ?? '', message.mediaFileName)
          if (lazy.loading) {
            return (
              <div className={styles.mediaCard}>
                <span>Loading document…</span>
              </div>
            )
          }
          if (!mediaSrc || lazy.error) {
            return (
              <div className={styles.mediaCard}>
                <span aria-hidden>⚠️</span>
                <span>Media unavailable</span>
              </div>
            )
          }
          return (
            <>
              <a className={styles.docCard} href={mediaSrc} download={name}>
                <div className={styles.docIconBox}>{docBadge(name)}</div>
                <div className={styles.docInfo}>
                  <div className={styles.docName}>{name}</div>
                  <div className={styles.docMeta}>
                    {docCap ? `${docCap.slice(0, 80)}${docCap.length > 80 ? '…' : ''} · ` : ''}
                    Document · tap to download
                  </div>
                </div>
              </a>
            </>
          )
        }
        return (
          <div className={styles.mediaCard}>
            <span aria-hidden>⚠️</span>
            <span>Media unavailable</span>
          </div>
        )
      default:
        return <div className={styles.text}>{highlightText(message.body, q)}</div>
    }
  }

  return (
    <div className={rowClass}>
      {showAuthor && (
        <span className={styles.author} style={{ color }}>
          {message.author}
        </span>
      )}
      {bubbleShell(renderBody(), true)}
    </div>
  )
}

export const MessageBubble = memo(MessageBubbleImpl, messageBubblePropsEqual)
