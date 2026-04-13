import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { MessageGroupFlags } from '../../parser/dateUtils'
import { computeGroupFlags } from '../../parser/dateUtils'
import type { ParsedMessage } from '../../types/chat'
import { ChatDecorBar } from '../ChatDecorBar/ChatDecorBar'
import { DateSeparator } from '../DateSeparator/DateSeparator'
import { MessageBubble } from '../MessageBubble/MessageBubble'
import { ScrollFab } from '../ScrollFab/ScrollFab'
import { SystemMessage } from '../SystemMessage/SystemMessage'
import styles from './MessageList.module.css'

function sameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

type Row =
  | { kind: 'date'; key: string; date: Date }
  | { kind: 'system'; key: string; message: ParsedMessage }
  | { kind: 'bubble'; key: string; message: ParsedMessage; group: MessageGroupFlags }

function buildRows(messages: ParsedMessage[]): Row[] {
  const flags = computeGroupFlags(messages)
  const rows: Row[] = []

  for (let i = 0; i < messages.length; i++) {
    const m = messages[i]
    const prev = i > 0 ? messages[i - 1] : null
    if (!prev || !sameCalendarDay(m.timestamp, prev.timestamp)) {
      rows.push({ kind: 'date', key: `d-${m.id}`, date: m.timestamp })
    }
    if (m.type === 'system') {
      rows.push({ kind: 'system', key: m.id, message: m })
    } else {
      rows.push({ kind: 'bubble', key: m.id, message: m, group: flags[i] })
    }
  }

  return rows
}

type Props = {
  messages: ParsedMessage[]
  selfAuthor: string | null
  searchQuery: string
  onImageClick: (src: string) => void
}

export function MessageList({ messages, selfAuthor, searchQuery, onImageClick }: Props) {
  const parentRef = useRef<HTMLDivElement | null>(null)
  const [scrollHost, setScrollHost] = useState<HTMLDivElement | null>(null)

  const bindScroller = useCallback((el: HTMLDivElement | null) => {
    parentRef.current = el
    setScrollHost(el)
  }, [])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return messages
    return messages.filter((m) => m.body.toLowerCase().includes(q))
  }, [messages, searchQuery])

  const isGroup = useMemo(() => {
    const s = new Set<string>()
    for (const m of messages) {
      if (m.author) s.add(m.author)
    }
    return s.size > 2
  }, [messages])

  const rows = useMemo(() => buildRows(filtered), [filtered])

  const getScrollElement = useCallback(() => parentRef.current, [])
  const estimateSize = useCallback(() => 72, [])
  const getItemKey = useCallback((index: number) => rows[index]?.key ?? index, [rows])

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement,
    estimateSize,
    overscan: 18,
    getItemKey,
  })

  const rowsRef = useRef(rows)
  rowsRef.current = rows
  const virtualizerRef = useRef(virtualizer)
  virtualizerRef.current = virtualizer

  useEffect(() => {
    if (messages.length === 0) return
    const r = rowsRef.current
    if (r.length === 0) return
    const id = requestAnimationFrame(() => {
      virtualizerRef.current.scrollToIndex(r.length - 1, { align: 'end' })
    })
    return () => cancelAnimationFrame(id)
  }, [messages.length])

  return (
    <>
      <div ref={bindScroller} className={styles.scroller}>
        <div
          className={styles.inner}
          style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const row = rows[virtualRow.index]
            if (!row) return null
            return (
              <div
                key={row.key}
                data-index={virtualRow.index}
                ref={virtualizer.measureElement}
                className={styles.item}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                {row.kind === 'date' && <DateSeparator date={row.date} />}
                {row.kind === 'system' && <SystemMessage text={row.message.body} />}
                {row.kind === 'bubble' && (
                  <div className={styles.bubbleRow}>
                    <MessageBubble
                      message={row.message}
                      isSelf={Boolean(selfAuthor && row.message.author === selfAuthor)}
                      isGroup={isGroup}
                      group={row.group}
                      searchQuery={searchQuery}
                      onImageClick={onImageClick}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <ScrollFab scrollElement={scrollHost} />
      <ChatDecorBar />
    </>
  )
}
