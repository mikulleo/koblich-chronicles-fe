// components/home/home-story.tsx
'use client'

import { useEffect, useMemo, useState } from 'react'
import { useMembershipVisible } from '@/lib/membership/use-membership'
import { cn } from '@/lib/utils'
import { ChartsScene } from './charts-scene'
import { AboutSection, MembershipSection, SupportSection, WhatSection } from './closing-sections'
import { GymScene } from './gym-scene'
import { NumbersScene } from './numbers-scene'
import { TradeScene } from './trade-scene'
import { useStoryData } from './use-story-data'

interface Chapter {
  id: string
  label: string
}

/** The thin index on the left edge: where you are in the story, and a way to jump */
function ChapterRail({ chapters, watch }: { chapters: Chapter[]; watch: unknown }) {
  const [active, setActive] = useState<string | undefined>(chapters[0]?.id)
  const ids = chapters.map((chapter) => chapter.id).join(',')

  useEffect(() => {
    // The chapter crossing the middle of the screen is the one being read
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive((entry.target as HTMLElement).dataset.chapter)
        })
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    ids.split(',').forEach((id) => {
      const element = document.querySelector(`[data-chapter="${id}"]`)
      if (element) observer.observe(element)
    })
    return () => observer.disconnect()
  }, [ids, watch])

  return (
    <nav
      aria-label="Chapters"
      className="group/rail fixed left-0 top-1/2 z-30 hidden -translate-y-1/2 flex-col py-4 pl-3 pr-6 text-white mix-blend-difference lg:flex"
    >
      {chapters.map((chapter, i) => {
        const on = chapter.id === active
        return (
          <a
            key={chapter.id}
            href={`#${chapter.id}`}
            aria-current={on ? 'true' : undefined}
            className="flex h-6 items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em]"
          >
            <span className={cn('h-px bg-current transition-all duration-300', on ? 'w-7 opacity-100' : 'w-3.5 opacity-45')} />
            <span
              className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100"
            >
              <span className="tabular-nums">{String(i + 1).padStart(2, '0')}</span> {chapter.label}
            </span>
          </a>
        )
      })}
    </nav>
  )
}

/**
 * The home page: a story told by scrolling. One real trade is replayed from entry to
 * exit, its annotated charts are shown, every trade of the model book is laid out —
 * and then the doors of the Trading Gym open.
 */
export function HomeStory() {
  // The membership (and every mention of it) stays hidden until it is switched on in the admin
  const { visible: membershipVisible } = useMembershipVisible()
  const story = useStoryData()

  const chapters = useMemo<Chapter[]>(
    () => [
      { id: 'trade', label: 'One trade' },
      { id: 'charts', label: 'What I see' },
      { id: 'numbers', label: 'The numbers' },
      { id: 'gym', label: 'Trading Gym' },
      ...(membershipVisible ? [{ id: 'membership', label: 'Membership' }] : []),
      { id: 'about', label: 'About me' },
      { id: 'connect-support', label: 'Connect & Support' },
    ],
    [membershipVisible],
  )
  const number = (id: string) => String(chapters.findIndex((chapter) => chapter.id === id) + 1).padStart(2, '0')

  return (
    <div className="home-story">
      <ChapterRail chapters={chapters} watch={story.loading} />
      <TradeScene trade={story.trade} loading={story.loading} membershipVisible={membershipVisible} />
      <ChartsScene number={number('charts')} trade={story.trade} wall={story.wall} total={story.chartsTotal} loading={story.loading} />
      <NumbersScene number={number('numbers')} stats={story.stats} loading={story.loading} />
      <GymScene number={number('gym')} />
      {membershipVisible && <MembershipSection number={number('membership')} />}
      <AboutSection number={number('about')} />
      <WhatSection membershipVisible={membershipVisible} />
      <SupportSection number={number('connect-support')} />
    </div>
  )
}
