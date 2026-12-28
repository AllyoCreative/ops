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

  if (!clientId) return null

  return (
    <div style={{ width: '100%' }}>
      <div
        ref={containerRef}
        style={{ width: '100%', minHeight: 40, opacity: disabled ? 0.5 : 1, pointerEvents: disabled ? 'none' : 'auto' }}
      />
      <div className="relative my-5 flex items-center justify-center">
        <span className="w-full border-t border-zinc-200" />
        <span className="bg-white px-2.5 text-[11px] text-zinc-400">ou</span>
        <span className="w-full border-t border-zinc-200" />
      </div>
    </div>
  )
}
