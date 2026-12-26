import { useState } from 'react'
import { useAction } from 'convex/react'
import { PlusIcon } from '@phosphor-icons/react'
import { ErrorText } from '@/components/error-text'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAsyncAction } from '@/hooks/use-async-action'
import { api } from '../../../convex/_generated/api'

export function ImportPlaylistCard() {
  const [playlistUrl, setPlaylistUrl] = useState('')
  const [trackCount, setTrackCount] = useState<number | null>(null)
  const { run, pending, error } = useAsyncAction('Failed to import playlist')
  const importPlaylist = useAction(api.spotify.importSpotifyPlaylist)

  const playlistUrlOrId = playlistUrl.trim()

  const handleImport = () =>
    run(async () => {
      setTrackCount(null)
      const result = await importPlaylist({ playlistUrlOrId })
      setTrackCount(result.trackCount)
      setPlaylistUrl('')
    })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PlusIcon weight="duotone" className="size-5" />
          Import Playlist
        </CardTitle>
        <CardDescription>
          Paste a public Spotify playlist URL or ID to import it. Tracks are
          automatically matched to Apple Music for playback.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void handleImport()
          }}
        >
          <Input
            placeholder="https://open.spotify.com/playlist/... or playlist ID"
            value={playlistUrl}
            onChange={(e) => setPlaylistUrl(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" disabled={pending || !playlistUrlOrId}>
            {pending ? 'Importing...' : 'Import'}
          </Button>
        </form>
        <ErrorText>{error}</ErrorText>
        {trackCount !== null && (
          <p className="text-sm text-primary" role="status">
            Imported {trackCount} tracks! Processing will continue in the
            background.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
