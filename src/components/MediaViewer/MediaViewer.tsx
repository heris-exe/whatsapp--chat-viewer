import { useEffect } from 'react'
import styles from './MediaViewer.module.css'

type Props = {
  src: string
  alt?: string
  onClose: () => void
}

export function MediaViewer({ src, alt = '', onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Image preview">
      <button type="button" className={styles.backdrop} onClick={onClose} aria-label="Close preview" />
      <div className={styles.frame}>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
        <img src={src} alt={alt} className={styles.img} />
      </div>
    </div>
  )
}
