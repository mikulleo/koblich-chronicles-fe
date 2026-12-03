import { Metadata } from 'next'

import { MemberQA } from '@/components/membership/member-qa'

export const metadata: Metadata = {
  title: 'Q&A | Koblich Chronicles',
  description: 'Written Q&A with Leoš Mikulka, for members.',
}

export default function MemberQAPage() {
  return <MemberQA />
}
