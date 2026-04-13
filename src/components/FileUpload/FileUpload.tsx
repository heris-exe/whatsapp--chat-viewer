import { useCallback, useRef, useState } from 'react'
import styles from './FileUpload.module.css'

type Props = {
  onFile: (file: File) => void
  disabled?: boolean
}

export function FileUpload({ onFile, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const pick = useCallback(() => {
    inputRef.current?.click()
  }, [])

  const handleFiles = useCallback(
    (list: FileList | null) => {
      if (!list?.length) return
      onFile(list[0])
    },
    [onFile],
  )

  return (
    <div className={styles.root}>
      <div
        className={`${styles.dropZone} ${dragOver ? styles.dragging : ''} ${disabled ? styles.disabled : ''}`}
        onDragEnter={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (disabled) return
          handleFiles(e.dataTransfer.files)
        }}
        onClick={() => !disabled && pick()}
        onKeyDown={(e) => {
          if (disabled) return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            pick()
          }
        }}
        role="button"
        tabIndex={0}
        aria-disabled={disabled}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".zip,.txt,application/zip,text/plain"
          className={styles.fileInput}
          onChange={(e) => {
            handleFiles(e.target.files)
            e.target.value = ''
          }}
          disabled={disabled}
        />
        <svg className={styles.dropIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
        </svg>
        <p className={styles.dropLabel}>Drag &amp; drop your file here</p>
        <p className={styles.dropHint}>ZIP or TXT · Android &amp; iOS supported</p>
      </div>

      <button type="button" className={styles.uploadBtn} disabled={disabled} onClick={(e) => { e.stopPropagation(); pick(); }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z"
          />
        </svg>
        Choose File
      </button>
    </div>
  )
}
