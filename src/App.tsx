import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { ChatHeader } from './components/ChatHeader/ChatHeader'
import { FileUpload } from './components/FileUpload/FileUpload'
import { MediaViewer } from './components/MediaViewer/MediaViewer'
import { MessageList } from './components/MessageList/MessageList'
import { SearchBar } from './components/SearchBar/SearchBar'
import { SelfPicker } from './components/SelfPicker/SelfPicker'
import { MediaUrlProvider } from './context/MediaUrlContext'
import { useChatParser } from './hooks/useChatParser'
import { useZipExtractor } from './hooks/useZipExtractor'
import type { MediaUrlResolverApi, ParsedMessage, ZipExtractionProgress } from './types/chat'
import { avatarInitials } from './utils/avatarInitials'
import { deriveChatTitle } from './utils/chatTitle'
import styles from './App.module.css'

function uniqueAuthors(messages: ParsedMessage[]): string[] {
  const s = new Set<string>()
  for (const m of messages) {
    if (m.author) s.add(m.author)
  }
  return [...s].sort((a, b) => a.localeCompare(b))
}

export default function App() {
  const { extract, dispose } = useZipExtractor()
  const parseChat = useChatParser()
  const parseAbortRef = useRef<AbortController | null>(null)
  const [, startTransition] = useTransition()

  const [messages, setMessages] = useState<ParsedMessage[]>([])
  const [chatTitle, setChatTitle] = useState('WhatsApp Chat')
  const [selfAuthor, setSelfAuthor] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState<ZipExtractionProgress | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null)
  const [mediaResolver, setMediaResolver] = useState<MediaUrlResolverApi | null>(null)
  const deferredSearchQuery = useDeferredValue(searchQuery)

  const authors = useMemo(() => uniqueAuthors(messages), [messages])
  const initials = useMemo(() => avatarInitials(chatTitle), [chatTitle])

  useEffect(() => {
    if (authors.includes('You')) {
      setSelfAuthor('You')
    } else if (authors.length === 1) {
      setSelfAuthor(authors[0] ?? null)
    } else {
      setSelfAuthor(null)
    }
  }, [authors])

  const searchResultCount = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase()
    if (!q) return messages.length
    return messages.filter((m) => m.body.toLowerCase().includes(q)).length
  }, [messages, deferredSearchQuery])

  const handleImageClick = useCallback(
    (src: string) => {
      mediaResolver?.pinUrl(src)
      setLightboxSrc(src)
    },
    [mediaResolver],
  )

  const closeLightbox = useCallback(() => {
    if (lightboxSrc) {
      mediaResolver?.unpinUrl(lightboxSrc)
    }
    setLightboxSrc(null)
  }, [lightboxSrc, mediaResolver])

  const resetChat = useCallback(() => {
    parseAbortRef.current?.abort()
    parseAbortRef.current = null
    dispose()
    setMediaResolver(null)
    setMessages([])
    setError(null)
    setProgress(null)
    setSearchOpen(false)
    setSearchQuery('')
    setLightboxSrc(null)
    setChatTitle('WhatsApp Chat')
    setSelfAuthor(null)
  }, [dispose])

  const handleFile = useCallback(
    async (file: File) => {
      parseAbortRef.current?.abort()
      const ac = new AbortController()
      parseAbortRef.current = ac

      setError(null)
      setLoading(true)
      setProgress({ phase: 'reading', percent: 0, label: 'Preparing…' })
      setSearchQuery('')
      setSearchOpen(false)
      setLightboxSrc(null)

      try {
        const result = await extract(file, setProgress)
        if (ac.signal.aborted) {
          result.revokeAll()
          setLoading(false)
          setProgress(null)
          return
        }

        setProgress({ phase: 'reading', percent: 99, label: 'Parsing chat…' })
        const parsed = await parseChat(
          result.chatText,
          result.blobUrlByFileName,
          result.blobUrlByBasename,
          ac.signal,
        )

        if (ac.signal.aborted) {
          result.revokeAll()
          setLoading(false)
          setProgress(null)
          return
        }

        if (parsed.length === 0) {
          result.revokeAll()
          dispose()
          setMediaResolver(null)
          setError(
            'No messages could be read from this file. Make sure it is an unmodified WhatsApp export (.txt inside the ZIP, or a plain .txt export).',
          )
          setMessages([])
          setLoading(false)
          setProgress(null)
          return
        }

        setProgress({ phase: 'done', percent: 100, label: 'Rendering chat…' })
        startTransition(() => {
          setMessages(parsed)
          setChatTitle(deriveChatTitle(result.chatFileName))
          setMediaResolver(result.lazyMedia ?? null)
          setLoading(false)
          setProgress(null)
        })
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') {
          setLoading(false)
          setProgress(null)
          return
        }
        const msg = e instanceof Error ? e.message : 'Something went wrong while reading the file.'
        setError(msg)
        setMessages([])
        setMediaResolver(null)
        setLoading(false)
        setProgress(null)
      }
    },
    [extract, parseChat, dispose, startTransition],
  )

  const inChat = messages.length > 0

  return (
    <div className={styles.app}>
      {!inChat && (
        <div className={styles.uploadScreen}>
          <div className={styles.uploadCard}>
            <div className={styles.uploadLogo} aria-hidden>
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.126.558 4.122 1.532 5.852L.057 23.572a.5.5 0 0 0 .614.614l5.72-1.475A11.952 11.952 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.88 0-3.638-.49-5.163-1.345l-.37-.213-3.815.984.998-3.739-.228-.382A9.953 9.953 0 0 1 2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
              </svg>
            </div>

            <h1 className={styles.uploadTitle}>
              Your chats,
              <br />
              <em>beautifully rendered</em>
            </h1>
            <p className={styles.uploadSubtitle}>
              Drop your WhatsApp export and read it just like the real app. Supports both Android and iOS exports,
              with or without media.
            </p>

            <FileUpload onFile={handleFile} disabled={loading} />

            <p className={styles.privacyNote}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
                />
              </svg>
              Processed entirely in your browser. Nothing is uploaded.
            </p>
          </div>

          {loading && progress && (
            <div className={styles.progress} role="status" aria-live="polite">
              <div className={styles.progressLabel}>{progress.label}</div>
              {progress.phase !== 'reading' || progress.percent > 0 ? (
                <div className={styles.progressTrack}>
                  <div className={styles.progressFill} style={{ width: `${progress.percent}%` }} />
                </div>
              ) : (
                <div className={styles.spinner} />
              )}
            </div>
          )}
          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}
        </div>
      )}

      {inChat && (
        <div className={styles.chatShell}>
          <button type="button" className={styles.loadNewFab} onClick={resetChat}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"
              />
            </svg>
            Load another file
          </button>

          <ChatHeader
            title={chatTitle}
            avatarInitials={initials}
            onBack={resetChat}
            onSearchClick={() => setSearchOpen((v) => !v)}
            searchOpen={searchOpen}
          />

          <div className={`${styles.searchHost} ${searchOpen ? styles.searchHostOpen : ''}`}>
            <SearchBar
              open={searchOpen}
              query={searchQuery}
              onQueryChange={setSearchQuery}
              onClose={() => {
                setSearchOpen(false)
                setSearchQuery('')
              }}
              resultCount={searchResultCount}
              countsPending={searchQuery !== deferredSearchQuery}
            />
          </div>

          <SelfPicker authors={authors} value={selfAuthor} onChange={setSelfAuthor} />

          <main className={styles.chatMain}>
            <MediaUrlProvider resolver={mediaResolver}>
              <MessageList
                messages={messages}
                selfAuthor={selfAuthor}
                searchQuery={deferredSearchQuery}
                onImageClick={handleImageClick}
              />
            </MediaUrlProvider>
            {lightboxSrc && <MediaViewer src={lightboxSrc} onClose={closeLightbox} />}
          </main>
        </div>
      )}
    </div>
  )
}
