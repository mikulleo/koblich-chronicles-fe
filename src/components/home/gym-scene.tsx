// components/home/gym-scene.tsx
'use client'

import { useRef } from 'react'
import Image from 'next/image'
import { motion, useReducedMotion, useTransform } from 'framer-motion'
import { ChapterLabel, Stage, StoryLink, useDerived, useStageProgress } from './story-kit'

/** One of the two glass doors of the Gym (the same look as the doors on /gym) */
function Door({ side }: { side: 'left' | 'right' }) {
  const left = side === 'left'
  return (
    <>
      <div className="absolute inset-0 bg-[#0a0a14]/75 backdrop-blur-[3px]" />
      <div className="absolute inset-4 flex flex-col items-center justify-between rounded-sm border border-white/[0.07] py-12 sm:inset-8">
        <div className="h-[28%] w-[65%] rounded-sm border border-white/[0.1] bg-white/[0.03]" />
        <div className="h-[28%] w-[65%] rounded-sm border border-white/[0.06] bg-white/[0.02]" />
      </div>
      <div className={`gym-door-handle absolute top-1/2 h-36 w-[14px] -translate-y-1/2 rounded-sm ${left ? 'right-4 sm:right-8' : 'left-4 sm:left-8'}`} />
      <div
        className={`absolute bottom-0 top-0 w-[3px] bg-gradient-to-b from-purple-400/10 via-purple-400/30 to-purple-400/10 ${left ? 'right-0' : 'left-0'}`}
      />
    </>
  )
}

/** The Trading Gym: the doors swing open as the page scrolls */
export function GymScene({ number }: { number: string }) {
  const stageRef = useRef<HTMLElement>(null)
  const progress = useStageProgress(stageRef)
  const reduce = useReducedMotion()

  const OPEN_FROM = 0.16
  const OPEN_TO = 0.62
  const leftDoor = useTransform(progress, [OPEN_FROM, OPEN_TO], [0, -104])
  const rightDoor = useTransform(progress, [OPEN_FROM, OPEN_TO], [0, 104])
  // Reduced motion: the doors slide apart instead of swinging
  const leftSlide = useTransform(progress, [OPEN_FROM, OPEN_TO], ['0%', '-100%'])
  const rightSlide = useTransform(progress, [OPEN_FROM, OPEN_TO], ['0%', '100%'])
  const signOpacity = useTransform(progress, [OPEN_FROM - 0.06, OPEN_FROM + 0.08], [1, 0])
  const signY = useTransform(progress, [OPEN_FROM - 0.06, OPEN_FROM + 0.08], [0, -24])
  const roomScale = useTransform(progress, [OPEN_FROM, 1], reduce ? [1, 1] : [1.18, 1])
  const insideOpacity = useTransform(progress, [OPEN_FROM + 0.14, OPEN_TO], [0, 1])
  const insideScale = useTransform(progress, [OPEN_FROM + 0.14, OPEN_TO + 0.1], reduce ? [1, 1] : [0.88, 1])
  const open = useDerived(progress, (v) => v >= OPEN_FROM + 0.3)

  return (
    <Stage ref={stageRef} id="gym" screens={2.8} label="Trading Gym" className="story-night bg-[#07070f]">
      {/* The room */}
      <motion.div className="absolute inset-0" style={{ scale: roomScale }}>
        <Image src="/gym/gym-dark5.jpg" alt="" fill sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/55" />
        <div className="absolute left-[10%] top-[20%] h-[500px] w-[500px] rounded-full bg-purple-500/[0.1] blur-[120px]" />
        <div className="absolute bottom-[15%] right-[10%] h-[400px] w-[400px] rounded-full bg-emerald-500/[0.07] blur-[100px]" />
      </motion.div>

      {/* Inside */}
      <motion.div
        className={`absolute inset-0 flex flex-col items-center justify-center px-6 text-center ${open ? '' : 'pointer-events-none'}`}
        style={{ opacity: insideOpacity, scale: insideScale }}
        inert={!open}
      >
        <h2 className="gym-neon-text text-[clamp(3.4rem,13vw,10.5rem)] font-black leading-[0.86] tracking-tighter">
          TRADING
          <br />
          GYM
        </h2>
        <p className="mt-7 max-w-xl text-base leading-relaxed text-[var(--st-dim)] md:text-xl">
          Replay real trades candle by candle, make your own decisions and compare them with what actually happened.
        </p>
        <StoryLink href="/gym" label="Trading Gym" source="home_story_gym" className="mt-8">
          Enter the gym
        </StoryLink>
      </motion.div>

      {/* The doors */}
      <div className="pointer-events-none absolute inset-0 flex [perspective:1300px]">
        <motion.div className="relative h-full w-1/2 origin-left" style={reduce ? { x: leftSlide } : { rotateY: leftDoor }}>
          <Door side="left" />
        </motion.div>
        <motion.div className="relative h-full w-1/2 origin-right" style={reduce ? { x: rightSlide } : { rotateY: rightDoor }}>
          <Door side="right" />
        </motion.div>
      </div>

      {/* On the doors */}
      <motion.div
        className="pointer-events-none absolute inset-x-0 top-[22%] flex flex-col items-center px-6 text-center"
        style={{ opacity: signOpacity, y: signY }}
      >
        <ChapterLabel number={number}>Trading Gym</ChapterLabel>
        <p className="mt-5 text-[clamp(2.8rem,8vw,7rem)] font-bold leading-[0.95] tracking-[-0.045em]">Your turn.</p>
      </motion.div>
    </Stage>
  )
}
