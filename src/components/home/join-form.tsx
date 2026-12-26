import { useNavigate } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { JOIN_CODE_LENGTH } from '../../../shared/game-rules'

export function JoinForm() {
  const navigate = useNavigate()

  return (
    <form
      className="flex gap-3"
      action={async (formData) => {
        const joinCode = String(formData.get('code')).toUpperCase()
        await navigate({ to: '/play/$joinCode', params: { joinCode } })
      }}
    >
      <Input
        name="code"
        aria-label="Game code"
        placeholder="Game code"
        autoComplete="off"
        autoCapitalize="characters"
        required
        pattern={`[A-Za-z0-9]{${JOIN_CODE_LENGTH}}`}
        title={`A game code has ${JOIN_CODE_LENGTH} letters or numbers`}
        maxLength={JOIN_CODE_LENGTH}
        className="h-16 text-center font-display text-2xl font-normal uppercase placeholder:normal-case"
      />
      <Button type="submit" variant="secondary" size="lg" className="px-6">
        Join
      </Button>
    </form>
  )
}
