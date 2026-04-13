import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { MediaUrlResolverApi } from '../types/chat'

const MediaUrlContext = createContext<MediaUrlResolverApi | null>(null)

export function MediaUrlProvider({
  resolver,
  children,
}: {
  resolver: MediaUrlResolverApi | null
  children: ReactNode
}) {
  return <MediaUrlContext.Provider value={resolver}>{children}</MediaUrlContext.Provider>
}

export function useMediaUrlContext(): MediaUrlResolverApi | null {
  return useContext(MediaUrlContext)
}

export function useMediaUrl(
  fileName: string | undefined,
  opts?: { pinWhileActive?: boolean },
): { url: string | undefined; loading: boolean; error: boolean } {
  const resolver = useMediaUrlContext()
  const [url, setUrl] = useState<string | undefined>(undefined)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!fileName || !resolver) {
      setUrl(undefined)
      setLoading(false)
      setError(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(false)
    setUrl(undefined)
    void resolver
      .ensureMediaUrl(fileName)
      .then((u) => {
        if (cancelled) return
        setLoading(false)
        if (!u) {
          setError(true)
          setUrl(undefined)
          return
        }
        setUrl(u)
        setError(false)
      })
      .catch(() => {
        if (cancelled) return
        setLoading(false)
        setError(true)
        setUrl(undefined)
      })
    return () => {
      cancelled = true
    }
  }, [fileName, resolver])

  useEffect(() => {
    if (!opts?.pinWhileActive || !url || !resolver) return
    resolver.pinUrl(url)
    return () => {
      resolver.unpinUrl(url)
    }
  }, [opts?.pinWhileActive, url, resolver])

  return { url, loading, error }
}
