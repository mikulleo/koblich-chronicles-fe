// components/home/closing-sections.tsx
'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Check, X } from 'lucide-react'
import { FaXTwitter } from 'react-icons/fa6'
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { DonationDialog } from '@/components/donations/donation-dialog'
import { membershipBenefits } from '@/components/membership/story'
import { trackNavClick } from '@/lib/analytics'
import { formatDate, formatPrice, membershipApi, type WeeklyNoteSummary } from '@/lib/membership/api'
import { useMembership, useMembershipConfig } from '@/lib/membership/use-membership'
import { cn } from '@/lib/utils'
import { ChapterLabel, Reveal, StoryLink } from './story-kit'

const SECTION = 'px-5 py-24 md:px-[5vw] md:py-36'
const TITLE = 'text-[clamp(2rem,4.6vw,4rem)] font-bold leading-[1.02] tracking-[-0.04em] text-balance'

/* ------------------------------------------------------------------ */
/* Membership                                                           */
/* ------------------------------------------------------------------ */

export function MembershipSection({ number }: { number: string }) {
  const { config } = useMembershipConfig()
  const { membership } = useMembership()
  const [latestNote, setLatestNote] = useState<WeeklyNoteSummary | null>(null)
  const isMember = Boolean(membership?.isMember)

  useEffect(() => {
    let active = true
    membershipApi
      .notes()
      .then((data) => {
        const latest = data.notes.find((note) => note.status === 'published')
        if (active && latest) setLatestNote(latest)
      })
      .catch(() => undefined) // the section works without it
    return () => {
      active = false
    }
  }, [])

  const track = (label: string, href: string) => () => trackNavClick({ label, href, source: 'home_membership_section' })
  const benefits = membershipBenefits(config)

  return (
    <section id="membership" data-chapter="membership" aria-labelledby="home-membership" className={cn(SECTION, 'bg-[var(--st-bg-soft)]')}>
      <Reveal>
        <ChapterLabel number={number}>Membership</ChapterLabel>
        <h2 id="home-membership" className={cn(TITLE, 'mt-5 max-w-5xl')}>
          My weekly view on the markets, and a direct line for your questions
        </h2>
      </Reveal>

      <div className="mt-12 grid gap-4 md:mt-16 md:grid-flow-col md:auto-cols-fr">
        {benefits.map(({ icon: Icon, title, body, fact, href, tentative }, i) => (
          <Reveal key={title} delay={i * 0.09} className="h-full">
            <Link
              href={href}
              onClick={track(title, href)}
              className={cn(
                'group flex h-full flex-col rounded-2xl border border-[var(--st-line)] bg-[var(--st-card)] p-6 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-[var(--st-faint)] hover:shadow-[0_24px_60px_-30px_rgba(8,20,50,0.4)] md:p-8',
                tentative && 'border-dashed bg-transparent',
              )}
            >
              <Icon className="h-6 w-6 text-[var(--st-accent)]" />
              <h3 className="mt-6 text-2xl font-semibold tracking-[-0.02em] md:text-[1.75rem]">{title}</h3>
              <p className="mt-2 text-sm font-semibold text-[var(--st-accent)]">{fact}</p>
              <p className="mt-3 leading-relaxed text-[var(--st-dim)]">{body}</p>
            </Link>
          </Reveal>
        ))}
      </div>

      {latestNote && (
        <Reveal className="mt-4">
          <Link
            href={`/membership/weekly/${latestNote.id}`}
            onClick={track('Latest weekly note', '/membership/weekly')}
            className="group block rounded-2xl border border-[var(--st-line)] bg-[var(--st-card)] p-6 transition-colors hover:border-[var(--st-faint)] md:p-8"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--st-dim)]">
              Latest weekly note · {formatDate(latestNote.publishedAt)}
            </p>
            <p className="mt-2 text-xl font-semibold tracking-[-0.015em] underline-offset-4 group-hover:underline md:text-2xl">
              {latestNote.title}
            </p>
            <p className="mt-1 text-[var(--st-dim)]">{latestNote.teaser}</p>
          </Link>
        </Reveal>
      )}

      <Reveal className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3">
        <StoryLink href="/membership" label="Membership" source="home_membership_section">
          {isMember ? 'Open the members area' : 'See the membership'}
        </StoryLink>
        {!isMember && config && (
          <p className="text-sm text-[var(--st-dim)]">
            {config.founding ? 'Founding members: ' : ''}
            {formatPrice(config.monthlyPrice, config.currency)} per month or {formatPrice(config.yearlyPrice, config.currency)} per
            year{config.founding ? ', kept for as long as you stay' : ''}. Cancel any time.
          </p>
        )}
      </Reveal>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* About me — the text lights up as it is scrolled through              */
/* ------------------------------------------------------------------ */

function LitWord({ children, progress, from, to }: { children: string; progress: MotionValue<number>; from: number; to: number }) {
  const opacity = useTransform(progress, [from, to], [0.16, 1])
  return <motion.span style={{ opacity }}>{children} </motion.span>
}

function LitParagraph({ children, className }: { children: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.86', 'end 0.52'] })
  const words = children.split(' ')
  if (reduce) {
    return (
      <p ref={ref} className={className}>
        {children}
      </p>
    )
  }
  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => (
        <LitWord key={i} progress={scrollYProgress} from={i / words.length} to={Math.min(1, (i + 4) / words.length)}>
          {word}
        </LitWord>
      ))}
    </p>
  )
}

export function AboutSection({ number }: { number: string }) {
  const text = 'text-[clamp(1.05rem,1.35vw,1.3rem)] font-medium leading-[1.6] tracking-[-0.008em]'
  return (
    <section id="about" data-chapter="about" aria-labelledby="home-about" className={SECTION}>
      <ChapterLabel number={number}>
        <span id="home-about" role="heading" aria-level={2}>
          About me
        </span>
      </ChapterLabel>
      <div className="mt-8 max-w-3xl space-y-5 md:mt-10 md:space-y-6">
        <LitParagraph className={text}>
          For those who don&apos;t know me – my name is Leos Mikulka – I&apos;m primarily a Swing trader/shorter-term trader heavily influenced by the CANSLIM methodology and some of the brightest minds revolving around this style. I have learned a lot from the Investors Business Daily, gotten a solid foundation from Mark Minervini and been fine-tuned in my style by Leif Soreide. All of these factors helped me place third in the 2024 United States Investing Championship.
        </LitParagraph>
        <LitParagraph className={text}>
          I&apos;m an Investor&apos;s Business Daily partner (#IBDpartner), sharing my own market analysis and trading insights using MarketSurge charts and data.
        </LitParagraph>
        <LitParagraph className={text}>
          Personally, I&apos;ve always been an avid athlete – currently playing ice-hockey as a goalie and competed as a football player (cornerback) for the national team, having a chance to play across multiple European countries and grabbing some championship rings in the Czech Republic and United Kingdom.
        </LitParagraph>
        <LitParagraph className={text}>
          I&apos;m from the Czech Republic – if anyone wants to visit Prague, feel free to get in touch when you&apos;re coming and let&apos;s have a beer or two together!
        </LitParagraph>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* What this site is — and what it is not                               */
/* ------------------------------------------------------------------ */

function Point({ kind, title, children, delay }: { kind: 'is' | 'not'; title: string; children: ReactNode; delay: number }) {
  const is = kind === 'is'
  return (
    <li className="border-t border-[var(--st-line)]">
      <Reveal delay={delay} className="flex gap-4 py-6">
        <div
          className={cn(
            'mt-1 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[var(--st-bg)]',
            is ? 'bg-[var(--st-up)]' : 'bg-[var(--st-down)]',
          )}
        >
          {is ? <Check className="h-4 w-4" strokeWidth={3} /> : <X className="h-4 w-4" strokeWidth={3} />}
        </div>
        <div>
          <h3 className="text-xl font-semibold tracking-[-0.015em] md:text-2xl">{title}</h3>
          <p className="mt-2 leading-relaxed text-[var(--st-dim)]">{children}</p>
        </div>
      </Reveal>
    </li>
  )
}

export function WhatSection({ membershipVisible }: { membershipVisible: boolean }) {
  return (
    <section id="what" aria-labelledby="home-what" className={cn(SECTION, 'bg-[var(--st-bg-soft)]')}>
      <Reveal>
        <h2 id="home-what" className={cn(TITLE, 'max-w-5xl')}>
          What this site is &mdash; and what it is not
        </h2>
      </Reveal>
      <div className="mt-12 grid gap-x-16 gap-y-10 md:mt-16 lg:grid-cols-2">
        <ul>
          <Point kind="is" delay={0} title="A model book that grows in near real-time.">
            The charts and trades are based primarily on my own trading. Over time I may also include other names &mdash; best
            performers, or any chart I find interesting.
          </Point>
          <Point kind="is" delay={0.06} title="Trades first.">
            The trade log is what most of you come here for, so that is where I keep adding.
          </Point>
          <Point kind="is" delay={0.12} title="Charts for the trades worth studying.">
            A chart in a model book is only worth something if a human eye looked at it and described what it sees &mdash; no AI
            agent can do that for me. So I annotate selected trades on MarketSurge charts.
          </Point>
          <Point kind="is" delay={0.18} title="A place to practise.">
            In the Trading Gym you replay real trades candle by candle, make your own decisions and compare them with what
            actually happened. Its Mental Edge tools help you track your trading psychology and build discipline.
          </Point>
        </ul>
        <ul>
          <Point kind="not" delay={0.06} title="A model portfolio or investment advice.">
            I do not provide watchlists or tell anyone what to buy or sell. The site is purely for educational purposes.
          </Point>
          <Point kind="not" delay={0.12} title="100% of my trades.">
            Very short-term trading around a position, day trading and the like are left out &mdash; the goal is a model book,
            not a website filled with the noise of an overly extensive trade log.
          </Point>
          {membershipVisible ? (
            <Point kind="not" delay={0.18} title="A course or a signal service.">
              I do not run courses and I do not send trade alerts. The{' '}
              <Link href="/membership" className="underline underline-offset-2">
                membership
              </Link>{' '}
              is a weekly note with my view on the markets and a written Q&amp;A &mdash; general and educational, never
              &ldquo;buy this, sell that&rdquo;. I am still a proud member of ChampionTeamTrading.com &mdash; if anyone is
              looking to join a trading community/education platform, we will be more than happy to see you there!
            </Point>
          ) : (
            <Point kind="not" delay={0.18} title="A trading platform or educational service.">
              I am not providing any services, courses or FAQs, and there are no features for building your own model book or
              entering your own trades. I am still a proud member of ChampionTeamTrading.com &mdash; if anyone is looking to
              join a trading community/education platform, we will be more than happy to see you there!
            </Point>
          )}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Connect & Support                                                    */
/* ------------------------------------------------------------------ */

export function SupportSection({ number }: { number: string }) {
  return (
    <section id="connect-support" data-chapter="connect-support" aria-labelledby="connect-support-title" className={SECTION}>
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1.1fr_1fr]">
        <Reveal>
          <ChapterLabel number={number}>Connect &amp; Support</ChapterLabel>
          <h2 id="connect-support-title" className={cn(TITLE, 'mt-5')}>
            If I can contribute to improving your trading by even 0.1%, I&apos;m more than happy — it makes it all worthwhile!
          </h2>
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <p className="font-medium">Follow me on:</p>
            <Link
              href="https://x.com/mikulkal"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center font-medium text-[var(--st-accent)] underline-offset-4 hover:underline"
            >
              <FaXTwitter className="mr-1 h-4 w-4" />
              <span>@mikulkal</span>
            </Link>
            <small className="text-[var(--st-dim)]">
              <em>(or reach out in case of any bug reports, complaints, wishes, or praise)</em>
            </small>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <p className="leading-relaxed text-[var(--st-dim)]">
            Maintaining Koblich Chronicles requires significant time (and as we all know - time = money), plus small hosting
            and infrastructure costs. The model book, the trade logs, the statistics and the Trading Gym are free to use
            &mdash; if you&apos;re finding value here, a donation the size of a coffee keeps the servers running and new charts
            coming.
          </p>

          {/* Main donation dialog */}
          <div className="mt-6 flex flex-wrap gap-3">
            <DonationDialog placement="home_support_section" />
          </div>

          {/* Fallback donation options */}
          <div className="mt-6 rounded-2xl border border-[var(--st-line)] bg-[var(--st-bg-soft)] p-5">
            <p className="mb-3 text-sm">
              <strong>In case the donation via &quot;Donate&quot; button is not working, you can donate via PayPal directly:</strong>
            </p>
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Button asChild variant="outline" size="sm">
                <Link
                  href="https://www.paypal.com/donate/?hosted_button_id=HD7Z22B88AYNL"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2"
                >
                  PayPal Direct Link
                </Link>
              </Button>
              <div className="flex items-center gap-2">
                <span className="text-sm text-[var(--st-dim)]">or scan:</span>
                <Image src="/QR_code.png" alt="PayPal Donation QR Code" width={60} height={60} className="rounded border" />
              </div>
            </div>
          </div>

          <p className="mt-6 text-sm text-[var(--st-dim)]">
            Looking for the old <em>Stock Charts 2025</em> PDF? It has been archived &mdash;{' '}
            <Link href="https://x.com/mikulkal" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              drop me a message on X
            </Link>{' '}
            and I&apos;m sure we can work out a deal.
          </p>
        </Reveal>
      </div>

      {/* Disclaimer */}
      <p className="mt-20 max-w-5xl border-t border-[var(--st-line)] pt-8 text-xs leading-relaxed text-[var(--st-dim)] md:mt-28">
        <strong>Disclaimer.</strong> I am not responsible for any financial losses or outcomes resulting from the use of
        information provided on this site. By using this site, you agree to assume full responsibility for your investment
        decisions and acknowledge that you bear sole liability for any resulting financial outcomes. You, as the user, agree to
        hold me harmless from any claims, damages, or losses arising from your use of the information provided on this site.
        This disclaimer applies to all content, regardless of format or medium. Past performance is not indicative of future
        results. Markets change constantly, and all investors must exercise their own judgment when making investment
        decisions.
      </p>
    </section>
  )
}
