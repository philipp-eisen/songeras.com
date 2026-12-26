import { Input as InputPrimitive } from '@base-ui/react/input'
import { cn } from '@/lib/utils'
import type { ComponentProps } from 'react'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <InputPrimitive
      data-slot="input"
      className={cn(
        'h-12 w-full min-w-0 rounded-2xl bg-white px-4 text-lg font-bold text-ink outline-none placeholder:font-semibold placeholder:text-muted-foreground/70 focus-visible:ring-4 focus-visible:ring-primary disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
