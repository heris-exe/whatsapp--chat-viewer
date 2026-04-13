import { formatDateSeparator } from '../../parser/dateUtils'
import styles from './DateSeparator.module.css'

type Props = { date: Date }

export function DateSeparator({ date }: Props) {
  return (
    <div className={styles.wrap}>
      <span className={styles.chip}>{formatDateSeparator(date)}</span>
    </div>
  )
}
