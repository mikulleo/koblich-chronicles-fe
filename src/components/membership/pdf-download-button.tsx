'use client'

import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { useAnalytics } from '@/hooks/use-analytics'
import { fileErrorMessage, saveFile, type PdfFile } from '@/lib/membership/api'

/**
 * "Download PDF" for members. The backend builds the file when it is first asked
 * for, so the button shows that it is working — a long note with many screenshots
 * can take a few seconds.
 */
export function PdfDownloadButton({
  load,
  label = 'Download PDF',
  event,
  className,
}: {
  load: () => Promise<PdfFile>
  label?: string
  /** Analytics event recorded once the file is handed over */
  event: string
  className?: string
}) {
  const analytics = useAnalytics()
  const [working, setWorking] = useState(false)

  const download = async () => {
    setWorking(true)
    try {
      saveFile(await load())
      analytics.trackEvent(event, {})
    } catch (error) {
      toast.error(await fileErrorMessage(error, 'The PDF could not be created. Please try again.'))
    } finally {
      setWorking(false)
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={download} disabled={working} className={className}>
      {working ? <Loader2 className="animate-spin" /> : <Download />}
      {working ? 'Preparing PDF…' : label}
    </Button>
  )
}
