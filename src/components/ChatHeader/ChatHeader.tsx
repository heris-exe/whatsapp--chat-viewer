import styles from './ChatHeader.module.css'

type Props = {
  title: string
  avatarInitials: string
  onBack: () => void
  onSearchClick: () => void
  searchOpen: boolean
}

export function ChatHeader({ title, avatarInitials, onBack, onSearchClick, searchOpen }: Props) {
  return (
    <header className={styles.header}>
      <button type="button" className={styles.back} onClick={onBack} aria-label="Back to upload">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
      </button>
      <div className={styles.avatar} aria-hidden>
        {avatarInitials}
      </div>
      <div className={styles.info}>
        <div className={styles.name}>{title}</div>
        <div className={styles.status}>tap here for contact info</div>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.btn} ${searchOpen ? styles.btnActive : ''}`}
          onClick={onSearchClick}
          aria-label="Search messages"
          aria-pressed={searchOpen}
          title="Search"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
            />
          </svg>
        </button>
        <button type="button" className={styles.btn} aria-label="More options" title="More options">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <circle cx="12" cy="5" r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="12" cy="19" r="1.5" />
          </svg>
        </button>
      </div>
    </header>
  )
}
