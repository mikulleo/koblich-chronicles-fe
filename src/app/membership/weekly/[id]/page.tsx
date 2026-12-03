import { Metadata } from 'next'

import { WeeklyNoteView } from '@/components/membership/weekly-notes'

export const metadata: Metadata = {
  title: 'Weekly note | Koblich Chronicles',
}

export default async function WeeklyNotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <WeeklyNoteView id={id} />
}
