import { PencilSimpleIcon, XIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { PlayerToken } from '@/components/player-token'
import { MAX_NAME_LENGTH } from '../../../shared/game-rules'
import type { PlayerData } from './types'

interface LobbyPlayerProps {
  player: PlayerData
  /** Leave out if the user cannot change this name */
  onRename?: (name: string) => void
  onRemove?: () => void
}

export function LobbyPlayer({ player, onRename, onRemove }: LobbyPlayerProps) {
  const { displayName, seatIndex } = player

  return (
    <li className="flex animate-pop-in items-center gap-3 rounded-2xl bg-card p-2 pr-3 text-card-foreground">
      <PlayerToken name={displayName} seatIndex={seatIndex} />
      {onRename ? (
        <NameInput key={displayName} name={displayName} onRename={onRename} />
      ) : (
        <span className="min-w-0 flex-1 truncate px-2 font-display text-xl">
          {displayName}
        </span>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${displayName}`}
          className="flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-destructive"
        >
          <XIcon weight="bold" className="size-5" />
        </button>
      )}
    </li>
  )
}

interface NameInputProps {
  name: string
  onRename: (name: string) => void
}

function NameInput({ name, onRename }: NameInputProps) {
  const [draft, setDraft] = useState(name)

  const handleBlur = () => {
    const newName = draft.trim()
    if (newName && newName !== name) onRename(newName)
    else setDraft(name)
  }

  return (
    <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2 py-1 hover:bg-muted has-focus:bg-muted has-focus:ring-3 has-focus:ring-primary">
      <input
        aria-label={`Name of ${name}`}
        value={draft}
        maxLength={MAX_NAME_LENGTH}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={handleBlur}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        className="w-full min-w-0 bg-transparent font-display text-xl outline-none"
      />
      <PencilSimpleIcon
        weight="bold"
        className="size-5 shrink-0 text-muted-foreground"
      />
    </label>
  )
}
