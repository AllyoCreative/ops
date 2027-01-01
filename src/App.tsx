import React, { useEffect, useRef, useState } from 'react'
import { BrowserRouter, useSearchParams } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  CheckSquare,
  ChevronUp,
  DollarSign,
  FolderKanban,
  Home,
  LogOut,
  MessageSquare,
  Package,
  Palette,
  RotateCcw,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider, useToast } from './context/ToastContext'
import { GoogleSignInButton } from './components/GoogleSignInButton'
import AllyoDashboard from './modules/dashboard/components/AllyoDashboard'
import { ALLYO_CATEGORY_LABELS, isEarningsEligibleUser } from './modules/dashboard/components/allyo/allyoUserPresentation'
import { AllyoUserAccountModal, type AccountModalTab } from './modules/dashboard/components/allyo/AllyoUserAccountModal'
import type { AllyoUserCategory } from './services/allyoService'
import { allyoService } from './services/allyoService'
import api from './services/api'
import type { Organization } from './types'

const ALLYO_ORG: Organization = {
  id: 'allyo-ops',
  name: 'Allyo Creative',
  slug: 'allyo',
  memberRole: 'ADMIN',
}

function OpsLoginScreen() {
  const { googleClientId, loginWithPassword, loginWithGoogle } = useAuth()
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [info, setInfo] = useState<string | null>(null)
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

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || busy) return
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      const res = await api.post('/auth/password-reset/request', { email: email.trim().toLowerCase() })
      setInfo(res.data?.debugCode ? `Código (dev): ${res.data.debugCode}` : 'Código de 6 dígitos enviado para o seu e-mail.')
      setMode('reset')
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Não foi possível enviar o código.')
    } finally {
      setBusy(false)
    }
  }

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || resetCode.trim().length !== 6 || newPassword.length < 8 || busy) return
    setBusy(true)
    setError(null)
    try {
      const res = await api.post('/auth/password-reset/confirm', {
        email: email.trim().toLowerCase(),
        code: resetCode.trim(),
        newPassword,
      })
      if (res.data?.token) {
        window.localStorage.setItem('allyo_ops_token', res.data.token)
        window.location.reload()
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Código inválido ou expirado.')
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

        {mode === 'login' && (
          <>
            <GoogleSignInButton
              clientId={googleClientId}
              text="continue_with"
              disabled={busy}
              onCredential={(cred) => void handleGoogleCredential(cred)}
            />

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
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-zinc-700">Senha</label>
                  <button
                    type="button"
                    onClick={() => { setError(null); setInfo(null); setMode('forgot') }}
                    className="text-xs text-zinc-500 underline hover:text-zinc-900"
                  >
                    Esqueci minha senha
                  </button>
                </div>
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
            </form>
          </>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleRequestReset} className="space-y-3.5">
            <p className="text-xs text-zinc-600">Informe seu e-mail para receber um código de 6 dígitos e redefinir sua senha.</p>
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
              disabled={busy || !email.trim()}
              className="w-full h-10 rounded-full bg-[#1c3d32] text-white text-sm font-medium hover:bg-[#152f26] disabled:opacity-50"
            >
              {busy ? 'Enviando...' : 'Enviar código'}
            </button>
            <button
              type="button"
              onClick={() => { setError(null); setMode('login') }}
              className="w-full text-xs text-zinc-500 underline hover:text-zinc-900"
            >
              Voltar ao login
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleConfirmReset} className="space-y-3.5">
            {info && <p className="text-xs text-emerald-700 font-medium">{info}</p>}
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">Código de 6 dígitos</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:outline-none focus:border-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">Nova senha (mín. 8 caracteres)</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Digite a nova senha"
                className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:outline-none focus:border-zinc-900"
              />
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={busy || resetCode.trim().length !== 6 || newPassword.length < 8}
              className="w-full h-10 rounded-full bg-[#1c3d32] text-white text-sm font-medium hover:bg-[#152f26] disabled:opacity-50"
            >
              {busy ? 'Salvando...' : 'Redefinir senha e entrar'}
            </button>
            <button
              type="button"
              onClick={() => { setError(null); setMode('forgot') }}
              className="w-full text-xs text-zinc-500 underline hover:text-zinc-900"
            >
              Reenviar código
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

function OpsShell() {
  const { user, loading, logout, impersonation, endImpersonation } = useAuth()
  const { addToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [internalLockActive, setInternalLockActive] = useState<boolean>(true)
  const [lockingInternal, setLockingInternal] = useState(false)
  const [activeView, setActiveView] = useState<string>(() => {
    const fromQuery = new URLSearchParams(window.location.search).get('view')
    const fromHash = window.location.hash.replace(/^#/, '')
    return fromQuery || fromHash || 'overview'
  })
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [accountModalTab, setAccountModalTab] = useState<AccountModalTab>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!userMenuOpen) return
    const onOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false)
    }
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') setUserMenuOpen(false) }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onEsc)
    }
  }, [userMenuOpen])

  useEffect(() => {
    if (!user) return
    allyoService
      .getPermissions()
      .then((perms: any) => {
        if (typeof perms?.internalLockActive === 'boolean') {
          setInternalLockActive(perms.internalLockActive)
        }
      })
      .catch(() => {})
  }, [user])

  useEffect(() => {
    const viewParam = searchParams.get('view')
    if (viewParam && viewParam !== activeView) {
      setActiveView(viewParam)
    }
  }, [activeView, searchParams])

  useEffect(() => {
    const handleNavigate = (event: Event) => {
      const detail = (event as CustomEvent<{ view?: string; taskId?: string }>).detail
      if (detail?.view) {
        setActiveView(detail.view)
        const next = new URLSearchParams(searchParams)
        next.set('view', detail.view)
        if (detail.taskId) next.set('taskId', detail.taskId)
        setSearchParams(next)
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
  }, [searchParams, setSearchParams])

  const selectView = (view: string) => {
    setActiveView(view)
    setSearchParams({ view })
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
  const canViewEarnings = isEarningsEligibleUser(user)

  const navPrimary = [
    { id: 'overview', label: 'Visão Geral', icon: Home },
    { id: 'inbox', label: 'Inbox', icon: MessageSquare },
    { id: 'tasks', label: 'Tarefas', icon: CheckSquare },
    { id: 'creative-panel', label: 'Painel Criativo', icon: Palette },
    { id: 'clients', label: 'Meus Clientes', icon: Briefcase },
    { id: 'metrics', label: 'Métricas', icon: BarChart3 },
    ...(canViewEarnings ? [{ id: 'earnings', label: 'Ganhos', icon: DollarSign }] : []),
    { id: 'playbook', label: 'Playbook', icon: BookOpen },
  ]

  const navManagement = [
    { id: 'management-projects', label: 'Projetos', icon: FolderKanban },
    { id: 'management-clients', label: 'Clientes', icon: Building2 },
    { id: 'management-users', label: 'Usuários', icon: Users },
    { id: 'management-catalog', label: 'Produtos', icon: Package },
    { id: 'management-earnings', label: 'Remuneração', icon: DollarSign },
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

        <div className="border-t border-zinc-200 p-3 space-y-2.5">
          {isAdmin && !internalLockActive && (
            <button
              type="button"
              disabled={lockingInternal}
              onClick={async () => {
                setLockingInternal(true)
                try {
                  await allyoService.bootstrapInternalWorkspace()
                  setInternalLockActive(true)
                  addToast({
                    type: 'success',
                    title: 'Trava interna ativada',
                    message: 'Somente este workspace interno pode acessar o Allyo Ops.',
                  })
                } catch {
                  addToast({ type: 'error', title: 'Não foi possível ativar a trava interna.' })
                } finally {
                  setLockingInternal(false)
                }
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-200 disabled:opacity-50"
            >
              <ShieldCheck size={13} />
              {lockingInternal ? 'Ativando...' : 'Ativar trava interna'}
            </button>
          )}
          <div ref={userMenuRef} className="relative">
            {userMenuOpen && (
              <div className="absolute bottom-[calc(100%+8px)] left-0 right-0 z-50 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-[0_14px_36px_rgba(13,30,29,0.14)]">
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); setAccountModalTab('preferences') }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-zinc-800 transition hover:bg-zinc-100"
                >
                  <Settings size={15} className="text-[#739044]" />
                  <span>Preferências</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); setAccountModalTab('profile') }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-zinc-800 transition hover:bg-zinc-100"
                >
                  <UserRound size={15} className="text-[#739044]" />
                  <span>Meu perfil</span>
                </button>
                {impersonation && (
                  <button
                    type="button"
                    onClick={() => { setUserMenuOpen(false); endImpersonation() }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-amber-800 transition hover:bg-amber-50"
                  >
                    <RotateCcw size={15} className="text-amber-600" />
                    <span className="truncate">Sair da personificação</span>
                  </button>
                )}
                <div className="my-1 h-px bg-zinc-100" />
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); logout() }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-zinc-800 transition hover:bg-red-50 hover:text-red-700"
                >
                  <LogOut size={15} className="text-zinc-500" />
                  <span>Logout</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className="flex w-full items-center justify-between gap-2.5 rounded-xl px-1.5 py-1.5 text-left transition hover:bg-zinc-200/70"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0d1e1d] text-[11px] font-bold text-[#d7e7b1]">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
                  ) : (
                    user.avatarInitials || user.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-zinc-900">{user.name}</p>
                  <p className="truncate text-[11px] text-zinc-500">
                    {user.jobTitle?.trim() || (user.category && ALLYO_CATEGORY_LABELS[user.category as AllyoUserCategory]) || user.role}
                  </p>
                </div>
              </div>
              <ChevronUp
                size={15}
                className={`shrink-0 text-zinc-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>
      </aside>

      <AllyoUserAccountModal tab={accountModalTab} onClose={() => setAccountModalTab(null)} />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {impersonation && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-950">
            <span>
              Modo personificação: visualizando o Ops como <strong>{impersonation.targetName}</strong>
              {impersonation.targetRole ? ` (${impersonation.targetRole})` : ''}.
            </span>
            <button
              type="button"
              onClick={endImpersonation}
              className="rounded-full bg-[#131f15] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#253829]"
            >
              Voltar para {impersonation.actorName}
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-hidden">
          <AllyoDashboard activeView={activeView} organization={ALLYO_ORG} user={user} />
        </div>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <OpsShell />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
