import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import type { VariantProps } from 'class-variance-authority'

/** Chunky toy buttons. They sit on an edge, and a press pushes them down. */
const PRESSABLE =
  'shadow-[0_5px_0_var(--edge)] hover:brightness-105 active:translate-y-[5px] active:shadow-none'

const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-display outline-none transition-[translate,box-shadow,filter,background-color] duration-75 focus-visible:ring-4 focus-visible:ring-foreground/70 disabled:pointer-events-none disabled:bg-foreground/20 disabled:text-foreground/60 disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: `bg-primary text-primary-foreground [--edge:var(--primary-edge)] ${PRESSABLE}`,
        secondary: `bg-secondary text-secondary-foreground [--edge:var(--secondary-edge)] ${PRESSABLE}`,
        destructive: `bg-destructive text-white [--edge:var(--destructive-edge)] ${PRESSABLE}`,
        /** On the table */
        ghost: 'bg-background-deep text-foreground hover:bg-background-edge',
        /** On a white panel */
        soft: 'bg-muted text-ink hover:bg-secondary-edge/60 focus-visible:ring-ink/40',
      },
      size: {
        sm: 'h-10 rounded-xl px-4 text-base',
        default: 'h-12 rounded-2xl px-5 text-lg',
        lg: 'h-16 rounded-2xl px-8 text-2xl',
        icon: 'size-11 rounded-xl',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
