'use client'

import { useCallback, useEffect, useState } from 'react'

import { useAuth } from '@/providers/auth-provider'

import { membershipApi, type MembershipConfig, type MembershipSummary } from './api'

// The config is the same for everybody and is needed by the sidebar, the notices
// and every membership page — fetch it once per page load and share it.
let configPromise: Promise<MembershipConfig> | null = null
const loadConfig = (): Promise<MembershipConfig> => {
  if (!configPromise) {
    configPromise = membershipApi.config().catch((error) => {
      configPromise = null
      throw error
    })
  }
  return configPromise
}

export function useMembershipConfig(): { config: MembershipConfig | null; loading: boolean } {
  const [config, setConfig] = useState<MembershipConfig | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    loadConfig()
      .then((value) => active && setConfig(value))
      .catch(() => undefined)
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  return { config, loading }
}

/**
 * Is the membership visible to this visitor? Live for everyone once switched on in
 * the admin; before that only admins see it, so it can be previewed on the real site.
 */
export function useMembershipVisible(): { visible: boolean; preview: boolean; loading: boolean } {
  const { config, loading } = useMembershipConfig()
  const { user, loading: authLoading } = useAuth()
  const isAdmin = Boolean(user?.roles?.includes('admin'))
  const live = Boolean(config?.enabled)
  return {
    visible: live || isAdmin,
    preview: !live && isAdmin,
    loading: loading || authLoading,
  }
}

export function useMembership(): {
  membership: MembershipSummary | null
  loading: boolean
  refresh: () => Promise<void>
  setMembership: (membership: MembershipSummary) => void
} {
  const { user, loading: authLoading } = useAuth()
  const [membership, setMembership] = useState<MembershipSummary | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!user) {
      setMembership(null)
      return
    }
    try {
      setMembership(await membershipApi.me())
    } catch {
      setMembership(null)
    }
  }, [user])

  useEffect(() => {
    if (authLoading) return
    let active = true
    setLoading(true)
    refresh().finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [authLoading, refresh])

  return { membership, loading: loading || authLoading, refresh, setMembership }
}
