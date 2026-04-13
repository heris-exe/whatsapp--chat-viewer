import styles from './SystemMessage.module.css'

type Props = { text: string }

export function SystemMessage({ text }: Props) {
  return (
    <div className={styles.wrap}>
      <span className={styles.pill}>{text}</span>
    </div>
  )
}
