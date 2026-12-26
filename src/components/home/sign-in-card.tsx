import { GoogleLogoIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { authClient } from '@/lib/auth-client'

export function SignInCard({ isGuest }: { isGuest: boolean }) {
  return (
    <Card className="border-primary/20 bg-linear-to-br from-primary/5 to-primary/10">
      <CardHeader className="text-center">
        <CardTitle className="text-xl">
          {isGuest ? 'Upgrade to Create Games' : 'Want to host your own game?'}
        </CardTitle>
        <CardDescription className="text-base">
          Sign in with Google to create games for your friends
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-3">
        <Button
          onClick={() => authClient.signIn.social({ provider: 'google' })}
          className="w-full max-w-xs"
          size="lg"
        >
          <GoogleLogoIcon weight="duotone" className="mr-2 h-5 w-5" />
          Sign in with Google
        </Button>
        {!isGuest && (
          <p className="text-center text-xs text-muted-foreground">
            Or{' '}
            <button
              type="button"
              onClick={() => authClient.signIn.anonymous()}
              className="underline hover:text-foreground"
            >
              continue as guest
            </button>{' '}
            to join games only
          </p>
        )}
      </CardContent>
    </Card>
  )
}
