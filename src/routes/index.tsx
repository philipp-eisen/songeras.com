import { Link, createFileRoute } from '@tanstack/react-router'
import { JoinForm } from '@/components/home/join-form'
import { OpenGames } from '@/components/home/open-games'
import { HowToPlaySteps } from '@/components/how-to-play'
import { Page } from '@/components/page'
import { buttonVariants } from '@/components/ui/button'
import { Vinyl } from '@/components/vinyl'
import { Wordmark } from '@/components/wordmark'
import { useCurrentUser } from '@/hooks/use-current-user'

export const Route = createFileRoute('/')({ component: HomePage })

function HomePage() {
  const { user } = useCurrentUser()

  return (
    <Page hideLogo className="relative items-center gap-10">
      <div
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-[48dvh] -z-10 w-[max(110vw,60rem)] -translate-x-1/2"
      >
        <Vinyl isSpinning />
      </div>

      <div className="text-center">
        <h1>
          <Wordmark className="text-[clamp(3.75rem,15vw,9rem)]" />
        </h1>
        <p className="mt-3 text-xl font-bold sm:text-2xl">
          Hear a song. Guess when it came out. Beat your friends.
        </p>
      </div>

      <div className="flex w-full max-w-sm flex-col gap-5">
        <Link to="/new" className={buttonVariants({ size: 'lg' })}>
          Start a game
        </Link>
        <JoinForm />
        {user && <OpenGames />}
      </div>

      <div className="mt-auto w-full">
        <HowToPlaySteps />
      </div>
    </Page>
  )
}
