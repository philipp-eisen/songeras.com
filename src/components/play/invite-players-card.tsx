import { CheckIcon, CopyIcon, LinkIcon, UsersIcon } from '@phosphor-icons/react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const COPIED_FEEDBACK_MS = 2000

const subscribeToNothing = () => () => {}

export function InvitePlayersCard({ joinCode }: { joinCode: string }) {
  const [copied, setCopied] = useState(false)
  // The server does not know the origin, so it renders the path only.
  const origin = useSyncExternalStore(
    subscribeToNothing,
    () => window.location.origin,
    () => '',
  )
  const gameUrl = `${origin}/play/${joinCode}`

  useEffect(() => {
    if (!copied) return
    const timeout = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS)
    return () => clearTimeout(timeout)
  }, [copied])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(gameUrl)
      setCopied(true)
      toast.success('Link copied to clipboard')
    } catch {
      toast.error('Failed to copy link')
    }
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <UsersIcon weight="duotone" className="size-5 text-primary" />
          <CardTitle className="text-lg">Invite Players</CardTitle>
        </div>
        <CardDescription>
          Share this link with friends to invite them to the game
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="text-center">
          <p className="text-xs text-muted-foreground">Join Code</p>
          <p className="font-mono text-2xl font-bold tracking-wider">
            {joinCode}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border bg-background p-2">
          <LinkIcon
            weight="duotone"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <div className="flex-1 truncate font-mono text-sm">{gameUrl}</div>
          <Button
            onClick={handleCopy}
            size="sm"
            variant="ghost"
            className="shrink-0"
            aria-label="Copy link"
          >
            {copied ? (
              <CheckIcon weight="duotone" className="size-4" />
            ) : (
              <CopyIcon weight="duotone" className="size-4" />
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
