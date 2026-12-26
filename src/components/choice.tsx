import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

interface ChoiceProps {
  /** Choices with the same group name exclude each other */
  group: string
  checked: boolean
  onSelect: () => void
  className?: string
  children: ReactNode
}

/** A large radio button that can contain anything. */
export function Choice({
  group,
  checked,
  onSelect,
  className,
  children,
}: ChoiceProps) {
  return (
    <label
      className={cn(
        'relative cursor-pointer rounded-3xl bg-background-deep p-4 transition-colors hover:bg-background-edge has-checked:bg-primary has-checked:text-ink has-focus-visible:ring-4 has-focus-visible:ring-foreground/70',
        className,
      )}
    >
      <input
        type="radio"
        name={group}
        checked={checked}
        onChange={onSelect}
        className="sr-only"
      />
      {children}
    </label>
  )
}
