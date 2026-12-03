'use client'

import { useState, type ComponentProps } from 'react'
import Image from 'next/image'

const OPTIMIZED_HOSTS = (process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? '').split(',').filter(Boolean)

/** Can Next's image optimizer fetch this? Only our own files and the hosts in next.config.ts. */
function canOptimize(src: string): boolean {
  if (src.startsWith('/') && !src.startsWith('//')) return true
  try {
    return OPTIMIZED_HOSTS.includes(new URL(src).hostname)
  } catch {
    return false
  }
}

/**
 * `next/image` for pictures that come from the backend (charts, uploads).
 *
 * Plain `next/image` throws — and takes the whole page down in development — when
 * the image's host is not listed in next.config.ts, and shows a broken-image icon
 * when the file is missing. A chart that cannot be shown is never worth that: here
 * an unknown host is simply loaded without optimization, and a missing or broken
 * file leaves an empty space.
 */
export function RemoteImage({ src, alt, unoptimized, onError, ...props }: ComponentProps<typeof Image>) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  // Statically imported images are always fine
  if (typeof src !== 'string') {
    return <Image src={src} alt={alt} unoptimized={unoptimized} onError={onError} {...props} />
  }
  if (!src || failedSrc === src) return null

  return (
    <Image
      src={src}
      alt={alt}
      unoptimized={unoptimized || !canOptimize(src)}
      onError={(event) => {
        setFailedSrc(src)
        onError?.(event)
      }}
      {...props}
    />
  )
}
