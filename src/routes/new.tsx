import { DeviceMobileIcon, DevicesIcon, PlusIcon } from '@phosphor-icons/react'
import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useState } from 'react'
import { Choice } from '@/components/choice'
import { ErrorText } from '@/components/error-text'
import { MusicChoice } from '@/components/music/music-choice'
import { Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import { useAsyncAction } from '@/hooks/use-async-action'
import { useCurrentUser } from '@/hooks/use-current-user'
import { listMyPlaylistsQuery } from '@/lib/convex-queries'
import { getSavedName } from '@/lib/player-name'
import { ensureSignedIn } from '@/lib/sign-in'
import { api } from '../../convex/_generated/api'
import { STARTER_PACKS } from '../../shared/starter-packs'
import type { ReactNode } from 'react'
import type { StarterPackId } from '../../shared/starter-packs'
import type { Id } from '../../convex/_generated/dataModel'

export const Route = createFileRoute('/new')({
  validateSearch: (search): { playlist?: string } =>
    typeof search.playlist === 'string' ? { playlist: search.playlist } : {},
  loader: async ({ context }) => {
    if (context.isAuthenticated) {
      await context.queryClient.ensureQueryData(listMyPlaylistsQuery())
    }
  },
  component: NewGamePage,
})

type Music = { starterPackId: StarterPackId } | { playlistId: Id<'playlists'> }

const PACK_COLORS: Record<StarterPackId, string> = {
  party: 'var(--era-70)',
  oldies: 'var(--era-60)',
  retro: 'var(--era-80)',
  modern: 'var(--era-90)',
}

const MODES = [
  {
    value: 'hostOnly',
    icon: DeviceMobileIcon,
    title: 'One screen',
    description: 'Sit together and pass it around, or play solo.',
  },
  {
    value: 'sidecars',
    icon: DevicesIcon,
    title: 'Every phone',
    description: 'Friends join with a code. You can all bet.',
  },
] as const

const LENGTHS = [
  { cards: 5, label: 'Quick' },
  { cards: 7, label: 'Normal' },
  { cards: 10, label: 'Long' },
]

function NewGamePage() {
  const navigate = useNavigate()
  const { playlist: initialPlaylist } = Route.useSearch()
  const { isAuthenticated } = Route.useRouteContext()
  const { user, isGuest } = useCurrentUser()
  const { data: playlists = [] } = useQuery({
    ...listMyPlaylistsQuery(),
    enabled: isAuthenticated,
  })
  const createGame = useMutation(api.games.create)
  const { run, pending, error } = useAsyncAction('We could not start the game')

  const [music, setMusic] = useState<Music>(
    initialPlaylist
      ? { playlistId: initialPlaylist as Id<'playlists'> }
      : { starterPackId: 'party' },
  )
  const [mode, setMode] = useState<'hostOnly' | 'sidecars'>('hostOnly')
  const [winCondition, setWinCondition] = useState(7)

  const handleCreate = () =>
    run(async () => {
      await ensureSignedIn()
      const accountName = user && !isGuest ? user.name.split(' ')[0] : ''
      const { joinCode } = await createGame({
        ...music,
        mode,
        winCondition,
        playerNames: [getSavedName() || accountName || 'Player 1'],
      })
      await navigate({ to: '/play/$joinCode', params: { joinCode } })
    })

  return (
    <Page className="gap-8 pb-0">
      <Section title="Pick your music">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STARTER_PACKS.map(({ id, name, description }) => (
            <MusicChoice
              key={id}
              name={name}
              description={description}
              color={PACK_COLORS[id]}
              checked={'starterPackId' in music && music.starterPackId === id}
              onSelect={() => setMusic({ starterPackId: id })}
            />
          ))}
          {playlists
            .filter(({ status }) => status === 'ready')
            .map((playlist) => (
              <MusicChoice
                key={playlist._id}
                name={playlist.name}
                description={`${playlist.readyTracks} songs`}
                color="var(--spotify)"
                imageUrl={playlist.imageUrl}
                checked={
                  'playlistId' in music && music.playlistId === playlist._id
                }
                onSelect={() => setMusic({ playlistId: playlist._id })}
              />
            ))}
          <Link
            to="/playlists"
            className="col-span-full flex items-center justify-center gap-3 rounded-3xl border-3 border-dashed border-foreground/50 p-3 font-bold hover:border-foreground hover:bg-background-deep"
          >
            <PlusIcon weight="bold" className="size-5" />
            Use a Spotify playlist
          </Link>
        </div>
      </Section>

      <Section title="Where do you play?">
        <div className="grid gap-3 sm:grid-cols-2">
          {MODES.map(({ value, icon: ModeIcon, title, description }) => (
            <Choice
              key={value}
              group="mode"
              checked={mode === value}
              onSelect={() => setMode(value)}
              className="flex items-center gap-4"
            >
              <ModeIcon weight="fill" className="size-12 shrink-0" />
              <span>
                <span className="block font-display text-2xl leading-tight">
                  {title}
                </span>
                <span className="font-bold">{description}</span>
              </span>
            </Choice>
          ))}
        </div>
      </Section>

      <Section title="How many cards to win?">
        <div className="grid max-w-sm grid-cols-3 gap-3">
          {LENGTHS.map(({ cards, label }) => (
            <Choice
              key={cards}
              group="length"
              checked={winCondition === cards}
              onSelect={() => setWinCondition(cards)}
              className="py-3 text-center"
            >
              <span className="block font-display text-3xl leading-none">
                {cards}
              </span>
              <span className="text-sm font-bold">{label}</span>
            </Choice>
          ))}
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 mt-auto space-y-3 bg-linear-to-t from-background from-75% to-transparent px-4 pb-4 pt-8">
        <ErrorText>{error}</ErrorText>
        <Button
          size="lg"
          className="w-full"
          onClick={handleCreate}
          disabled={pending}
        >
          {pending ? 'One moment...' : 'Next: players'}
        </Button>
      </div>
    </Page>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-3xl">{title}</h2>
      {children}
    </section>
  )
}
