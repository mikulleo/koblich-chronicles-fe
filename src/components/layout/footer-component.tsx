// src/components/layout/footer-component.tsx
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import PaymentMethodLogos from '@/components/donations/payment-method-logos';
import { CookieSettingsLink } from '@/components/layout/cookie-settings-link';

const SECTIONS = [
  { label: 'Trades', href: '/trades' },
  { label: 'Charts', href: '/charts' },
  { label: 'Statistics', href: '/statistics' },
  { label: 'Tag Performance', href: '/tags' },
  { label: 'Tickers', href: '/tickers' },
  { label: 'Trading Gym', href: '/gym' },
];

const LINK = 'text-sm text-muted-foreground transition-colors hover:text-foreground';

export function FooterComponent() {
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto grid w-full max-w-[1680px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr_1.2fr] lg:px-10">
        <div>
          <Link href="/" className="flex items-center gap-2.5 text-[17px] font-bold tracking-[-0.02em]">
            <Image src="/logo2.png" alt="" width={28} height={28} className="rounded-lg" />
            Koblich Chronicles
          </Link>
          <p className="mt-4 text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Koblich Chronicles. All rights reserved.
          </p>
        </div>

        <nav aria-label="Sections" className="grid grid-cols-2 content-start gap-x-6 gap-y-2.5">
          {SECTIONS.map(({ label, href }) => (
            <Link key={href} href={href} className={LINK}>
              {label}
            </Link>
          ))}
        </nav>

        <div className="md:justify-self-end">
          <PaymentMethodLogos showLabel={true} size="medium" className="md:items-start" />
          <p className="mt-4 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Payment processing provided by PayPal. By using our services, you agree to our{' '}
            <Link href="/terms" className="text-foreground underline-offset-4 hover:underline">Terms of Service</Link> and{' '}
            <Link href="/privacy" className="text-foreground underline-offset-4 hover:underline">Privacy Policy</Link>.
          </p>
          <p className="mt-2 text-xs">
            <CookieSettingsLink />
          </p>
        </div>
      </div>
    </footer>
  );
}
