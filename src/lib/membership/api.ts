import apiClient from '@/lib/api/client'

/** Client for the backend's /api/membership/* endpoints. */

export interface MembershipConfig {
  enabled: boolean
  currency: string
  monthlyPrice: number
  yearlyPrice: number
  paypal: { monthlyPlanId: string | null; yearlyPlanId: string | null }
  /**
   * Set while new members get the founding-member price: the prices above are then
   * the founding ones, and these are the regular ones that apply later.
   */
  founding: { regularMonthlyPrice: number; regularYearlyPrice: number } | null
  /** ISO country codes the membership is not sold in (tax reasons) */
  notSoldIn: string[]
  maxOpenQuestions: number
  /** Questions are usually answered within a week — and within this many days at the latest */
  qa: { answerWithinDays: number }
  oneOnOne: {
    /** survey = only asking who would use one; requests = members can request a session */
    mode: OneOnOneMode
    /** The announced price of one session (0 = no charge); null unless mode is "requests" */
    price: number | null
    durationMinutes: number
    /** The answers offered for "what would you pay" in the survey */
    priceRanges: SurveyOption[]
  }
  stats: { notes: number; answeredQuestions: number }
  /** Date of the Terms of Service the checkout asks the buyer to accept */
  termsVersion: string
}

export type OneOnOneMode = 'survey' | 'requests' | 'off'

export interface SurveyOption {
  value: string
  label: string
}

export type WouldUse = 'yes' | 'maybe' | 'no'

/** Where on the site the survey was answered */
export type SurveySource = 'trades' | 'one_on_one'

/** One account's answer to the 1-on-1 survey */
export interface SessionInterestAnswer {
  wouldUse: WouldUse
  /** One of `config.oneOnOne.priceRanges`; null when the answer is "no" */
  priceRange: string | null
}

interface SurveyTally extends SurveyOption {
  count: number
  /** How many of them were paying members when they answered */
  members: number
}

export interface SessionInterestResponse {
  mine: SessionInterestAnswer | null
  /** Everybody's answers added up — only sent to the admin */
  results?: {
    count: number
    members: number
    /** Answers given while signed in; the rest came from visitors without an account */
    accounts: number
    wouldUse: SurveyTally[]
    priceRanges: SurveyTally[]
  }
}

export type MembershipStatus = 'none' | 'active' | 'cancelled' | 'past_due' | 'expired'

export interface MembershipSummary {
  isMember: boolean
  isAdmin: boolean
  status: MembershipStatus
  plan: 'monthly' | 'yearly' | 'complimentary' | null
  provider: 'paypal' | 'manual' | null
  startedAt: string | null
  currentPeriodEnd: string | null
  emailNotes: boolean
  /** While set, the member can still withdraw from the contract (14 days from subscribing) */
  canWithdrawUntil: string | null
  withdrawnAt: string | null
  /** Country chosen at sign-up (ISO code) */
  country: string | null
}

export interface WeeklyNoteSummary {
  id: number
  title: string
  teaser: string
  publishedAt: string
  status: 'draft' | 'published'
}

export type WeeklyNoteLink = Pick<WeeklyNoteSummary, 'id' | 'title' | 'publishedAt'>

export interface WeeklyNoteDetail extends WeeklyNoteSummary {
  locked: boolean
  html: string | null
  /** The notes on either side in the archive */
  newer: WeeklyNoteLink | null
  older: WeeklyNoteLink | null
}

export interface MemberQuestion {
  id: number
  question: string
  status: 'open' | 'answered' | 'declined'
  keepPrivate: boolean
  answerHtml: string
  answeredAt: string | null
  createdAt: string
  mine: boolean
}

export interface QuestionsResponse {
  mine: MemberQuestion[]
  answered: MemberQuestion[]
  openCount: number
  maxOpen: number
}

export type SessionStatus =
  | 'requested'
  | 'approved'
  | 'confirmed'
  | 'completed'
  | 'declined'
  | 'cancelled'

export interface SessionRequest {
  id: number
  topic: string
  availability: string
  status: SessionStatus
  price: number | null
  currency: string
  durationMinutes: number | null
  responseNote: string
  scheduledAt: string | null
  meetingLink: string | null
  paidAt: string | null
  withdrawnAt: string | null
  /** A paid session that has not taken place yet can be called off for a full refund */
  canWithdraw: boolean
  createdAt: string
}

/** A PDF the backend built: the file and the name it should be saved under */
export interface PdfFile {
  blob: Blob
  filename: string
}

// The first PDF of a note is built on request, which takes a few seconds per dozen screenshots
const PDF_TIMEOUT_MS = 120_000

const downloadPdf = async (path: string, fallbackName: string): Promise<PdfFile> => {
  const response = await apiClient.get(path, { responseType: 'blob', timeout: PDF_TIMEOUT_MS })
  const named = /filename="([^"]+)"/.exec(String(response.headers['content-disposition'] ?? ''))
  return { blob: response.data as Blob, filename: named?.[1] ?? fallbackName }
}

/** Hands a file to the browser's downloads. */
export function saveFile({ blob, filename }: PdfFile): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Like `apiErrorMessage`, for requests that asked for a file: the error then arrives as a file too. */
export async function fileErrorMessage(error: unknown, fallback: string): Promise<string> {
  const data = (error as { response?: { data?: unknown } })?.response?.data
  if (!(data instanceof Blob)) return apiErrorMessage(error, fallback)
  try {
    return (JSON.parse(await data.text()) as { error?: string }).error || fallback
  } catch {
    return fallback
  }
}

/** Pulls the server's human-readable message out of a failed request. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const data = (error as { response?: { data?: { error?: string } } })?.response?.data
  return data?.error || fallback
}

export function apiErrorStatus(error: unknown): number | null {
  return (error as { response?: { status?: number } })?.response?.status ?? null
}

export const membershipApi = {
  config: async (): Promise<MembershipConfig> => (await apiClient.get('/membership/config')).data,

  me: async (): Promise<MembershipSummary> => (await apiClient.get('/membership/me')).data.membership,

  /**
   * Confirms a just-approved PayPal subscription. PayPal can take a few seconds to
   * flip it to active, in which case the server answers 202 and we ask again.
   */
  activate: async (subscriptionId: string, termsVersion: string): Promise<MembershipSummary> => {
    for (let attempt = 0; attempt < 8; attempt++) {
      const response = await apiClient.post('/membership/paypal/activate', {
        subscriptionId,
        termsVersion,
      })
      if (response.status === 200) return response.data.membership
      await new Promise((resolve) => setTimeout(resolve, 2500))
    }
    throw new Error('PayPal is still confirming the payment.')
  },

  cancel: async (): Promise<MembershipSummary> =>
    (await apiClient.post('/membership/cancel')).data.membership,

  /** The statutory 14-day withdrawal: ends the subscription and access, refund follows */
  withdraw: async (): Promise<MembershipSummary> =>
    (await apiClient.post('/membership/withdraw')).data.membership,

  setEmailNotes: async (emailNotes: boolean): Promise<MembershipSummary> =>
    (await apiClient.post('/membership/preferences', { emailNotes })).data.membership,

  notes: async (): Promise<{ isMember: boolean; notes: WeeklyNoteSummary[] }> =>
    (await apiClient.get('/membership/notes')).data,

  note: async (id: string | number): Promise<WeeklyNoteDetail> =>
    (await apiClient.get(`/membership/notes/${id}`)).data.note,

  /** The note as a PDF — members only, built when asked for */
  notePdf: (id: string | number): Promise<PdfFile> =>
    downloadPdf(`/membership/notes/${id}/pdf`, 'koblich-chronicles-weekly-note.pdf'),

  questions: async (): Promise<QuestionsResponse> =>
    (await apiClient.get('/membership/questions')).data,

  /** Every answer this member can read on the Q&A page, as one PDF */
  questionsPdf: (): Promise<PdfFile> =>
    downloadPdf('/membership/questions/pdf', 'koblich-chronicles-qa.pdf'),

  ask: async (input: {
    question: string
    keepPrivate: boolean
  }): Promise<MemberQuestion> => (await apiClient.post('/membership/questions', input)).data.question,

  /** Open to anyone: signed-in accounts and visitors (recognised by their browser ID) alike */
  sessionInterest: async (visitor: string): Promise<SessionInterestResponse> =>
    (await apiClient.get('/membership/session-interest', { params: { visitor } })).data,

  answerSessionInterest: async (
    answer: SessionInterestAnswer & { visitor: string; source: SurveySource },
  ): Promise<SessionInterestAnswer> =>
    (await apiClient.post('/membership/session-interest', answer)).data.mine,

  sessions: async (): Promise<{ isMember: boolean; sessions: SessionRequest[] }> =>
    (await apiClient.get('/membership/sessions')).data,

  requestSession: async (input: { topic: string; availability: string }): Promise<SessionRequest> =>
    (await apiClient.post('/membership/sessions', input)).data.session,

  withdrawSession: async (id: number): Promise<SessionRequest> =>
    (await apiClient.post(`/membership/sessions/${id}/cancel`)).data.session,

  paySession: async (id: number): Promise<string> =>
    (await apiClient.post(`/membership/sessions/${id}/pay`)).data.approveUrl,

  /** Call off a paid session before it takes place — full refund follows */
  withdrawPaidSession: async (id: number): Promise<SessionRequest> =>
    (await apiClient.post(`/membership/sessions/${id}/withdraw`)).data.session,

  captureSession: async (id: number): Promise<SessionRequest> =>
    (await apiClient.post(`/membership/sessions/${id}/capture`)).data.session,
}

export function formatPrice(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${amount} ${currency}`
  }
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

const NUMBER_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six']

/** 7 → "a week", 14 → "two weeks", 10 → "10 days" */
const daysInWords = (days: number): string => {
  if (days % 7 !== 0) return days === 1 ? 'a day' : `${days} days`
  const weeks = days / 7
  return weeks === 1 ? 'a week' : `${NUMBER_WORDS[weeks] ?? weeks} weeks`
}

/**
 * How long an answer in the Q&A takes: "usually within a week, two weeks at the latest".
 * There is no fixed Q&A day — it depends on how many questions come in.
 */
export const answerTimeLabel = (answerWithinDays: number): string =>
  answerWithinDays > 7
    ? `usually within a week, ${daysInWords(answerWithinDays)} at the latest`
    : `within ${daysInWords(answerWithinDays)}`

/** "$250 for 60 minutes" — empty while no price is announced */
export function sessionPriceLabel(config: Pick<MembershipConfig, 'currency' | 'oneOnOne'>): string {
  const { price, durationMinutes } = config.oneOnOne
  if (price === null) return ''
  const amount = price > 0 ? formatPrice(price, config.currency) : 'No charge'
  return `${amount} for ${durationMinutes} minutes`
}
