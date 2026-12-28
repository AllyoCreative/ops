import React, { useEffect, useState } from 'react'
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  CheckSquare,
  DollarSign,
  FolderKanban,
  Home,
  LogOut,
  Package,
  Palette,
  Users,
} from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { GoogleSignInButton } from './components/GoogleSignInButton'
import AllyoDashboard from './modules/dashboard/components/AllyoDashboard'
import type { Organization } from './types'

const ALLYO_ORG: Organization = {
  id: 'allyo-ops',
  name: 'Allyo Creative',
  slug: 'allyo',
  memberRole: 'ADMIN',
}

function OpsLoginScreen() {
  const { googleClientId, loginWithPassword, loginWithGoogle, sendOtp, verifyOtp } = useAuth()
  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [debugCode, setDebugCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password || busy) return
    setBusy(true)
    setError(null)
    try {
      await loginWithPassword(email, password)
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'E-mail ou senha incorretos.')
    } finally {
      setBusy(false)
    }
  }

  const handleGoogleCredential = async (credential: string) => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await loginWithGoogle(credential)
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Não foi possível entrar com o Google.')
    } finally {
      setBusy(false)
    }
  }

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || busy) return
    setBusy(true)
    setError(null)
    try {
      const res = await sendOtp(email)
      if (res.debugCode) setDebugCode(res.debugCode)
      setOtpSent(true)
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Erro ao enviar código.')
    } finally {
      setBusy(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (code.trim().length !== 6 || busy) return
    setBusy(true)
    setError(null)
    try {
      await verifyOtp(email, code)
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Código inválido ou acesso não autorizado.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <img src="/brands/allyo.svg" alt="Allyo" className="h-9 w-9 rounded-lg" />
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 leading-tight">Allyo Ops</h1>
            <p className="text-xs text-zinc-500">Painel Operacional Interno</p>
          </div>
        </div>

        <GoogleSignInButton
          clientId={googleClientId}
          text="continue_with"
          disabled={busy}
          onCredential={(cred) => void handleGoogleCredential(cred)}
        />

        <div className="relative my-5 flex items-center justify-center">
          <span className="w-full border-t border-zinc-200" />
          <span className="bg-white px-2.5 text-[11px] text-zinc-400">ou</span>
          <span className="w-full border-t border-zinc-200" />
        </div>

        {mode === 'password' ? (
          <form onSubmit={handlePasswordLogin} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">E-mail operacional</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@allyo.com.br"
                autoComplete="email"
                className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:outline-none focus:border-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">Senha</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:outline-none focus:border-zinc-900"
              />
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={busy || !email.trim() || !password}
              className="w-full h-10 rounded-full bg-[#1c3d32] text-white text-sm font-medium hover:bg-[#152f26] disabled:opacity-50"
            >
              {busy ? 'Entrando...' : 'Entrar'}
            </button>
            <button
              type="button"
              onClick={() => { setMode('otp'); setOtpSent(false); setError(null) }}
              className="w-full text-xs text-zinc-500 hover:text-zinc-900 pt-1"
            >
              Entrar com código por e-mail (OTP)
            </button>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">E-mail operacional</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@allyo.com.br"
                className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:outline-none focus:border-zinc-900"
              />
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full h-10 rounded-full bg-[#1c3d32] text-white text-sm font-medium hover:bg-[#152f26] disabled:opacity-50"
            >
              {busy ? 'Enviando código...' : 'Enviar código OTP'}
            </button>
            <button
              type="button"
              onClick={() => { setMode('password'); setError(null) }}
              className="w-full text-xs text-zinc-500 hover:text-zinc-900 pt-1"
            >
              Voltar para e-mail e senha
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3.5">
            <p className="text-xs text-zinc-600">
              Enviamos um código de 6 dígitos para <strong>{email}</strong>.
            </p>
            {debugCode && (
              <p className="text-xs rounded-md bg-emerald-50 text-emerald-800 px-3 py-1.5">
                Código dev: <strong>{debugCode}</strong>
              </p>
            )}
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">Código OTP</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-center tracking-[0.35em] text-base font-semibold focus:outline-none focus:border-zinc-900"
              />
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={busy || code.length !== 6}
              className="w-full h-10 rounded-full bg-[#1c3d32] text-white text-sm font-medium hover:bg-[#152f26] disabled:opacity-50"
            >
              {busy ? 'Verificando...' : 'Entrar no painel'}
            </button>
            <button
              type="button"
              onClick={() => { setOtpSent(false); setCode(''); setError(null) }}
              className="w-full text-xs text-zinc-500 hover:text-zinc-900"
            >
              Usar outro e-mail
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

function OpsShell() {
  const { user, loading, logout } = useAuth()
  const [activeView, setActiveView] = useState<string>(() => {
    const hash = window.location.hash.replace(/^#/, '')
    return hash || 'overview'
  })

  useEffect(() => {
    const handleNavigate = (event: Event) => {
      const detail = (event as CustomEvent<{ view?: string }>).detail
      if (detail?.view) {
        setActiveView(detail.view)
        window.location.hash = detail.view
      }
    }
    const handleHash = () => {
      const hash = window.location.hash.replace(/^#/, '')
      if (hash) setActiveView(hash)
    }
    window.addEventListener('allyo:navigate', handleNavigate)
    window.addEventListener('hashchange', handleHash)
    return () => {
      window.removeEventListener('allyo:navigate', handleNavigate)
      window.removeEventListener('hashchange', handleHash)
    }
  }, [])

  const selectView = (view: string) => {
    setActiveView(view)
    window.location.hash = view
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-zinc-500">
        Carregando Allyo Ops...
      </div>
    )
  }

  if (!user) return <OpsLoginScreen />

  const isAdmin = ['ADMIN', 'OWNER', 'SUPER_ADMIN'].includes(String(user.role || '').toUpperCase())

  const navPrimary = [
    { id: 'overview', label: 'Visão Geral', icon: Home },
    { id: 'tasks', label: 'Tarefas', icon: CheckSquare },
    { id: 'creative-panel', label: 'Painel Criativo', icon: Palette },
    { id: 'clients', label: 'Meus Clientes', icon: Briefcase },
    { id: 'metrics', label: 'Métricas', icon: BarChart3 },
    { id: 'earnings', label: 'Ganhos', icon: DollarSign },
    { id: 'playbook', label: 'Playbook', icon: BookOpen },
  ]

  const navManagement = [
    { id: 'management-projects', label: 'Projetos', icon: FolderKanban },
    { id: 'management-clients', label: 'Clientes', icon: Building2 },
    { id: 'management-users', label: 'Usuários', icon: Users },
    { id: 'management-catalog', label: 'Produtos', icon: Package },
  ]

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white text-zinc-900">
      <aside className="flex w-60 shrink-0 flex-col border-r border-zinc-200 bg-[#f8f9f8]">
        <div className="flex items-center gap-2.5 border-b border-zinc-200 px-4 py-3.5">
          <img src="/brands/allyo.svg" alt="Allyo" className="h-7 w-7 rounded-md" />
          <div className="min-w-0">
            <strong className="block text-sm font-semibold leading-tight text-zinc-900">Allyo Ops</strong>
            <span className="block text-[11px] text-zinc-500">ops.allyo.com.br</span>
          </div>
        </div>

        <nav className="custom-scrollbar flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div className="space-y-0.5">
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Operação
            </p>
            {navPrimary.map((item) => {
              const Icon = item.icon
              const active = activeView === item.id || (item.id === 'playbook' && activeView.startsWith('playbook-'))
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectView(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${
                    active ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900'
                  }`}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>

          {isAdmin && (
            <div className="space-y-0.5">
              <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Gestão
              </p>
              {navManagement.map((item) => {
                const Icon = item.icon
                const active = activeView === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectView(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${
                      active ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900'
                    }`}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          )}
        </nav>

        <div className="border-t border-zinc-200 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-zinc-900">{user.name}</p>
              <p className="truncate text-[11px] text-zinc-500">{user.role}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sair"
              className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-hidden">
        <AllyoDashboard activeView={activeView} organization={ALLYO_ORG} user={user} />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <OpsShell />
      </AuthProvider>
    </ToastProvider>
  )
}
