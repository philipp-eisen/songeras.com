import { motion } from 'motion/react'
import { useState } from 'react'

const PARTICLE_COUNT = 16
const COLORS = [
  'var(--success)',
  'hsl(142 76% 60%)',
  'hsl(45 93% 58%)',
  'hsl(48 96% 53%)',
]

const createParticles = () =>
  Array.from({ length: PARTICLE_COUNT }, (_, id) => ({
    id,
    angle: (id / PARTICLE_COUNT) * 360 + Math.random() * 20 - 10,
    distance: 50 + Math.random() * 40,
    size: 4 + Math.random() * 4,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    delay: Math.random() * 0.15,
    rotation: Math.random() * 360,
  }))

/** Particles that fly out once and fade away. */
export function ConfettiBurst({ delay }: { delay: number }) {
  const [particles] = useState(createParticles)

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-visible">
      {particles.map((particle) => {
        const radians = (particle.angle * Math.PI) / 180
        return (
          <motion.div
            key={particle.id}
            className="absolute left-1/2 top-1/2 rounded-sm"
            style={{
              width: particle.size,
              height: particle.size,
              backgroundColor: particle.color,
              marginLeft: -particle.size / 2,
              marginTop: -particle.size / 2,
            }}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
            animate={{
              x: Math.cos(radians) * particle.distance,
              y: Math.sin(radians) * particle.distance - 30,
              scale: [0, 1.5, 1],
              opacity: [1, 1, 0],
              rotate: particle.rotation,
            }}
            transition={{
              duration: 0.7,
              delay: delay + particle.delay,
              ease: 'easeOut',
            }}
          />
        )
      })}
    </div>
  )
}
