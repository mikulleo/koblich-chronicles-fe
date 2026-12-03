'use client'

// app/template.tsx
//
// A template is mounted afresh on every navigation, so the animation below plays each
// time a page opens. It is pure CSS and only fades: a transform here would re-anchor
// everything that is `position: fixed` inside a page (the chapter index of the home page).
//
// While it runs, the fade makes this wrapper a stacking context, which would briefly put
// a full-screen overlay inside the page *under* the header. The Trading Gym opens with
// exactly such an overlay (its doors), so it is left alone.
import { usePathname } from 'next/navigation'

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const plain = pathname === '/gym' || pathname.startsWith('/gym/')
  return <div className={plain ? undefined : 'page-enter'}>{children}</div>
}
