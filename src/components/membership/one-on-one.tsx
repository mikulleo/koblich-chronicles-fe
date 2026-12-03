'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useAuth } from '@/providers/auth-provider'
import { cn } from '@/lib/utils'
import { SELLER } from '@/lib/legal/seller'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAnalytics } from '@/hooks/use-analytics'
import {
  apiErrorMessage,
  formatDate,
  formatPrice,
  membershipApi,
  sessionPriceLabel,
  type MembershipConfig,
  type SessionInterestResponse,
  type SessionRequest,
  type SessionStatus,
  type SurveyOption,
  type WouldUse,
} from '@/lib/membership/api'
import { useMembership, useMembershipConfig } from '@/lib/membership/use-membership'
import { rememberSurveyPrompt, surveyVisitorId } from '@/lib/membership/survey-visitor'

import { MemberGate } from './member-gate'
import { NoAdviceNote } from './story'

const STATUS_LABEL: Record<SessionStatus, string> = {
  requested: 'Waiting for my reply',
  approved: 'Approved — waiting for payment',
  confirmed: 'Confirmed',
  completed: 'Done',
  declined: 'Not possible this time',
  cancelled: 'Withdrawn',
}

const WOULD_USE: { value: WouldUse; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'no', label: 'No' },
]

export function OneOnOne() {
  const { user } = useAuth()
  const { membership, loading } = useMembership()
  const { config } = useMembershipConfig()

  if (!config) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
      </div>
    )
  }

  // Before sessions are offered at a price: only a survey, no offer
  if (config.oneOnOne.mode !== 'requests') {
    return (
      <div className="space-y-6">
        <header className="space-y-2">
          <h1 className="text-[clamp(2.1rem,4.4vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.04em] text-balance">1-on-1</h1>
          <p className="max-w-2xl text-muted-foreground">
            {config.oneOnOne.mode === 'survey'
              ? 'I do not offer 1-on-1 sessions yet. First I would like to know whether you would use one, and what it would be worth to you.'
              : 'I am not offering 1-on-1 sessions at the moment. The written Q&A is open.'}
          </p>
        </header>

        {config.oneOnOne.mode === 'survey' && <InterestSurvey config={config} />}

        {/* Sessions requested or paid for earlier stay reachable, whatever the page offers now */}
        {user && <SessionBoard acceptingRequests={false} />}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-[clamp(2.1rem,4.4vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.04em] text-balance">1-on-1</h1>
        <p className="max-w-2xl text-muted-foreground">
          A session with me, on whatever helps you most: your questions, a review of your trading,
          your routines.
        </p>
      </header>

      <div className="rounded-xl border bg-card p-5 text-sm leading-relaxed">
        <p className="text-2xl font-bold tabular-nums">{sessionPriceLabel(config)}</p>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted-foreground">
          <li>Send a request and tell me what you would like to cover.</li>
          <li>
            If I can make the time, I approve it. My time is limited, so I cannot say yes to every
            request.
          </li>
          <li>
            <strong className="text-foreground">You pay only after I approve.</strong> Then we
            agree on a time by email.
          </li>
        </ol>
      </div>

      <MemberGate membership={membership} loading={loading} what="Requesting a 1-on-1">
        <SessionBoard acceptingRequests />
      </MemberGate>
    </div>
  )
}

// ------------------------------------------------------------------- the survey

/** One question of the survey: a row of choices, one of which can be picked. */
function Choices<T extends string>({
  legend,
  options,
  value,
  onChange,
  disabled,
}: {
  legend: string
  options: readonly { value: T; label: string }[]
  value: T | null
  onChange: (value: T) => void
  disabled: boolean
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="font-semibold">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = value === option.value
          return (
            <label
              key={option.value}
              className={cn(
                'cursor-pointer rounded-lg border-2 px-4 py-2 text-sm font-medium tabular-nums transition-colors',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                selected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40',
                disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <input
                type="radio"
                name={legend}
                className="sr-only"
                checked={selected}
                onChange={() => onChange(option.value)}
              />
              {option.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Open to anyone, signed in or not: one answer per account, or per browser without one. */
function InterestSurvey({ config }: { config: MembershipConfig }) {
  const analytics = useAnalytics()
  const { user, loading: authLoading } = useAuth()
  const [data, setData] = useState<SessionInterestResponse | null>(null)
  const [wouldUse, setWouldUse] = useState<WouldUse | null>(null)
  const [priceRange, setPriceRange] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      const response = await membershipApi.sessionInterest(surveyVisitorId())
      setData(response)
      setWouldUse(response.mine?.wouldUse ?? null)
      setPriceRange(response.mine?.priceRange ?? null)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  // Again after signing in or out: the answer shown is the account's, or this browser's
  useEffect(() => {
    if (authLoading) return
    void load()
  }, [authLoading, user, load])

  const asksPrice = wouldUse === 'yes' || wouldUse === 'maybe'
  const complete = wouldUse === 'no' || (asksPrice && priceRange !== null)
  const unchanged =
    Boolean(data?.mine) &&
    data?.mine?.wouldUse === wouldUse &&
    (wouldUse === 'no' || data?.mine?.priceRange === priceRange)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!wouldUse || !complete) return
    setSending(true)
    try {
      await membershipApi.answerSessionInterest({
        wouldUse,
        priceRange: wouldUse === 'no' ? null : priceRange,
        visitor: surveyVisitorId(),
        source: 'one_on_one',
      })
      rememberSurveyPrompt('answered')
      analytics.trackEvent('one_on_one_survey_answered', { would_use: wouldUse, location: 'one_on_one' })
      toast.success('Thank you — your answer is saved.')
      await load()
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Your answer could not be saved. Please try again.'))
    } finally {
      setSending(false)
    }
  }

  if (failed) {
    return <p className="text-sm text-destructive">The survey could not be loaded. Please reload the page.</p>
  }
  if (!data) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
      </div>
    )
  }

  return (
    <>
      <form onSubmit={submit} className="space-y-6 rounded-xl border bg-card p-5">
        <Choices
          legend="Would you use a 1-on-1 session with me?"
          options={WOULD_USE}
          value={wouldUse}
          onChange={setWouldUse}
          disabled={sending}
        />
        {asksPrice && (
          <Choices
            legend={`What would you be willing to pay for ${config.oneOnOne.durationMinutes} minutes?`}
            options={config.oneOnOne.priceRanges}
            value={priceRange}
            onChange={setPriceRange}
            disabled={sending}
          />
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={sending || !complete || unchanged}>
            {sending ? 'Saving…' : data.mine ? 'Change my answer' : 'Send my answer'}
          </Button>
          <p className="text-xs text-muted-foreground">
            {data.mine
              ? 'Your answer is saved. You can change it any time.'
              : 'Only a survey — answering commits you to nothing.'}
          </p>
        </div>
      </form>

      {data.results && <SurveyResults results={data.results} />}
    </>
  )
}

/** The tally of all answers. The server sends it to the admin only. */
function SurveyResults({ results }: { results: NonNullable<SessionInterestResponse['results']> }) {
  const rows = (title: string, entries: (SurveyOption & { count: number; members: number })[]) => {
    const most = Math.max(1, ...entries.map((entry) => entry.count))
    return (
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <ul className="mt-2 space-y-1.5">
          {entries.map((entry) => (
            <li key={entry.value} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 text-sm">
              <span>{entry.label}</span>
              <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${(entry.count / most) * 100}%` }}
                />
              </span>
              <span className="tabular-nums text-muted-foreground">
                <strong className="text-foreground">{entry.count}</strong> ({entry.members}{' '}
                {entry.members === 1 ? 'member' : 'members'})
              </span>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <section
      aria-label="Survey results"
      className="space-y-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-5"
    >
      <div>
        <h2 className="font-semibold">Answers so far &mdash; only you see this</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {`${results.count} ${results.count === 1 ? 'answer' : 'answers'}: ${results.accounts} signed in (${results.members} of them paying members), ${results.count - results.accounts} from visitors without an account.`}{' '}
          The single answers are in the admin under Membership → 1-on-1 Survey Answers.
        </p>
      </div>
      {rows('Would use a 1-on-1', results.wouldUse)}
      {rows('Would pay for a session (Yes and Maybe only)', results.priceRanges)}
    </section>
  )
}

// ----------------------------------------------------------------- the requests

function SessionBoard({ acceptingRequests }: { acceptingRequests: boolean }) {
  const analytics = useAnalytics()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [sessions, setSessions] = useState<SessionRequest[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [confirmingPayment, setConfirmingPayment] = useState(false)
  const handledReturn = useRef(false)

  const load = useCallback(async () => {
    try {
      setSessions((await membershipApi.sessions()).sessions)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  // Back from PayPal: ?session=<id>&paid=1 (or &cancelled=1)
  useEffect(() => {
    if (handledReturn.current) return
    handledReturn.current = true

    const sessionId = Number(searchParams.get('session'))
    const paid = searchParams.get('paid') === '1'
    const cancelled = searchParams.get('cancelled') === '1'

    const finish = async () => {
      if (sessionId && paid) {
        setConfirmingPayment(true)
        try {
          await membershipApi.captureSession(sessionId)
          analytics.trackEvent('one_on_one_paid', {})
          toast.success('Payment received — your 1-on-1 is confirmed.')
        } catch (error) {
          toast.error(apiErrorMessage(error, 'The payment could not be confirmed.'))
        } finally {
          setConfirmingPayment(false)
        }
      } else if (cancelled) {
        toast.info('Payment cancelled — nothing was charged.')
      }
      if (sessionId || cancelled) router.replace('/membership/one-on-one')
      await load()
    }
    void finish()
  }, [analytics, load, router, searchParams])

  if (confirmingPayment) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Confirming your payment with PayPal…
      </div>
    )
  }
  // With requests closed this only lists earlier sessions — most people have none,
  // so it stays out of the way unless there is something to show
  if (!acceptingRequests && (failed || !sessions || sessions.length === 0)) return null
  if (failed) {
    return <p className="text-sm text-destructive">Your requests could not be loaded. Please reload the page.</p>
  }
  if (!sessions) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
      </div>
    )
  }

  const hasPending = sessions.some((session) => session.status === 'requested' || session.status === 'approved')

  return (
    <div className="space-y-8">
      {!acceptingRequests ? null : hasPending ? (
        <p className="text-sm text-muted-foreground">
          You have a request in progress &mdash; one at a time, please.
        </p>
      ) : (
        <RequestForm onRequested={load} />
      )}

      {sessions.length > 0 && (
        <section aria-labelledby="my-requests" className="space-y-3">
          <h2 id="my-requests" className="text-xl font-semibold">
            Your requests
          </h2>
          <ul className="space-y-3">
            {sessions.map((session) => (
              <SessionCard key={session.id} session={session} onChanged={load} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function RequestForm({ onRequested }: { onRequested: () => Promise<void> }) {
  const analytics = useAnalytics()
  const [topic, setTopic] = useState('')
  const [availability, setAvailability] = useState('')
  const [sending, setSending] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (topic.trim().length < 20) {
      toast.error('Please describe in a few sentences what you would like to cover.')
      return
    }
    setSending(true)
    try {
      await membershipApi.requestSession({ topic: topic.trim(), availability: availability.trim() })
      analytics.trackEvent('one_on_one_requested', {})
      toast.success('Request sent. You will get an email with my reply.')
      setTopic('')
      setAvailability('')
      await onRequested()
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Your request could not be sent. Please try again.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border bg-card p-5">
      <div className="space-y-2">
        <label htmlFor="session-topic" className="font-semibold">
          What would you like to cover?
        </label>
        <Textarea
          id="session-topic"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          maxLength={2000}
          rows={5}
          disabled={sending}
          placeholder="Where you are in your trading, and what you want out of the session."
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="session-availability" className="text-sm font-medium">
          Your time zone and when you are usually free{' '}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <Input
          id="session-availability"
          value={availability}
          onChange={(event) => setAvailability(event.target.value)}
          maxLength={300}
          disabled={sending}
          placeholder="e.g. New York time, weekday evenings"
        />
      </div>
      <NoAdviceNote />
      <Button type="submit" disabled={sending}>
        {sending ? 'Sending…' : 'Send request'}
      </Button>
    </form>
  )
}

function SessionCard({
  session,
  onChanged,
}: {
  session: SessionRequest
  onChanged: () => Promise<void>
}) {
  const [busy, setBusy] = useState<'pay' | 'withdraw' | 'refund' | null>(null)
  const [accepted, setAccepted] = useState(false)
  const [refundOpen, setRefundOpen] = useState(false)
  const { user } = useAuth()
  const needsPayment = session.status === 'approved' && (session.price ?? 0) > 0
  const priceLabel =
    session.price != null && session.price > 0
      ? formatPrice(session.price, session.currency)
      : 'No charge'

  const pay = async () => {
    setBusy('pay')
    try {
      // Hands over to PayPal; we come back to this page with ?session=…&paid=1
      window.location.assign(await membershipApi.paySession(session.id))
    } catch (error) {
      toast.error(apiErrorMessage(error, 'The payment could not be started. Please try again.'))
      setBusy(null)
    }
  }

  const withdraw = async () => {
    setBusy('withdraw')
    try {
      await membershipApi.withdrawSession(session.id)
      toast.success('Request withdrawn.')
      await onChanged()
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Could not withdraw the request.'))
    } finally {
      setBusy(null)
    }
  }

  const withdrawPaid = async () => {
    setBusy('refund')
    try {
      await membershipApi.withdrawPaidSession(session.id)
      toast.success('Withdrawal received. A confirmation is on its way to your email.')
      setRefundOpen(false)
      await onChanged()
    } catch (error) {
      toast.error(
        apiErrorMessage(
          error,
          `Could not record the withdrawal right now. Please try again, or send it by email to ${SELLER.email}.`,
        ),
      )
    } finally {
      setBusy(null)
    }
  }

  return (
    <li className="rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <time dateTime={session.createdAt}>{formatDate(session.createdAt)}</time>
        <Badge variant={session.status === 'confirmed' ? 'default' : 'secondary'}>
          {STATUS_LABEL[session.status]}
        </Badge>
      </div>

      <p className="mt-2 whitespace-pre-line">{session.topic}</p>

      {session.responseNote && (
        <div className="mt-4 border-l-2 border-primary/40 pl-4 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Leoš</p>
          <p className="mt-1 whitespace-pre-line">{session.responseNote}</p>
        </div>
      )}

      {(session.status === 'requested' ||
        session.status === 'approved' ||
        session.status === 'confirmed' ||
        session.status === 'completed') && (
        <dl className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {session.price != null && (
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Price</dt>
              <dd className="font-medium tabular-nums">{priceLabel}</dd>
            </div>
          )}
          {session.durationMinutes && (
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Length</dt>
              <dd className="font-medium">{session.durationMinutes} minutes</dd>
            </div>
          )}
          {session.scheduledAt && (
            <div className="flex gap-2">
              <dt className="text-muted-foreground">When</dt>
              <dd className="font-medium">
                {new Date(session.scheduledAt).toLocaleString('en-US', {
                  dateStyle: 'full',
                  timeStyle: 'short',
                })}{' '}
                <span className="font-normal text-muted-foreground">(your local time)</span>
              </dd>
            </div>
          )}
          {session.meetingLink && (
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Link</dt>
              <dd>
                <a
                  href={session.meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary underline underline-offset-2"
                >
                  Join the call
                </a>
              </dd>
            </div>
          )}
        </dl>
      )}

      {session.status === 'confirmed' && !session.scheduledAt && (
        <p className="mt-3 text-sm text-muted-foreground">
          I will email you to agree on a date and time.
        </p>
      )}

      {needsPayment && (
        <div className="mt-4 rounded-lg border bg-muted/40 p-4 text-sm leading-relaxed">
          <p className="font-semibold">Your order</p>
          <p className="mt-1 text-muted-foreground">
            One 1-on-1 online session
            {session.durationMinutes ? ` of ${session.durationMinutes} minutes` : ''} with Leoš
            Mikulka &mdash;{' '}
            <strong className="text-foreground">{priceLabel}, paid once</strong>. That is the total
            price. We agree on the date by email after payment.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>
              You can cancel a paid session for a full refund at any time before it takes place.
            </li>
            <li>
              If I cannot make the session happen, you get a full refund. Once the session has
              taken place, it cannot be refunded.
            </li>
            <li>The session is education and coaching, not personal investment advice.</li>
          </ul>
          <label className="mt-3 flex items-start gap-3">
            <Checkbox
              checked={accepted}
              onCheckedChange={(value) => setAccepted(value === true)}
              className="mt-0.5"
            />
            <span>
              I agree to the{' '}
              <Link href="/terms" target="_blank" className="underline underline-offset-2">
                Terms of Service
              </Link>
              . I ask for the session to be held on the date we agree, even if that is within 14
              days, and I understand that once it has taken place I can no longer withdraw from
              this purchase.
            </span>
          </label>
        </div>
      )}

      {session.withdrawnAt && session.status === 'cancelled' && (
        <p className="mt-3 text-sm text-muted-foreground">
          You withdrew from this paid session on {formatDate(session.withdrawnAt)}. The refund
          reaches you the way you paid (your PayPal account or your card) within 14 days of that date.
        </p>
      )}

      {session.canWithdraw && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 text-sm">
          <p className="text-muted-foreground">
            Plans changed? Until the session takes place you can withdraw from the contract and get
            the full {priceLabel} back.
          </p>
          <Button variant="outline" size="sm" onClick={() => setRefundOpen(true)} disabled={busy !== null}>
            Withdraw from contract here
          </Button>
        </div>
      )}

      <AlertDialog open={refundOpen} onOpenChange={setRefundOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw from the contract?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  By confirming you declare:{' '}
                  <em>&ldquo;I withdraw from my contract for the 1-on-1 session.&rdquo;</em>
                </p>
                <dl className="rounded-md border p-3 text-xs">
                  <div className="flex gap-2">
                    <dt className="w-28 shrink-0">Name</dt>
                    <dd className="text-foreground">{user?.name || user?.email}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-28 shrink-0">Contract</dt>
                    <dd className="text-foreground">
                      1-on-1 session, {priceLabel}
                      {session.paidAt ? `, paid ${formatDate(session.paidAt)}` : ''}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-28 shrink-0">Confirmation to</dt>
                    <dd className="text-foreground">{user?.email}</dd>
                  </div>
                </dl>
                <p>
                  The session is called off and the full amount is refunded the way you paid (your
                  PayPal account or your card) within 14 days. A confirmation with the date and time goes to the email address
                  above straight away.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy !== null}>Keep the session</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy !== null}
              onClick={(event) => {
                event.preventDefault()
                void withdrawPaid()
              }}
            >
              {busy === 'refund' ? 'Sending…' : 'Confirm withdrawal'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {(needsPayment || session.status === 'requested' || session.status === 'approved') && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {needsPayment && (
            <Button onClick={pay} disabled={busy !== null || !accepted}>
              {busy === 'pay' ? 'Opening PayPal…' : `Order and pay ${priceLabel}`}
            </Button>
          )}
          <Button variant="ghost" onClick={withdraw} disabled={busy !== null}>
            {busy === 'withdraw' ? 'Withdrawing…' : 'Withdraw request'}
          </Button>
        </div>
      )}
    </li>
  )
}
