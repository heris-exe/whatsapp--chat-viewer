import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import styles from './AudioPlayer.module.css'

const WAVE_HEIGHTS = [
  3, 6, 10, 16, 22, 18, 14, 20, 26, 18, 12, 22, 28, 20, 14, 10, 18, 24, 16, 10, 20, 26, 18, 14, 10, 6, 4, 3,
]

type Props = { src: string; variant?: 'self' | 'other' }

function formatDur(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function AudioPlayer({ src, variant = 'other' }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [duration, setDuration] = useState(0)
  const [current, setCurrent] = useState(0)

  const bars = useMemo(() => WAVE_HEIGHTS.slice(0, 24), [])

  const toggle = useCallback(() => {
    const el = audioRef.current
    if (!el) return
    if (el.paused) {
      void el.play()
    } else {
      el.pause()
    }
  }, [])

  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    const onMeta = () => setDuration(el.duration || 0)
    const onTime = () => setCurrent(el.currentTime)
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    el.addEventListener('loadedmetadata', onMeta)
    el.addEventListener('timeupdate', onTime)
    el.addEventListener('play', onPlay)
    el.addEventListener('pause', onPause)
    return () => {
      el.removeEventListener('loadedmetadata', onMeta)
      el.removeEventListener('timeupdate', onTime)
      el.removeEventListener('play', onPlay)
      el.removeEventListener('pause', onPause)
    }
  }, [src])

  return (
    <div className={styles.player}>
      <audio ref={audioRef} src={src} preload="metadata" />
      <button type="button" className={styles.playBtn} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
        {playing ? (
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
            <rect x="5" y="4" width="5" height="16" rx="1" fill="currentColor" />
            <rect x="14" y="4" width="5" height="16" rx="1" fill="currentColor" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
            <path d="M8 5.14v14l11-7-11-7z" fill="currentColor" />
          </svg>
        )}
      </button>
      <div className={`${styles.waveform} ${variant === 'self' ? styles.waveformSelf : ''}`} aria-hidden>
        {bars.map((h, i) => (
          <div
            key={i}
            className={styles.waveBar}
            style={{ height: `${Math.max(3, h)}px`, animationDelay: `${i * 60}ms` }}
          />
        ))}
      </div>
      <span className={styles.dur}>{formatDur(playing ? current : duration)}</span>
    </div>
  )
}
