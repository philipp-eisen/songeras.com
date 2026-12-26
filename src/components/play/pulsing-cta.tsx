import { motion } from 'motion/react'
import type { ReactNode } from 'react'

/** Pulses its child to show the next step. */
export function PulsingCta({ children }: { children: ReactNode }) {
  return (
    <motion.div
      animate={{ scale: [1, 1.05, 1] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
    >
      {children}
    </motion.div>
  )
}
