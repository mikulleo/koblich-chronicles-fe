/**
 * The 1-on-1 survey is open to visitors without an account. Their browser keeps a random
 * ID so each answers only once (and can change the answer), and remembers whether the
 * Trades-page prompt was answered or put away, so it is not shown again.
 */

const VISITOR_KEY = 'kc-visitor-id'
const PROMPT_KEY = 'kc-one-on-one-survey'
/** "Not now" hides the prompt for this long */
const DISMISS_FOR_MS = 30 * 24 * 60 * 60 * 1000

let fallbackId: string | null = null

const randomId = (): string => {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  } catch {
    // fall through
  }
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`
}

/** This browser's survey ID; without storage it lasts until the page is reloaded. */
export function surveyVisitorId(): string {
  try {
    const stored = window.localStorage.getItem(VISITOR_KEY)
    if (stored) return stored
    const created = randomId()
    window.localStorage.setItem(VISITOR_KEY, created)
    return created
  } catch {
    fallbackId ??= randomId()
    return fallbackId
  }
}

/** Should the Trades-page prompt stay hidden in this browser? */
export function surveyPromptHidden(): boolean {
  try {
    const value = window.localStorage.getItem(PROMPT_KEY)
    if (!value) return false
    if (value === 'answered') return true
    const dismissedAt = Number(value.replace('dismissed:', ''))
    return Number.isFinite(dismissedAt) && Date.now() - dismissedAt < DISMISS_FOR_MS
  } catch {
    return false
  }
}

export function rememberSurveyPrompt(state: 'answered' | 'dismissed'): void {
  try {
    window.localStorage.setItem(PROMPT_KEY, state === 'answered' ? 'answered' : `dismissed:${Date.now()}`)
  } catch {
    // Not remembered: the prompt shows again next time
  }
}
