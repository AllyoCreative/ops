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

interface AuthContextValue {
  user: OpsUser | null
  loading: boolean
  isAuthenticated: boolean
  googleClientId: string | null
  loginWithPassword: (email: string, password: string) => Promise<void>
  loginWithGoogle: (credential: string) => Promise<void>
  sendOtp: (email: string) => Promise<{ debugCode?: string }>
  verifyOtp: (email: string, code: string) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
  beginImpersonation: (token: string, user?: any, returnUrl?: string) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const ALLOWED_OPS_ROLES = new Set(['ADMIN', 'OPERATOR', 'CREATIVE_LEAD', 'OWNER', 'SUPER_ADMIN'])

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<OpsUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [googleClientId, setGoogleClientId] = useState<string | null>(
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || null,
  )

  useEffect(() => {
    api.get('/auth/providers').then(({ data }) => {
      if (data?.googleClientId) setGoogleClientId(data.googleClientId)
    }).catch(() => {})
  }, [])

  const logout = useCallback(() => {
    clearOpsToken()
    socketService.disconnect()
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

  const beginImpersonation = useCallback((token: string, targetUser?: any, _returnUrl?: string) => {
    if (token) setOpsToken(token)
    if (targetUser) setUser(targetUser as OpsUser)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        googleClientId,
        loginWithPassword,
        loginWithGoogle,
        sendOtp,
        verifyOtp,
        logout,
        refreshUser,
        beginImpersonation,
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
