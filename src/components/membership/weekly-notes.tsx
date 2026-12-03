'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Loader2, Lock } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AuthModal } from '@/components/auth/auth-modal'
import { useAuth } from '@/providers/auth-provider'
import {
  formatDate,
  membershipApi,
  type WeeklyNoteDetail,
  type WeeklyNoteLink,
  type WeeklyNoteSummary,
} from '@/lib/membership/api'

import { LockedCard } from './member-gate'
import { PdfDownloadButton } from './pdf-download-button'
import { RichHtml } from './rich-html'
import { Disclaimer } from './story'

const Loading = () => (
  <div className="flex items-center justify-center py-16 text-muted-foreground">
    <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
  </div>
)

/** "December 2026" — the archive is browsed month by month */
const monthOf = (value: string): string =>
  new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })

function groupByMonth(notes: WeeklyNoteSummary[]): { month: string; notes: WeeklyNoteSummary[] }[] {
  const groups: { month: string; notes: WeeklyNoteSummary[] }[] = []
  for (const note of notes) {
    const month = monthOf(note.publishedAt)
    const last = groups[groups.length - 1]
    if (last && last.month === month) last.notes.push(note)
    else groups.push({ month, notes: [note] })
  }
  return groups
}

export function WeeklyNotesList() {
  const { user, loading: authLoading } = useAuth()
  const [notes, setNotes] = useState<WeeklyNoteSummary[] | null>(null)
  const [isMember, setIsMember] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (authLoading) return
    let active = true
    membershipApi
      .notes()
      .then((data) => {
        if (!active) return
        setNotes(data.notes)
        setIsMember(data.isMember)
      })
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [authLoading, user?.id])

  const latestId = notes?.find((note) => note.status === 'published')?.id

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-[clamp(2.1rem,4.4vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.04em] text-balance">Weekly note</h1>
        <p className="max-w-2xl text-muted-foreground">
          My view on the markets, every week.
          {!isMember && ' Titles and first lines are open to everyone; the full note is for members.'}
        </p>
        {isMember && latestId !== undefined && (
          <PdfDownloadButton
            load={() => membershipApi.notePdf(latestId)}
            label="This week’s note as PDF"
            event="weekly_note_pdf_downloaded"
            className="mt-2"
          />
        )}
      </header>

      {failed ? (
        <p className="text-sm text-destructive">The notes could not be loaded. Please reload the page.</p>
      ) : notes === null ? (
        <Loading />
      ) : notes.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          The first weekly note is on its way.
        </div>
      ) : (
        <div className="space-y-8">
          {groupByMonth(notes).map((group) => (
            <section key={group.month} aria-label={group.month} className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {group.month}
              </h2>
              <ul className="space-y-3">
                {group.notes.map((note) => (
                  <li key={note.id}>
                    <Link
                      href={`/membership/weekly/${note.id}`}
                      className="block rounded-xl border bg-card p-5 transition-colors hover:border-primary/50"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <time dateTime={note.publishedAt}>{formatDate(note.publishedAt)}</time>
                        {note.id === latestId && <Badge>Latest</Badge>}
                        {note.status === 'draft' && <Badge variant="outline">Draft — only you see this</Badge>}
                        {!isMember && (
                          <span className="inline-flex items-center gap-1">
                            <Lock className="h-3 w-3" /> Members
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-lg font-semibold">{note.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{note.teaser}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <Disclaimer />
    </div>
  )
}

export function WeeklyNoteView({ id }: { id: string }) {
  const { user, loading: authLoading } = useAuth()
  const [note, setNote] = useState<WeeklyNoteDetail | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [authOpen, setAuthOpen] = useState(false)

  useEffect(() => {
    if (authLoading) return
    let active = true
    setState('loading')
    membershipApi
      .note(id)
      .then((data) => {
        if (!active) return
        setNote(data)
        setState('ready')
      })
      .catch((error) => {
        if (!active) return
        setState(error?.response?.status === 404 ? 'missing' : 'error')
      })
    return () => {
      active = false
    }
  }, [id, authLoading, user?.id])

  const back = (
    <Button asChild variant="ghost" size="sm" className="-ml-2">
      <Link href="/membership/weekly">
        <ArrowLeft className="h-4 w-4" /> All weekly notes
      </Link>
    </Button>
  )

  if (state === 'loading') return <Loading />
  if (state === 'missing' || state === 'error' || !note) {
    return (
      <div className="space-y-4">
        {back}
        <p className="text-muted-foreground">
          {state === 'missing'
            ? 'This note does not exist (any more).'
            : 'The note could not be loaded. Please reload the page.'}
        </p>
      </div>
    )
  }

  const readable = !note.locked && Boolean(note.html)

  return (
    <article className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {back}
        {readable && (
          <PdfDownloadButton
            load={() => membershipApi.notePdf(note.id)}
            event="weekly_note_pdf_downloaded"
          />
        )}
      </div>
      <header className="space-y-2">
        <time dateTime={note.publishedAt} className="text-sm text-muted-foreground">
          {formatDate(note.publishedAt)}
        </time>
        <h1 className="text-[clamp(2.1rem,4.4vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.04em] text-balance">{note.title}</h1>
        <p className="text-lg text-muted-foreground">{note.teaser}</p>
      </header>

      {note.locked || note.html === null ? (
        <>
          <LockedCard what="The full note" signedIn={Boolean(user)} onSignIn={() => setAuthOpen(true)} />
          <AuthModal open={authOpen} onOpenChange={setAuthOpen} />
        </>
      ) : note.html ? (
        <RichHtml html={note.html} className="max-w-[70ch]" />
      ) : (
        <p className="text-muted-foreground">This note has no content yet.</p>
      )}

      {(note.older || note.newer) && (
        <nav aria-label="More weekly notes" className="grid gap-3 border-t pt-6 sm:grid-cols-2">
          {note.older ? <NoteLink note={note.older} direction="older" /> : <span />}
          {note.newer && <NoteLink note={note.newer} direction="newer" />}
        </nav>
      )}

      <Disclaimer />
    </article>
  )
}

function NoteLink({ note, direction }: { note: WeeklyNoteLink; direction: 'older' | 'newer' }) {
  const newer = direction === 'newer'
  return (
    <Link
      href={`/membership/weekly/${note.id}`}
      className={`group rounded-xl border bg-card p-4 transition-colors hover:border-primary/50 ${newer ? 'sm:text-right' : ''}`}
    >
      <span className={`flex items-center gap-1 text-xs text-muted-foreground ${newer ? 'sm:justify-end' : ''}`}>
        {!newer && <ArrowLeft className="h-3.5 w-3.5" />}
        {newer ? 'Newer' : 'Older'} · {formatDate(note.publishedAt)}
        {newer && <ArrowRight className="h-3.5 w-3.5" />}
      </span>
      <span className="mt-1 block font-semibold underline-offset-4 group-hover:underline">{note.title}</span>
    </Link>
  )
}
