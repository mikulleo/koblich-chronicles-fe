import { Metadata } from 'next'

import { MembershipOverview } from '@/components/membership/membership-overview'

export const metadata: Metadata = {
  title: 'Membership | Koblich Chronicles',
  description:
    'A weekly view on the markets and a written Q&A with Leoš Mikulka.',
}

export default function MembershipPage() {
  return <MembershipOverview />
}
