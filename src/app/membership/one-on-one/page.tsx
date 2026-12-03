import { Suspense } from 'react'
import { Metadata } from 'next'

import { OneOnOne } from '@/components/membership/one-on-one'

export const metadata: Metadata = {
  title: '1-on-1 | Koblich Chronicles',
  description: '1-on-1 sessions with Leoš Mikulka.',
}

export default function OneOnOnePage() {
  // Suspense: the page reads the PayPal return parameters from the URL
  return (
    <Suspense fallback={null}>
      <OneOnOne />
    </Suspense>
  )
}
