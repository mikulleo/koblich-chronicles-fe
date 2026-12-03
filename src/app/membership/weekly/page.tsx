import { Metadata } from 'next'

import { WeeklyNotesList } from '@/components/membership/weekly-notes'

export const metadata: Metadata = {
  title: 'Weekly note | Koblich Chronicles',
  description: 'Leoš Mikulka’s weekly summary and view on the markets, for members.',
}

export default function WeeklyNotesPage() {
  return <WeeklyNotesList />
}
