import { CalendarClock, ClipboardList, Handshake, MessagesSquare, type LucideIcon } from 'lucide-react'

import { answerTimeLabel, sessionPriceLabel, type MembershipConfig } from '@/lib/membership/api'

/**
 * The wording of the membership. Written in Leoš's voice and kept in one place so
 * it is easy to find and edit.
 */

export interface MembershipBenefit {
  icon: LucideIcon
  title: string
  body: string
  /** The one concrete thing to know: when, or how much */
  fact: string
  href: string
  cta: string
  /** Not something members get (yet) — shown apart from the real benefits */
  tentative?: boolean
}

/** What goes with 1-on-1 depends on Membership Settings: a survey first, an offer later. */
function oneOnOneCard(config: MembershipConfig | null): MembershipBenefit[] {
  if (!config || config.oneOnOne.mode === 'off') return []
  if (config.oneOnOne.mode === 'survey') {
    return [
      {
        icon: ClipboardList,
        title: '1-on-1?',
        body: 'I do not offer 1-on-1 sessions yet. Tell me whether you would use one and what it would be worth to you.',
        fact: 'Two quick questions',
        href: '/membership/one-on-one',
        cta: 'Answer the survey',
        tentative: true,
      },
    ]
  }
  return [
    {
      icon: Handshake,
      title: '1-on-1',
      body: 'Tell me what you want to work on. If I can make the time, I approve the request — you pay only then.',
      fact: sessionPriceLabel(config),
      href: '/membership/one-on-one',
      cta: 'Request a session',
    },
  ]
}

const sentence = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

/** The parts of the membership, with their schedule and price filled in. */
export function membershipBenefits(config: MembershipConfig | null): MembershipBenefit[] {
  return [
    {
      icon: CalendarClock,
      title: 'Weekly note',
      body: 'My view on the markets: where we are, what I see, which groups stand out. Never ticker-specific.',
      fact: 'Every week',
      href: '/membership/weekly',
      cta: 'Read the notes',
    },
    {
      icon: MessagesSquare,
      title: 'Written Q&A',
      body: 'Ask me about anything and read what other members asked. I answer in writing, sometimes with a screenshot or two.',
      fact: config ? sentence(answerTimeLabel(config.qa.answerWithinDays)) : 'Answered in writing',
      href: '/membership/qa',
      cta: 'Go to the Q&A',
    },
    ...oneOnOneCard(config),
  ]
}

/** "A weekly note and a written Q&A." — plus 1-on-1 once sessions can be requested */
export function membershipSummary(config: MembershipConfig | null): string {
  return config?.oneOnOne.mode === 'requests'
    ? 'A weekly note, a written Q&A, and 1-on-1 sessions on request.'
    : 'A weekly note and a written Q&A.'
}

export function EarlyDaysNote() {
  return (
    <div className="rounded-lg border border-dashed p-4 text-sm leading-relaxed">
      <p className="font-semibold">Being straight with you about the early days</p>
      <p className="mt-1 text-muted-foreground">
        This is new. At the beginning there may not be much traffic here &mdash; few members, few
        questions. If that is how it goes, your questions simply get more of my time.
      </p>
    </div>
  )
}

export function StaysFreeNote() {
  return (
    <p className="text-sm text-muted-foreground">
      <strong className="text-foreground">What stays free:</strong> the trade log, the statistics,
      the charts in the model book and the Trading Gym.
    </p>
  )
}

/**
 * The line between education (what this is) and personal investment advice (which needs
 * a licence I do not have). Shown wherever a member can ask me something.
 */
export function NoAdviceNote() {
  return (
    <p className="rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
      <strong className="text-foreground">Ask me about anything.</strong> The one thing I cannot
      do is tell you what to buy, sell or hold, or assess your own positions &mdash; that would be
      personal investment advice, which I am not licensed to give.
    </p>
  )
}

export function Disclaimer() {
  return (
    <p className="text-xs text-muted-foreground">
      Everything in the membership is general education and my personal opinion. It is not
      investment advice, not a model portfolio, and not a recommendation to buy or sell any
      security; it does not take your personal situation into account. I trade my own account and
      may hold positions in the markets and groups I write about. Trading involves a real risk of
      losing money, and past results say nothing certain about future ones. See the{' '}
      <a href="/terms" className="underline underline-offset-2">
        Terms of Service
      </a>
      .
    </p>
  )
}
