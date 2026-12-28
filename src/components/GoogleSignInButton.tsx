import React, { useEffect, useRef } from 'react'

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: { client_id: string; callback: (response: { credential?: string }) => void }) => void
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
        }
      }
    }
  }
}

let gsiScriptPromise: Promise<void> | null = null

function loadGoogleIdentityScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (gsiScriptPromise) return gsiScriptPromise
  gsiScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]')
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Falha ao carregar Google Sign-In')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Falha ao carregar Google Sign-In'))
    document.head.appendChild(script)
  })
  return gsiScriptPromise
}

export function GoogleSignInButton({
  clientId,
  text = 'continue_with',
  onCredential,
  disabled,
}: {
  clientId: string | null
  text?: 'signin_with' | 'signup_with' | 'continue_with'
  onCredential: (credential: string) => void
  disabled?: boolean
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const callbackRef = useRef(onCredential)
  callbackRef.current = onCredential

  useEffect(() => {
    if (!clientId || !containerRef.current) return
    let active = true
    loadGoogleIdentityScript()
      .then(() => {
        if (!active || !containerRef.current || !window.google?.accounts?.id) return
        containerRef.current.innerHTML = ''
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp) => {
            if (resp.credential) callbackRef.current(resp.credential)
          },
        })
        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          locale: 'pt-BR',
          width: containerRef.current.offsetWidth || 320,
        })
      })
      .catch(() => {
        // ignore offline script failure
      })
    return () => {
      active = false
    }
  }, [clientId, text])

  if (!clientId) {
    return (
      <button
        type="button"
        disabled
        title="Configure GOOGLE_CLIENT_ID no servidor para ativar o login com Google"
        className="w-full h-10 rounded-full border border-zinc-200 bg-zinc-50 text-zinc-400 text-xs font-medium flex items-center justify-center gap-2 cursor-not-allowed"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#9ca3af" d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.38-1.41 4.05-5.27 4.05-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 3.92 14.69 3 12.17 3 7.1 3 3 7.1 3 12.28s4.1 9.28 9.17 9.28c5.29 0 8.8-3.72 8.8-8.96 0-.6-.06-1.06-.14-1.5z" />
        </svg>
        <span>Continuar com Google (configure GOOGLE_CLIENT_ID)</span>
      </button>
    )
  }

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', minHeight: 40, opacity: disabled ? 0.5 : 1, pointerEvents: disabled ? 'none' : 'auto' }}
    />
  )
}
