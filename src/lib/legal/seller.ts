/**
 * Who sells the membership — shown at checkout, in the Terms and in the Privacy Policy.
 * Keep in step with the backend's src/membership/legal.ts (used in the contract emails).
 */
export const SELLER = {
  name: 'Leoš Mikulka',
  ico: '23078928',
  address: 'Krajinova 1006/88, 674 01 Třebíč, Czech Republic',
  email: 'mikulkal@atlas.cz',
  /**
   * Consumer law asks for a phone number next to the email address. Fill it in
   * (international format, e.g. '+420 123 456 789') and it appears wherever the
   * seller is identified. Left empty, no phone line is shown.
   */
  phone: '',
} as const

/** One-line identification for checkout and footers. */
export const sellerLine = (): string =>
  `${SELLER.name}, self-employed, entered in the Czech Trade Register, business ID (IČO) ${SELLER.ico}, ${SELLER.address} · ${SELLER.email}${SELLER.phone ? ` · ${SELLER.phone}` : ''}`
