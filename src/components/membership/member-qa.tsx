'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarClock, Loader2, Search } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAnalytics } from '@/hooks/use-analytics'
import {
  answerTimeLabel,
  apiErrorMessage,
  formatDate,
  membershipApi,
  type MemberQuestion,
  type QuestionsResponse,
} from '@/lib/membership/api'
import { useMembership, useMembershipConfig } from '@/lib/membership/use-membership'

import { MemberGate } from './member-gate'
import { PdfDownloadButton } from './pdf-download-button'
import { RichHtml } from './rich-html'
import { Disclaimer, NoAdviceNote } from './story'

const MAX_LENGTH = 2000

/** Shown once there are enough answers that scrolling stops being a way to find one */
const SEARCH_FROM = 6

export function MemberQA() {
  const { membership, loading } = useMembership()
  const { config } = useMembershipConfig()

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-[clamp(2.1rem,4.4vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.04em] text-balance">Q&amp;A</h1>
        <p className="max-w-2xl text-muted-foreground">
          Ask me about anything. I answer in writing, sometimes with a screenshot or two, and
          members can read each other&apos;s answers.
        </p>
        {config && (
          <p className="flex items-start gap-2 text-sm">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              I answer as questions come in:{' '}
              <strong>{answerTimeLabel(config.qa.answerWithinDays)}.</strong>
            </span>
          </p>
        )}
      </header>

      <MemberGate membership={membership} loading={loading} what="The Q&A">
        <QABoard />
      </MemberGate>

      <Disclaimer />
    </div>
  )
}

function QABoard() {
  const [data, setData] = useState<QuestionsResponse | null>(null)
  const [failed, setFailed] = useState(false)
  const [search, setSearch] = useState('')

  const answered = useMemo(() => {
    const all = data?.answered ?? []
    const words = search.toLowerCase().split(/\s+/).filter(Boolean)
    if (words.length === 0) return all
    return all.filter((entry) => {
      const text = `${entry.question} ${entry.answerHtml.replace(/<[^>]+>/g, ' ')}`.toLowerCase()
      return words.every((word) => text.includes(word))
    })
  }, [data, search])

  const load = useCallback(async () => {
    try {
      setData(await membershipApi.questions())
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // The PDF holds what this page shows: the member's own answers and the shared ones
  const hasAnswers =
    (data?.answered.length ?? 0) > 0 || (data?.mine ?? []).some((entry) => entry.status === 'answered')

  if (failed) {
    return <p className="text-sm text-destructive">The Q&amp;A could not be loaded. Please reload the page.</p>
  }
  if (!data) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
      </div>
    )
  }

  return (
    <div className="space-y-10">
      <AskForm openCount={data.openCount} maxOpen={data.maxOpen} onAsked={load} />

      {data.mine.length > 0 && (
        <section aria-labelledby="my-questions" className="space-y-3">
          <h2 id="my-questions" className="text-xl font-semibold">
            Your questions
          </h2>
          <ul className="space-y-3">
            {data.mine.map((question) => (
              <QuestionCard key={question.id} question={question} />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="all-answers" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="all-answers" className="text-xl font-semibold">
            Answered for members
          </h2>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {data.answered.length >= SEARCH_FROM && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search the answers"
                  aria-label="Search the answers"
                  className="pl-8"
                />
              </div>
            )}
            {hasAnswers && (
              <PdfDownloadButton
                load={membershipApi.questionsPdf}
                label="All answers as PDF"
                event="member_qa_pdf_downloaded"
              />
            )}
          </div>
        </div>
        {data.answered.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            No answered questions from other members yet. Yours could be the first.
          </div>
        ) : answered.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing matches &ldquo;{search}&rdquo;.</p>
        ) : (
          <ul className="space-y-3">
            {answered.map((question) => (
              <QuestionCard key={question.id} question={question} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function AskForm({
  openCount,
  maxOpen,
  onAsked,
}: {
  openCount: number
  maxOpen: number
  onAsked: () => Promise<void>
}) {
  const analytics = useAnalytics()
  const [question, setQuestion] = useState('')
  const [keepPrivate, setKeepPrivate] = useState(false)
  const [sending, setSending] = useState(false)
  const atLimit = openCount >= maxOpen

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (question.trim().length < 10) {
      toast.error('Please write your question first.')
      return
    }
    setSending(true)
    try {
      await membershipApi.ask({ question: question.trim(), keepPrivate })
      analytics.trackEvent('member_question_asked', { keep_private: keepPrivate })
      toast.success('Question sent. You will get an email when it is answered.')
      setQuestion('')
      setKeepPrivate(false)
      await onAsked()
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Your question could not be sent. Please try again.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border bg-card p-5">
      <div className="space-y-2">
        <label htmlFor="member-question" className="font-semibold">
          Ask a question
        </label>
        <Textarea
          id="member-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={MAX_LENGTH}
          rows={5}
          disabled={atLimit || sending}
          placeholder="The more context you give, the more useful the answer."
        />
        <p className="text-right text-xs text-muted-foreground tabular-nums">
          {question.length}/{MAX_LENGTH}
        </p>
      </div>

      <NoAdviceNote />

      <div className="space-y-3 text-sm">
        <label className="flex items-start gap-3">
          <Checkbox
            checked={keepPrivate}
            onCheckedChange={(value) => setKeepPrivate(value === true)}
            disabled={atLimit || sending}
            className="mt-0.5"
          />
          <span>
            Keep this between us
            <span className="block text-muted-foreground">
              Otherwise the question and answer are shared with other members &mdash; never with
              your name.
            </span>
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={atLimit || sending}>
          {sending ? 'Sending…' : 'Send question'}
        </Button>
        <p className="text-xs text-muted-foreground">
          {atLimit
            ? `You have ${openCount} questions waiting for an answer — that is the limit for now.`
            : `Up to ${maxOpen} open questions at a time.`}
        </p>
      </div>
    </form>
  )
}

function QuestionCard({ question }: { question: MemberQuestion }) {
  return (
    <li className="rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>{question.mine ? 'You asked' : 'A member asked'}</span>
        <span aria-hidden>·</span>
        <time dateTime={question.createdAt}>{formatDate(question.createdAt)}</time>
        {question.mine && question.status === 'open' && <Badge variant="secondary">Waiting for an answer</Badge>}
        {question.mine && question.status === 'declined' && <Badge variant="outline">Not answered</Badge>}
        {question.mine && question.keepPrivate && <Badge variant="outline">Private</Badge>}
      </div>

      <p className="mt-2 whitespace-pre-line font-medium">{question.question}</p>

      {question.status === 'answered' && (
        <div className="mt-4 border-l-2 border-primary/40 pl-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Leoš{question.answeredAt ? ` · ${formatDate(question.answeredAt)}` : ''}
          </p>
          {question.answerHtml && <RichHtml html={question.answerHtml} className="mt-2 text-[15px]" />}
        </div>
      )}

      {question.mine && question.status === 'declined' && (
        <p className="mt-3 text-sm text-muted-foreground">
          I will not be answering this one &mdash; most likely because it asks what to buy or
          sell, which I cannot do.
        </p>
      )}
    </li>
  )
}
