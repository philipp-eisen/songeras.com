import { useAction } from 'convex/react'
import { useState } from 'react'
import { ErrorText } from '@/components/error-text'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAsyncAction } from '@/hooks/use-async-action'
import { api } from '../../../convex/_generated/api'

export function ImportForm() {
  const [link, setLink] = useState('')
  const importPlaylist = useAction(api.spotify.importSpotifyPlaylist)
  const { run, pending, error } = useAsyncAction('We could not add this')

  return (
    <div className="space-y-3">
      <form
        className="flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault()
          if (!link.trim() || pending) return
          void run(async () => {
            await importPlaylist({ playlistUrlOrId: link.trim() })
            setLink('')
          })
        }}
      >
        <Input
          aria-label="Spotify playlist link"
          placeholder="https://open.spotify.com/playlist/..."
          value={link}
          onChange={(event) => setLink(event.target.value)}
        />
        <Button type="submit" disabled={pending || !link.trim()}>
          {pending ? 'Adding...' : 'Add playlist'}
        </Button>
      </form>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
