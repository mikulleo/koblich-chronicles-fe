// trades/blue-dot-promo.tsx

'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useAnalytics } from '@/hooks/use-analytics'

/** IBD Digital Black Friday sale (#IBDpartner link). */
const OFFER_URL =
  'https://get.investors.com/ibd-digital/1-year-offer/?src=A00723&trackingCode=a9510b2e&utm_source=X.com&utm_medium=GSI&utm_campaign=BLACK+FRIDAY&utm_id=BF110626'
const ARTWORK_SRC = '/IBD%20Digital%20black%20friday%202026%20offer.jpg'
/** Offer runs through Sun Nov. 22 — hide at the end of that day, US Eastern (EST). */
const OFFER_ENDS_AT = Date.parse('2026-11-23T05:00:00Z')

export function BlueDotPromo() {
  const analytics = useAnalytics()
  // Checked after mount so a statically built page still drops the banner once the offer ends.
  const [expired, setExpired] = useState(false)
  useEffect(() => {
    setExpired(Date.now() >= OFFER_ENDS_AT)
  }, [])

  if (expired) return null

  return (
    <section aria-label="IBD Digital Black Friday offer" className="mx-auto w-full max-w-md">
      <a
        href={OFFER_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        onClick={() =>
          analytics.trackEvent('marketsurge_signup_click', {
            location: 'trades_blue_dot_promo',
            target: 'artwork',
          })
        }
        className="block overflow-hidden rounded-lg border shadow-sm"
      >
        <Image
          src={ARTWORK_SRC}
          alt="IBD Digital Black Friday sale: smarter investing all year. Save over $260 on IBD Digital."
          width={1200}
          height={1200}
          sizes="(min-width: 448px) 448px, 100vw"
          priority
          className="h-auto w-full"
        />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      <p className="mt-1 text-center text-xs text-muted-foreground/80">#IBDpartner · Sponsored link</p>
    </section>
  )
}

export default BlueDotPromo
