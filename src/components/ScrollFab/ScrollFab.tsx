import { useCallback, useEffect, useState } from 'react'
import styles from './ScrollFab.module.css'

type Props = {
  scrollElement: HTMLElement | null
}

export function ScrollFab({ scrollElement }: Props) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = scrollElement
    if (!el) return

    const onScroll = () => {
      const fromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
      setVisible(fromBottom > 200)
    }

    el.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => el.removeEventListener('scroll', onScroll)
  }, [scrollElement])

  const scrollToBottom = useCallback(() => {
    scrollElement?.scrollTo({ top: scrollElement.scrollHeight, behavior: 'smooth' })
  }, [scrollElement])

  if (!scrollElement) return null

  return (
    <button
      type="button"
      className={`${styles.fab} ${visible ? styles.visible : ''}`}
      onClick={scrollToBottom}
      aria-label="Scroll to bottom"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
      </svg>
    </button>
  )
}
