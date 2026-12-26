import { useEffect } from 'react'
import {
  AppleLogoIcon,
  MusicNoteIcon,
  PauseIcon,
  PlayIcon,
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { formatTime, usePreviewPlayback } from '@/hooks/use-preview-playback'
import { cn } from '@/lib/utils'

const DEFAULT_PREVIEW_SECONDS = 30

interface PreviewPlayerProps {
  previewUrl?: string
  appleMusicId?: string
  autoPlay?: boolean
}

/** Plays a song preview from an audio URL. */
export function PreviewPlayer({
  previewUrl,
  appleMusicId,
  autoPlay = false,
}: PreviewPlayerProps) {
  const { state, play, stop, togglePlayPause, seek, currentUrl } =
    usePreviewPlayback()

  useEffect(() => {
    if (autoPlay && previewUrl) void play(previewUrl)
    return stop
  }, [autoPlay, previewUrl, play, stop])

  if (!previewUrl) {
    return (
      <div className="flex items-center gap-3 rounded-full bg-muted px-2 py-1.5">
        <div className="flex size-8 items-center justify-center rounded-full bg-secondary">
          <MusicNoteIcon
            weight="duotone"
            className="size-4 text-muted-foreground"
          />
        </div>
        <span className="text-sm text-muted-foreground">
          No preview available
        </span>
      </div>
    )
  }

  const isCurrentTrack = currentUrl === previewUrl
  const isPlaying = isCurrentTrack && state.isPlaying
  const isLoading = isCurrentTrack && state.isLoading
  const error = isCurrentTrack ? state.error : null
  const currentTime = isCurrentTrack ? state.currentTime : 0
  const duration = (isCurrentTrack && state.duration) || DEFAULT_PREVIEW_SECONDS

  const handleToggle = () => togglePlayPause(previewUrl)

  if (error?.includes('Tap to play')) {
    return (
      <Button
        className="w-full justify-start gap-3"
        aria-label="Play preview"
        onClick={handleToggle}
      >
        <PlayIcon weight="duotone" className="size-5" />
        Tap to play
      </Button>
    )
  }

  if (error) {
    return (
      <p className="rounded-full bg-destructive/10 px-3 py-1.5 text-sm text-destructive dark:bg-destructive/20">
        {error}
      </p>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant={isPlaying ? 'secondary' : 'default'}
        size="icon"
        className={cn(
          'size-10 shrink-0 rounded-full',
          isPlaying && 'bg-primary text-primary-foreground',
        )}
        aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
        onClick={handleToggle}
        disabled={isLoading}
      >
        {isLoading ? (
          <Spinner />
        ) : isPlaying ? (
          <PauseIcon weight="duotone" className="size-5" />
        ) : (
          <PlayIcon weight="duotone" className="size-5" />
        )}
      </Button>

      <span className="w-7 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground">
        {formatTime(currentTime)}
      </span>
      <input
        aria-label="Preview position"
        type="range"
        min={0}
        max={duration}
        step={0.1}
        value={currentTime}
        onChange={(e) => seek(e.target.valueAsNumber)}
        className="h-1 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110"
      />
      <span className="w-7 shrink-0 text-[10px] tabular-nums text-muted-foreground">
        {formatTime(duration)}
      </span>

      {appleMusicId ? (
        <a
          href={`https://music.apple.com/song/${appleMusicId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
          title="Open in Apple Music"
        >
          <AppleLogoIcon weight="duotone" className="size-5" />
        </a>
      ) : (
        <span className="shrink-0 text-[10px] text-muted-foreground">
          preview
        </span>
      )}
    </div>
  )
}
