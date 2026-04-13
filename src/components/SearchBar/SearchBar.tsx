import { useEffect, useRef } from 'react'
import styles from './SearchBar.module.css'

type Props = {
  open: boolean
  query: string
  onQueryChange: (q: string) => void
  onClose: () => void
  resultCount: number
  /** True while match count reflects a deferred query behind the input */
  countsPending?: boolean
}

export function SearchBar({
  open,
  query,
  onQueryChange,
  onClose,
  resultCount,
  countsPending = false,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      inputRef.current?.focus()
    }
  }, [open])

  return (
    <div className={`${styles.bar} ${open ? styles.visible : ''}`} aria-hidden={!open}>
      <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Close search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
        </svg>
      </button>
      <input
        ref={inputRef}
        className={styles.input}
        placeholder="Search messages…"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        aria-label="Search messages"
        tabIndex={open ? 0 : -1}
      />
      <span className={styles.meta} aria-live="polite">
        {open && query.trim()
          ? countsPending
            ? 'Searching…'
            : `${resultCount} match${resultCount === 1 ? '' : 'es'}`
          : ''}
      </span>
      <span className={styles.decorIcon} aria-hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
          />
        </svg>
      </span>
    </div>
  )
}
