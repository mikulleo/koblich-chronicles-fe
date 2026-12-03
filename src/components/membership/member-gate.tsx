'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2, Lock } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { AuthModal } from '@/components/auth/auth-modal'
import { useAuth } from '@/providers/auth-provider'
import type { MembershipSummary } from '@/lib/membership/api'

interface MemberGateProps {
  membership: MembershipSummary | null
  loading: boolean
  /** What is behind the gate, e.g. "The members' Q&A" */
  what: string
  children: React.ReactNode
}

/** Shows its children to members; everyone else gets a short, honest "members only" card. */
export function MemberGate({ membership, loading, what, children }: MemberGateProps) {
  const { user } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
      </div>
    )
  }

  if (membership?.isMember) return <>{children}</>

  return (
    <>
      <LockedCard what={what} signedIn={Boolean(user)} onSignIn={() => setAuthOpen(true)} />
      <AuthModal open={authOpen} onOpenChange={setAuthOpen} />
    </>
  )
}

export function LockedCard({
  what,
  signedIn,
  onSignIn,
}: {
  what: string
  signedIn: boolean
  onSignIn: () => void
}) {
  return (
    <div className="rounded-xl border bg-card p-8 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-muted">
        <Lock className="h-5 w-5" />
      </div>
      <h2 className="mt-4 text-lg font-semibold">{what} is for members</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {signedIn
          ? 'Your account does not have an active membership.'
          : 'If you are already a member, sign in. Otherwise have a look at what the membership is.'}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/membership">See the membership</Link>
        </Button>
        {!signedIn && (
          <Button variant="outline" onClick={onSignIn}>
            Sign in
          </Button>
        )}
      </div>
    </div>
  )
}
