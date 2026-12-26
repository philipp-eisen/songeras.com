import { useEffect, useRef, useState } from 'react'

export type SongStatus =
  | 'loading'
  | 'playing'
  | 'paused'
  /** The browser waits for a tap before it plays sound */
  | 'blocked'
  | 'failed'

/** Play a song preview. A new URL starts to play automatically. */
export function useSong(url: string | undefined) {
  // One audio element for all songs: after one tap, phones let it play again.
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [status, setStatus] = useState<SongStatus>('loading')
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!url) return
    const audio = (audioRef.current ??= new Audio())
    const events = new AbortController()
    const on = (type: string, listener: () => void) =>
      audio.addEventListener(type, listener, { signal: events.signal })

    on('playing', () => setStatus('playing'))
    on('pause', () => setStatus('paused'))
    on('error', () => setStatus('failed'))
    on('timeupdate', () =>
      setProgress(audio.duration ? audio.currentTime / audio.duration : 0),
    )

    audio.src = url
    audio.play().catch((error: unknown) => {
      if (events.signal.aborted) return
      const isBlocked =
        error instanceof DOMException && error.name === 'NotAllowedError'
      setStatus(isBlocked ? 'blocked' : 'failed')
    })

    return () => {
      events.abort()
      audio.pause()
      audio.removeAttribute('src')
      setStatus('loading')
      setProgress(0)
    }
  }, [url])

  const toggle = () => {
    const audio = audioRef.current
    if (!audio) return
    if (status === 'playing') audio.pause()
    else audio.play().catch(() => setStatus('failed'))
  }

  return { status, progress, toggle }
}
