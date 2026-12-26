import { motion } from 'motion/react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { TimelineDirectionLabel } from './timeline-direction-label'
import { TimelineRail } from './timeline-rail'
import type { ComponentProps, ReactNode } from 'react'

interface TimelineBoardProps extends Pick<
  ComponentProps<typeof motion.div>,
  'initial' | 'animate' | 'className'
> {
  cardStack: ReactNode
  children: ReactNode
}

/** The card stack above a row of timeline cards. Only the row is animated. */
export function TimelineBoard({
  cardStack,
  children,
  className,
  ...animation
}: TimelineBoardProps) {
  return (
    <Card className="overflow-visible border-2 border-primary">
      <CardContent className="overflow-visible py-3">
        <div className="mb-8 flex justify-center">{cardStack}</div>
        <div className="overflow-hidden md:overflow-x-auto">
          <motion.div
            className={cn(
              'relative',
              // Mobile: vertical layout, cards centered
              'flex flex-col items-center gap-3 py-2',
              // Desktop: horizontal layout with bottom padding for year labels
              'md:flex-row md:items-start md:justify-center md:gap-2 md:min-w-full md:w-max md:pb-16 md:pt-4 md:px-2',
              className,
            )}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            {...animation}
          >
            <TimelineRail />
            <TimelineDirectionLabel direction="earlier" />
            {children}
            <TimelineDirectionLabel direction="later" />
          </motion.div>
        </div>
      </CardContent>
    </Card>
  )
}
