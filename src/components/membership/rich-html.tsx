import { cn } from '@/lib/utils'

/**
 * Renders HTML produced by the backend from the admin's rich text editor
 * (weekly notes, Q&A answers). Only admin-authored content ever reaches this.
 */
export function RichHtml({ html, className }: { html: string; className?: string }) {
  return <div className={cn('rich-html', className)} dangerouslySetInnerHTML={{ __html: html }} />
}
