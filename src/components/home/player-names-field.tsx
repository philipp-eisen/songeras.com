import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface PlayerNamesFieldProps {
  names: Array<string>
  onChange: (names: Array<string>) => void
}

export function PlayerNamesField({ names, onChange }: PlayerNamesFieldProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Players</legend>
      <ul className="space-y-2">
        {names.map((name, index) => (
          <li key={index} className="flex gap-2">
            <Input
              value={name}
              onChange={(e) => onChange(names.with(index, e.target.value))}
              placeholder={`Player ${index + 1}`}
            />
            {names.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange(names.toSpliced(index, 1))}
                aria-label={`Remove player ${index + 1}`}
              >
                ×
              </Button>
            )}
          </li>
        ))}
      </ul>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onChange([...names, `Player ${names.length + 1}`])}
      >
        + Add Player
      </Button>
    </fieldset>
  )
}
