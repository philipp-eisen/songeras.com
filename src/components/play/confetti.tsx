import { motion } from 'motion/react'
import { useState } from 'react'

const COLORS = [
  'var(--era-60)',
  'var(--era-70)',
  'var(--era-80)',
  'var(--era-90)',
  'var(--era-00)',
  'var(--era-20)',
]

const createPieces = (count: number, spread: number) =>
  Array.from({ length: count }, (_, id) => {
    const angle = (id / count) * Math.PI * 2 + Math.random() * 0.4
    const distance = spread * (0.5 + Math.random() * 0.5)
    return {
      id,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance - spread * 0.3,
      size: 7 + Math.random() * 7,
      color: COLORS[id % COLORS.length],
      rotate: Math.random() * 720 - 360,
    }
  })

interface ConfettiProps {
  delay?: number
  count?: number
  /** The distance that the pieces fly, in pixels */
  spread?: number
}

/** Pieces that fly out once from the center of the parent. */
export function Confetti({
  delay = 0,
  count = 24,
  spread = 150,
}: ConfettiProps) {
  const [pieces] = useState(() => createPieces(count, spread))

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-1/2 z-20"
    >
      {pieces.map(({ id, x, y, size, color, rotate }) => (
        <motion.div
          key={id}
          className="absolute rounded-[3px]"
          style={{ width: size, height: size * 0.6, backgroundColor: color }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{
            x,
            y: [0, y, y + spread * 0.5],
            scale: [0, 1, 1],
            rotate,
            opacity: [1, 1, 0],
          }}
          transition={{ duration: 1.3, delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  )
}
