'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'

import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth-provider'
import { useAnalytics } from '@/hooks/use-analytics'
import { apiErrorMessage, membershipApi, type WouldUse } from '@/lib/membership/api'
import { useMembershipConfig } from '@/lib/membership/use-membership'
import {
  rememberSurveyPrompt,
  surveyPromptHidden,
  surveyVisitorId,
} from '@/lib/membership/survey-visitor'

const EASE = [0.16, 1, 0.3, 1] as const

const WOULD_USE: { value: WouldUse; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'no', label: 'No' },
]

type Step = 'ask' | 'price' | 'thanks'

/**
 * The 1-on-1 survey where most visitors are: on the Trades page. Two taps, no sign-in —
 * "would you use one?", then (unless "no") what an hour would be worth. Shown while the
 * survey is open (Membership Settings → 1-on-1), whether or not the membership is on;
 * gone for good once answered, and for a month after "Not now".
 */
export function OneOnOneSurveyPrompt() {
  const analytics = useAnalytics()
  const reduce = useReducedMotion()
  const { config } = useMembershipConfig()
  const { user, loading: authLoading } = useAuth()
  const [step, setStep] = useState<Step | null>(null)
  const [wouldUse, setWouldUse] = useState<WouldUse | null>(null)
  const [sending, setSending] = useState<string | null>(null)

  const open = config?.oneOnOne.mode === 'survey'

  useEffect(() => {
    if (!open || authLoading || surveyPromptHidden()) return
    // Without an account this browser is the only place they could have answered
    if (!user) {
      setStep('ask')
      return
    }
    let active = true
    membershipApi
      .sessionInterest(surveyVisitorId())
      .then((response) => {
        if (!active) return
        if (response.mine) rememberSurveyPrompt('answered')
        else setStep('ask')
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [open, authLoading, user])

  const send = async (answer: WouldUse, priceRange: string | null) => {
    setSending(priceRange ?? answer)
    try {
      await membershipApi.answerSessionInterest({
        wouldUse: answer,
        priceRange,
        visitor: surveyVisitorId(),
        source: 'trades',
      })
      analytics.trackEvent('one_on_one_survey_answered', { would_use: answer, location: 'trades' })
      rememberSurveyPrompt('answered')
      setStep('thanks')
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Your answer could not be saved. Please try again.'))
    } finally {
      setSending(null)
    }
  }

  const pickWouldUse = (value: WouldUse) => {
    setWouldUse(value)
    if (value === 'no') void send('no', null)
    else setStep('price')
  }

  const dismiss = () => {
    rememberSurveyPrompt('dismissed')
    analytics.trackEvent('one_on_one_survey_dismissed', { location: 'trades', step: step ?? 'ask' })
    setStep(null)
  }

  if (!config) return null

  const chip = (selected: boolean) =>
    cn(
      'inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium tabular-nums transition-all',
      'active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
      'disabled:pointer-events-none disabled:opacity-60',
      selected
        ? 'border-primary bg-primary text-primary-foreground'
        : 'border-input bg-background hover:border-foreground/40 hover:bg-accent/60',
    )

  return (
    <AnimatePresence initial={false}>
      {step && (
        <motion.section
          key="one-on-one-survey"
          aria-label="Quick question: 1-on-1 sessions"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="overflow-hidden"
        >
          <div className="relative rounded-2xl border bg-card px-5 py-4 pr-12 md:px-6 lg:pr-16">
            <button
              type="button"
              onClick={step === 'thanks' ? () => setStep(null) : dismiss}
              className="absolute right-3 top-3 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              aria-label={step === 'thanks' ? 'Close' : 'Not now'}
              title={step === 'thanks' ? 'Close' : 'Not now'}
            >
              <X className="h-4 w-4" />
            </button>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: -16 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6"
              >
                {step === 'ask' && (
                  <>
                    <div>
                      <p className="font-semibold">Would you use a 1-on-1 session with me?</p>
                      <p className="text-sm text-muted-foreground">
                        I don&apos;t offer them yet &mdash; your answer helps me decide.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Would you use a 1-on-1 session?">
                      {WOULD_USE.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          className={chip(wouldUse === option.value)}
                          disabled={sending !== null}
                          onClick={() => pickWouldUse(option.value)}
                        >
                          {sending === option.value && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {step === 'price' && wouldUse && (
                  <>
                    <div>
                      <p className="font-semibold">
                        What would {config.oneOnOne.durationMinutes} minutes with me be worth to you?
                      </p>
                      <button
                        type="button"
                        onClick={() => setStep('ask')}
                        className="text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                        disabled={sending !== null}
                      >
                        &larr; Back
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="What would a session be worth to you?">
                      {config.oneOnOne.priceRanges.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          className={chip(sending === option.value)}
                          disabled={sending !== null}
                          onClick={() => void send(wouldUse, option.value)}
                        >
                          {sending === option.value && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {step === 'thanks' && (
                  <p className="flex items-center gap-2 font-semibold" role="status">
                    <Check className="h-4 w-4 text-primary" /> Thank you &mdash; noted.
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
