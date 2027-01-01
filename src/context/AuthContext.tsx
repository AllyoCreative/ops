import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api, { clearOpsToken, getOpsToken, setOpsToken } from '../services/api'
import { socketService } from '../services/socketService'

export interface OpsUser {
  id: string
  name: string
  email: string
  role: string
  category?: string | null
  avatarInitials?: string
  avatarColor?: string
  avatarUrl?: string | null
  jobTitle?: string | null
}

export interface OpsImpersonationState {
  actorName: string
  actorToken: string
  targetName: string
  targetRole?: string
  returnUrl?: string
}

const IMPERSONATION_KEY = 'allyo_ops_impersonation'

function readImpersonationState(): OpsImpersonationState | null {
  try {
    const raw =
      window.localStorage.getItem(IMPERSONATION_KEY) ||
      window.sessionStorage.getItem(IMPERSONATION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<OpsImpersonationState>
    if (!parsed.actorToken || !parsed.targetName) return null
    return parsed as OpsImpersonationState
  } catch {
    return null
  }
}

function clearImpersonationState() {
  try { window.localStorage.removeItem(IMPERSONATION_KEY) } catch {}
  try { window.sessionStorage.removeItem(IMPERSONATION_KEY) } catch {}
}

interface AuthContextValue {
  user: OpsUser | null
  loading: boolean
  isAuthenticated: boolean
  googleClientId: string | null
  impersonation: OpsImpersonationState | null
  loginWithPassword: (email: string, password: string) => Promise<void>
  loginWithGoogle: (credential: string) => Promise<void>
  sendOtp: (email: string) => Promise<{ debugCode?: string }>
  verifyOtp: (email: string, code: string) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
  beginImpersonation: (token: string, user?: any, returnUrl?: string) => void
  endImpersonation: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const ALLOWED_OPS_ROLES = new Set(['ADMIN', 'OPERATOR', 'CREATIVE_LEAD', 'OWNER', 'SUPER_ADMIN'])

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<OpsUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [impersonation, setImpersonation] = useState<OpsImpersonationState | null>(() => readImpersonationState())
  const [googleClientId, setGoogleClientId] = useState<string | null>(
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || null,
  )

  useEffect(() => {
    api.get('/auth/providers').then(({ data }) => {
      if (data?.googleClientId) setGoogleClientId(data.googleClientId)
    }).catch(() => {})
  }, [])

  const logout = useCallback(() => {
    clearImpersonationState()
    clearOpsToken()
    socketService.disconnect()
    setImpersonation(null)
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const token = getOpsToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get('/auth/me')
      const loaded = data?.user as OpsUser | undefined
      if (!loaded || !ALLOWED_OPS_ROLES.has(String(loaded.role || '').toUpperCase())) {
        clearOpsToken()
        setUser(null)
      } else {
        setUser(loaded)
        socketService.connect()
      }
    } catch {
      clearOpsToken()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshUser()
    return () => socketService.disconnect()
  }, [refreshUser])

  const loginWithPassword = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', {
      email: email.trim().toLowerCase(),
      password,
    })
    const loggedUser = data?.user as OpsUser | undefined
    if (!loggedUser || !ALLOWED_OPS_ROLES.has(String(loggedUser.role || '').toUpperCase())) {
      throw new Error('Acesso restrito ao time operacional da Allyo.')
    }
    if (data?.token) setOpsToken(data.token)
    setUser(loggedUser)
    socketService.connect()
  }

  const loginWithGoogle = async (credential: string) => {
    const { data } = await api.post('/auth/google', { credential, allowSignup: false })
    const loggedUser = data?.user as OpsUser | undefined
    if (!loggedUser || !ALLOWED_OPS_ROLES.has(String(loggedUser.role || '').toUpperCase())) {
      throw new Error('Acesso restrito ao time operacional da Allyo.')
    }
    if (data?.token) setOpsToken(data.token)
    setUser(loggedUser)
    socketService.connect()
  }

  const sendOtp = async (email: string) => {
    const { data } = await api.post('/auth/otp/send', { identity: email.trim().toLowerCase() })
    return { debugCode: data?.debugCode as string | undefined }
  }

  const verifyOtp = async (email: string, code: string) => {
    const { data } = await api.post('/auth/otp/verify', {
      identity: email.trim().toLowerCase(),
      code: code.trim(),
    })
    const loggedUser = data?.user as OpsUser | undefined
    if (!loggedUser || !ALLOWED_OPS_ROLES.has(String(loggedUser.role || '').toUpperCase())) {
      throw new Error('Acesso restrito ao time operacional da Allyo.')
    }
    if (data?.token) setOpsToken(data.token)
    setUser(loggedUser)
    socketService.connect()
  }

  const beginImpersonation = useCallback((token: string, targetUser?: any, returnUrl?: string) => {
    const existing = readImpersonationState()
    const currentToken = existing?.actorToken || getOpsToken()
    if (currentToken && token) {
      const nextState: OpsImpersonationState = {
        actorName: existing?.actorName || user?.name || 'Administrador',
        actorToken: currentToken,
        targetName: targetUser?.name || 'Usuário',
        targetRole: targetUser?.jobTitle || targetUser?.category || targetUser?.role || undefined,
        returnUrl: existing?.returnUrl || returnUrl || window.location.href,
      }
      try { window.localStorage.setItem(IMPERSONATION_KEY, JSON.stringify(nextState)) } catch {}
      setImpersonation(nextState)
    }
    if (token) setOpsToken(token)
    if (targetUser) setUser(targetUser as OpsUser)
  }, [user?.name])

  const endImpersonation = useCallback(() => {
    const saved = readImpersonationState()
    clearImpersonationState()
    setImpersonation(null)
    if (saved?.actorToken) {
      setOpsToken(saved.actorToken)
      window.location.assign(saved.returnUrl || '/?view=management-users')
    } else {
      clearOpsToken()
      setUser(null)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        googleClientId,
        impersonation,
        loginWithPassword,
        loginWithGoogle,
        sendOtp,
        verifyOtp,
        logout,
        refreshUser,
        beginImpersonation,
        endImpersonation,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
