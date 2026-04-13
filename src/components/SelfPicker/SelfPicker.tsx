import styles from './SelfPicker.module.css'

type Props = {
  authors: string[]
  value: string | null
  onChange: (author: string | null) => void
}

export function SelfPicker({ authors, value, onChange }: Props) {
  if (authors.length === 0) return null

  return (
    <div className={styles.banner}>
      <p className={styles.text}>
        Pick which name is <strong>you</strong> so your messages align on the right (like WhatsApp).
      </p>
      <select
        className={styles.select}
        aria-label="Your name in this export"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value ? e.target.value : null)}
      >
        <option value="">Select your name…</option>
        {authors.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
      </select>
    </div>
  )
}
