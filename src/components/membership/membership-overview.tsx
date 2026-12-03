'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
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
import { AuthModal } from '@/components/auth/auth-modal'
import { useAnalytics } from '@/hooks/use-analytics'
import { useAuth } from '@/providers/auth-provider'
import { cn } from '@/lib/utils'
import {
  apiErrorMessage,
  formatDate,
  formatPrice,
  membershipApi,
  type MembershipConfig,
  type MembershipSummary,
  type WeeklyNoteSummary,
} from '@/lib/membership/api'
import { useMembership, useMembershipConfig } from '@/lib/membership/use-membership'
import { SELLER, sellerLine } from '@/lib/legal/seller'

import { PayPalSubscribeButton } from './paypal-subscribe-button'
import {
  Disclaimer,
  EarlyDaysNote,
  membershipBenefits,
  membershipSummary,
  StaysFreeNote,
} from './story'

type Plan = 'monthly' | 'yearly'

export function MembershipOverview() {
  const { config } = useMembershipConfig()
  const { membership, loading, setMembership } = useMembership()
  const isMember = Boolean(membership?.isMember)

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <h1 className="text-[clamp(2.1rem,4.4vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.04em] text-balance">
          My weekly view on the markets, and a direct line for your questions
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          {membershipSummary(config)}
        </p>
      </header>

      {!loading && isMember && membership && config && (
        <MemberPanel membership={membership} onChange={setMembership} />
      )}

      <LatestNote />

      <section aria-label="What members get" className="space-y-4">
        <div className="grid gap-4 md:grid-flow-col md:auto-cols-fr">
          {membershipBenefits(config).map(({ icon: Icon, title, body, fact, href, cta, tentative }) => (
            <Link
              key={title}
              href={href}
              className={cn(
                'group flex flex-col rounded-xl border p-5 transition-colors hover:border-primary/50',
                tentative ? 'border-dashed' : 'bg-card',
              )}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-1 text-sm font-medium">{fact}</p>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 group-hover:underline">
                {cta} <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
        {!isMember && <EarlyDaysNote />}
        <StaysFreeNote />
      </section>

      {!loading && !isMember && config && (
        <JoinPanel config={config} membership={membership} onJoined={setMembership} />
      )}

      <Disclaimer />
    </div>
  )
}

/** The newest weekly note — title and first lines are open to everyone. */
function LatestNote() {
  const [note, setNote] = useState<WeeklyNoteSummary | null>(null)

  useEffect(() => {
    let active = true
    membershipApi
      .notes()
      .then((data) => {
        const latest = data.notes.find((entry) => entry.status === 'published')
        if (active && latest) setNote(latest)
      })
      .catch(() => undefined) // nothing to show is fine here
    return () => {
      active = false
    }
  }, [])

  if (!note) return null

  return (
    <Link
      href={`/membership/weekly/${note.id}`}
      className="group block rounded-xl border bg-card p-5 transition-colors hover:border-primary/50"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Latest weekly note · <time dateTime={note.publishedAt}>{formatDate(note.publishedAt)}</time>
      </p>
      <h2 className="mt-1 text-lg font-semibold">{note.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{note.teaser}</p>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 group-hover:underline">
        Read it <ArrowRight className="h-4 w-4" />
      </span>
    </Link>
  )
}

// ----------------------------------------------------------------------- joining

function JoinPanel({
  config,
  membership,
  onJoined,
}: {
  config: MembershipConfig
  membership: MembershipSummary | null
  onJoined: (membership: MembershipSummary) => void
}) {
  const analytics = useAnalytics()
  const { user } = useAuth()
  const [plan, setPlan] = useState<Plan>('yearly')
  const [authOpen, setAuthOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [accepted, setAccepted] = useState(false)
  // The order is placed on our own, clearly labelled button; PayPal then takes the payment
  const [ordered, setOrdered] = useState(false)

  const planId = plan === 'monthly' ? config.paypal.monthlyPlanId : config.paypal.yearlyPlanId
  // Some countries tax a foreign digital subscription from the very first sale; until the
  // seller is registered there, the membership is not sold to people who live there.
  const notSoldHere = Boolean(
    membership?.country && (config.notSoldIn ?? []).includes(membership.country),
  )
  const yearlySaving = Math.round(config.monthlyPrice * 12 - config.yearlyPrice)

  const chosenPrice = formatPrice(
    plan === 'monthly' ? config.monthlyPrice : config.yearlyPrice,
    config.currency,
  )
  const interval = plan === 'monthly' ? 'month' : 'year'

  const plans: { key: Plan; label: string; price: string; per: string; note: string | null }[] = [
    {
      key: 'yearly',
      label: 'Yearly',
      price: formatPrice(config.yearlyPrice, config.currency),
      per: 'per year',
      note:
        yearlySaving > 0
          ? `${formatPrice(yearlySaving, config.currency)} less than paying monthly`
          : null,
    },
    {
      key: 'monthly',
      label: 'Monthly',
      price: formatPrice(config.monthlyPrice, config.currency),
      per: 'per month',
      note: null,
    },
  ]

  const handleApproved = async (subscriptionId: string) => {
    setConfirming(true)
    try {
      const updated = await membershipApi.activate(subscriptionId, config.termsVersion)
      analytics.trackEvent('membership_started', { plan })
      toast.success('Welcome — your membership is active.')
      onJoined(updated)
    } catch (error) {
      toast.error(
        apiErrorMessage(
          error,
          'PayPal approved the subscription but it could not be confirmed here yet. Reload this page in a minute — and if it still does not show, get in touch.',
        ),
      )
    } finally {
      setConfirming(false)
    }
  }

  return (
    <section aria-labelledby="join" className="rounded-2xl border bg-card p-6 md:p-8">
      <h2 id="join" className="text-xl font-semibold">
        Become a member
      </h2>
      {config.founding && (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          <strong className="text-foreground">Founding-member price.</strong> It stays yours for as
          long as your subscription runs. Later members pay{' '}
          {formatPrice(config.founding.regularMonthlyPrice, config.currency)} a month or{' '}
          {formatPrice(config.founding.regularYearlyPrice, config.currency)} a year.
        </p>
      )}
      {membership?.withdrawnAt && membership.status === 'expired' && (
        <p className="mt-2 text-sm text-muted-foreground">
          You withdrew from your membership on {formatDate(membership.withdrawnAt)}. Your refund
          reaches you the way you paid (your PayPal account or your card) within 14 days of that date. You are welcome back any time.
        </p>
      )}
      {membership?.status === 'past_due' && (
        <p className="mt-2 text-sm text-destructive">
          Your last payment did not go through, so your membership is paused. Start a new
          subscription below, or, if you paid with a PayPal account, update the payment method there.
        </p>
      )}

      <div role="radiogroup" aria-label="Plan" className="mt-5 grid gap-3 sm:grid-cols-2">
        {plans.map((option) => {
          const selected = plan === option.key
          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                setPlan(option.key)
                setOrdered(false)
              }}
              className={cn(
                'flex flex-col justify-start rounded-xl border-2 p-4 text-left transition-colors',
                selected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">{option.label}</span>
                <span
                  className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-full border',
                    selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
                  )}
                >
                  {selected && <Check className="h-3.5 w-3.5" />}
                </span>
              </div>
              <p className="mt-2">
                <span className="text-2xl font-bold tabular-nums">{option.price}</span>{' '}
                <span className="text-sm text-muted-foreground">{option.per}</span>
              </p>
              {option.note && <p className="mt-1 text-xs text-muted-foreground">{option.note}</p>}
            </button>
          )
        })}
      </div>

      {/* Everything the buyer has to know, right where the order is placed */}
      <div className="mt-5 rounded-xl border bg-muted/40 p-4 text-sm leading-relaxed">
        <p className="font-semibold">Your order</p>
        <dl className="mt-2 space-y-1.5">
          <div className="flex flex-wrap justify-between gap-x-4">
            <dt className="text-muted-foreground">
              Koblich Chronicles membership, {plan}
              {config.founding && ', founding-member price'}
            </dt>
            <dd className="font-semibold tabular-nums">
              {chosenPrice} per {interval}
            </dd>
          </div>
        </dl>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted-foreground">
          <li>
            <strong className="text-foreground">
              {chosenPrice} is charged today and then automatically every {interval}
            </strong>{' '}
            through PayPal, until you cancel. That is the total price; nothing is added on top.
          </li>
          {config.founding && (
            <li>
              The founding-member price stays the same for as long as this subscription runs. If you
              cancel and join again later, the price at that time applies.
            </li>
          )}
          <li>
            Cancel any time in one click on this page. You keep access
            until the end of the period you already paid for.
          </li>
          <li>
            Changed your mind? Within 14 days of subscribing you can withdraw from the contract and
            get everything back, no reason needed.
          </li>
          <li>
            This is general education and my own opinion &mdash; never investment advice and never
            a recommendation to buy or sell anything.
          </li>
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">Sold by {sellerLine()}</p>
      </div>

      {user && planId && !confirming && !notSoldHere && (
        <label className="mt-4 flex items-start gap-3 text-sm leading-relaxed">
          <Checkbox
            checked={accepted}
            onCheckedChange={(value) => {
              setAccepted(value === true)
              if (value !== true) setOrdered(false)
            }}
            className="mt-0.5"
            aria-describedby="join-consent"
          />
          <span id="join-consent">
            I agree to the{' '}
            <Link href="/terms" target="_blank" className="underline underline-offset-2">
              Terms of Service
            </Link>{' '}
            and have read the{' '}
            <Link href="/privacy" target="_blank" className="underline underline-offset-2">
              Privacy Policy
            </Link>
            . I ask for the membership to start right away, before the 14-day withdrawal period
            ends, and I understand that {chosenPrice} will be charged every {interval} until I
            cancel.
          </span>
        </label>
      )}

      <div className="mt-5 max-w-sm">
        {confirming ? (
          <div className="flex items-center text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Confirming your subscription with
            PayPal…
          </div>
        ) : !user ? (
          <>
            <Button
              size="lg"
              onClick={() => {
                analytics.trackEvent('membership_cta_click', { location: 'membership_join_signin' })
                setAuthOpen(true)
              }}
            >
              Sign in or create an account to join
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">
              The membership is tied to your free Koblich Chronicles account.
            </p>
          </>
        ) : notSoldHere ? (
          <p className="text-sm text-muted-foreground">
            I am sorry &mdash; for tax-registration reasons the membership cannot be sold in your
            country yet. Everything that is free on this site stays open to you.
          </p>
        ) : !planId ? (
          <p className="text-sm text-muted-foreground">
            Payments are not open yet &mdash; this will be switched on shortly.
          </p>
        ) : !accepted || !ordered ? (
          <>
            <Button
              size="lg"
              className="h-auto w-full whitespace-normal py-3"
              disabled={!accepted}
              onClick={() => {
                analytics.trackEvent('membership_cta_click', { location: 'membership_order', plan })
                setOrdered(true)
              }}
            >
              Order and pay {chosenPrice} per {interval}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">
              {accepted
                ? 'Order with obligation to pay. The payment itself is made with PayPal or a card in the next step.'
                : 'Tick the box above to continue.'}
            </p>
          </>
        ) : (
          <>
            <p className="mb-2 text-sm font-medium">
              Pay {chosenPrice} per {interval} with PayPal or a card to complete your order:
            </p>
            <PayPalSubscribeButton
              key={planId}
              planId={planId}
              userId={user.id}
              onApproved={handleApproved}
              onError={(message) => toast.error(message)}
            />
          </>
        )}
      </div>

      <AuthModal open={authOpen} onOpenChange={setAuthOpen} />
    </section>
  )
}

// ------------------------------------------------------------------ member panel

function MemberPanel({
  membership,
  onChange,
}: {
  membership: MembershipSummary
  onChange: (membership: MembershipSummary) => void
}) {
  const { user } = useAuth()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const planLabel =
    membership.plan === 'yearly'
      ? 'Yearly'
      : membership.plan === 'monthly'
        ? 'Monthly'
        : membership.plan === 'complimentary'
          ? 'Complimentary'
          : membership.isAdmin
            ? 'Admin'
            : 'Member'

  const cancelled = membership.status === 'cancelled'
  const periodLine = membership.currentPeriodEnd
    ? cancelled
      ? `Cancelled — you have access until ${formatDate(membership.currentPeriodEnd)}.`
      : `Renews on ${formatDate(membership.currentPeriodEnd)}.`
    : null

  const toggleEmails = async (emailNotes: boolean) => {
    const previous = membership
    onChange({ ...membership, emailNotes })
    try {
      onChange(await membershipApi.setEmailNotes(emailNotes))
    } catch (error) {
      onChange(previous)
      toast.error(apiErrorMessage(error, 'Could not save that. Please try again.'))
    }
  }

  const cancel = async () => {
    setBusy(true)
    try {
      onChange(await membershipApi.cancel())
      toast.success('Your subscription is cancelled. Thank you for having been a member.')
      setCancelOpen(false)
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Could not cancel right now. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const withdraw = async () => {
    setBusy(true)
    try {
      onChange(await membershipApi.withdraw())
      toast.success('Withdrawal received. A confirmation is on its way to your email.')
      setWithdrawOpen(false)
    } catch (error) {
      toast.error(
        apiErrorMessage(
          error,
`Could not record the withdrawal right now. Please try again, or send it by email to ${SELLER.email}.`,
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-label="Your membership" className="rounded-2xl border bg-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Your membership</p>
          <p className="mt-0.5 text-xl font-semibold">
            {planLabel}
            {!cancelled && <span className="ml-2 text-sm font-normal text-muted-foreground">Active</span>}
          </p>
          {periodLine && <p className="mt-1 text-sm text-muted-foreground">{periodLine}</p>}
        </div>
        {membership.provider === 'paypal' && !cancelled && (
          <Button variant="ghost" size="sm" onClick={() => setCancelOpen(true)}>
            Cancel subscription
          </Button>
        )}
      </div>

      <label className="mt-5 flex items-center gap-3 text-sm">
        <Switch checked={membership.emailNotes} onCheckedChange={toggleEmails} />
        Email me the weekly note when it is published
      </label>

      {membership.canWithdrawUntil && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 text-sm">
          <p className="text-muted-foreground">
            You subscribed less than 14 days ago. Until{' '}
            {formatDate(new Date(new Date(membership.canWithdrawUntil).getTime() - 864e5).toISOString())}{' '}
            you can withdraw from the contract and get everything you paid back.
          </p>
          <Button variant="outline" size="sm" onClick={() => setWithdrawOpen(true)}>
            Withdraw from contract here
          </Button>
        </div>
      )}

      <AlertDialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw from the contract?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  By confirming you declare:{' '}
                  <em>&ldquo;I withdraw from my contract for the Koblich Chronicles membership.&rdquo;</em>
                </p>
                <dl className="rounded-md border p-3 text-xs">
                  <div className="flex gap-2">
                    <dt className="w-28 shrink-0">Name</dt>
                    <dd className="text-foreground">{user?.name || user?.email}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-28 shrink-0">Contract</dt>
                    <dd className="text-foreground">
                      Koblich Chronicles membership ({planLabel.toLowerCase()})
                      {membership.startedAt ? `, member since ${formatDate(membership.startedAt)}` : ''}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-28 shrink-0">Confirmation to</dt>
                    <dd className="text-foreground">{user?.email}</dd>
                  </div>
                </dl>
                <p>
                  The subscription is cancelled, your access to the members area ends now, and
                  everything you paid for it is refunded the way you paid (your PayPal account or your card) within 14 days. A
                  confirmation with the date and time goes to the email address above straight
                  away.
                </p>
                <p>
                  If you only want to stop future payments but keep access for the period you paid
                  for, use &ldquo;Cancel subscription&rdquo; instead.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep my membership</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(event) => {
                event.preventDefault()
                void withdraw()
              }}
            >
              {busy ? 'Sending…' : 'Confirm withdrawal'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel your subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              PayPal will not charge you again.
              {membership.currentPeriodEnd
                ? ` You keep access until ${formatDate(membership.currentPeriodEnd)}.`
                : ' You keep access until the end of the period you paid for.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep my membership</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(event) => {
                event.preventDefault()
                void cancel()
              }}
            >
              {busy ? 'Cancelling…' : 'Yes, cancel'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
