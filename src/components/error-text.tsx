import { cn } from '@/lib/utils'

interface ErrorTextProps {
  children: string | null
  className?: string
}

export function ErrorText({ children, className }: ErrorTextProps) {
  if (!children) return null
  return (
    <p
      role="alert"
      className={cn(
        'rounded-xl bg-white px-4 py-2 text-center font-bold text-destructive',
        className,
      )}
    >
      {children}
    </p>
  )
}
