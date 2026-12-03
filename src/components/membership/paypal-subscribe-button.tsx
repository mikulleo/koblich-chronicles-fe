'use client'

import { useEffect, useRef, useState } from 'react'

import { Spinner } from '@/components/ui/spinner'

/**
 * PayPal subscription button.
 *
 * Loads its own copy of the PayPal SDK under a separate namespace
 * (`window.paypalSubs`): the donation button loads the SDK in one-off payment mode
 * and replaces `window.paypal` whenever it mounts, and the two modes cannot share
 * one SDK instance.
 */

const NAMESPACE = 'paypalSubs'

type PayPalSubsWindow = Window & { [NAMESPACE]?: any } // eslint-disable-line @typescript-eslint/no-explicit-any

let sdkPromise: Promise<void> | null = null

function loadSubscriptionSdk(clientId: string): Promise<void> {
  if ((window as PayPalSubsWindow)[NAMESPACE]) return Promise.resolve()
  if (sdkPromise) return sdkPromise

  sdkPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&vault=true&intent=subscription&components=buttons`
    script.async = true
    script.setAttribute('data-namespace', NAMESPACE)
    script.onload = () => resolve()
    script.onerror = () => {
      sdkPromise = null
      reject(new Error('PayPal SDK failed to load'))
    }
    document.body.appendChild(script)
  })
  return sdkPromise
}

interface PayPalSubscribeButtonProps {
  planId: string
  /** Stored on the subscription so the server can tie it to this account. */
  userId: string | number
  onApproved: (subscriptionId: string) => void
  onError: (message: string) => void
  onCancel?: () => void
}

export function PayPalSubscribeButton({
  planId,
  userId,
  onApproved,
  onError,
  onCancel,
}: PayPalSubscribeButtonProps) {
  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID
  const containerRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  // Keep the latest callbacks without re-rendering the PayPal buttons
  const callbacks = useRef({ onApproved, onError, onCancel })
  callbacks.current = { onApproved, onError, onCancel }

  useEffect(() => {
    if (!clientId) {
      setStatus('error')
      return
    }

    let cancelled = false
    let buttons: { close?: () => void } | null = null

    loadSubscriptionSdk(clientId)
      .then(() => {
        const paypal = (window as PayPalSubsWindow)[NAMESPACE]
        if (cancelled || !containerRef.current || !paypal) return
        containerRef.current.innerHTML = ''

        buttons = paypal.Buttons({
          style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'subscribe', tagline: false },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          createSubscription: (_data: any, actions: any) =>
            actions.subscription.create({
              plan_id: planId,
              custom_id: `user-${userId}`,
              // Shown on PayPal's pages (card payers see it instead of the PayPal account's name).
              // Nothing is shipped — do not ask PayPal for a delivery address.
              application_context: {
                brand_name: 'Koblich Chronicles',
                shipping_preference: 'NO_SHIPPING',
                user_action: 'SUBSCRIBE_NOW',
              },
            }),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onApprove: async (data: any) => {
            if (data?.subscriptionID) callbacks.current.onApproved(String(data.subscriptionID))
            else callbacks.current.onError('PayPal did not return a subscription.')
          },
          onCancel: () => callbacks.current.onCancel?.(),
          onError: (error: unknown) => {
            console.error('PayPal subscription error:', error)
            callbacks.current.onError('PayPal could not start the subscription. Please try again.')
          },
        })
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (buttons as any).render(containerRef.current).then(() => {
          if (!cancelled) setStatus('ready')
        })
      })
      .catch((error) => {
        console.error(error)
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
      buttons?.close?.()
    }
  }, [clientId, planId, userId])

  if (status === 'error') {
    return (
      <p className="py-4 text-center text-sm text-destructive">
        The payment system could not be loaded. Please refresh the page or try again later.
      </p>
    )
  }

  return (
    <div className="w-full">
      {status === 'loading' && (
        <div className="flex items-center justify-center py-4 text-sm text-muted-foreground">
          <Spinner className="mr-2" /> Loading PayPal…
        </div>
      )}
      {/* Always laid out: PayPal measures the container when it renders into it */}
      <div ref={containerRef} className="min-h-[50px] w-full" />
    </div>
  )
}
