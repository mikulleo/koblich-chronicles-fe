'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Eye, Loader2 } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useMembershipVisible } from '@/lib/membership/use-membership'

const TABS = [
  { href: '/membership', label: 'Overview' },
  { href: '/membership/weekly', label: 'Weekly note' },
  { href: '/membership/qa', label: 'Q&A' },
  { href: '/membership/one-on-one', label: '1-on-1' },
]

/** Frame shared by every /membership page: availability check, preview banner, tabs. */
export function MembershipShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { visible, preview, loading } = useMembershipVisible()

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
      </div>
    )
  }

  if (!visible) {
    return (
      <div className="mx-auto max-w-xl py-24 text-center">
        <h1 className="text-2xl font-bold">Membership is not open yet</h1>
        <p className="mt-3 text-muted-foreground">
          Something is being prepared here. In the meantime, the{' '}
          <Link href="/trades" className="underline underline-offset-2">
            trades
          </Link>{' '}
          and the rest of the model book are right where they always were.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 py-8 md:py-12">
      {preview && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          <Eye className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Preview.</strong> Membership is switched off, so only you (admin) can see this
            section and its announcements. Switch it on in the admin under Membership → Membership
            Settings.
          </p>
        </div>
      )}

      <nav aria-label="Membership" className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-muted p-1">
        {TABS.map((tab) => {
          const active =
            tab.href === '/membership' ? pathname === '/membership' : pathname.startsWith(tab.href)
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
            </Link>
          )
        })}
      </nav>

      {children}
    </div>
  )
}
