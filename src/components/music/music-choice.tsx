import { Choice } from '@/components/choice'
import { RecordSleeve } from './record-sleeve'

interface MusicChoiceProps {
  name: string
  description: string
  color: string
  imageUrl?: string
  checked: boolean
  onSelect: () => void
}

export function MusicChoice({
  name,
  description,
  color,
  imageUrl,
  checked,
  onSelect,
}: MusicChoiceProps) {
  return (
    <Choice
      group="music"
      checked={checked}
      onSelect={onSelect}
      className="group overflow-hidden"
    >
      <RecordSleeve color={color} imageUrl={imageUrl} />
      <span className="mt-3 block truncate font-display text-xl leading-tight">
        {name}
      </span>
      <span className="block truncate text-sm font-bold">{description}</span>
    </Choice>
  )
}
