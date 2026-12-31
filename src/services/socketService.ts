import { getBackendUrl, getOpsToken } from './api'
import { playNotificationSound } from '../utils/notificationSound'

const OPS_SOUND_EVENTS = new Set([
  'PROJECT_CREATED',
  'BRIEFING_SUBMITTED',
  'DESIGN_APPROVED',
  'REVIEW_COMMENT_ADDED',
  'ANNOTATION_ADDED',
  'NOTIFICATION_CREATED',
])

function shouldPlayOpsSound(parsed: any): boolean {
  const type = parsed?.type
  if (!type) return false
  if (OPS_SOUND_EVENTS.has(type)) return true
  if (type === 'MESSAGE_SENT') {
    const msg = parsed?.data?.message || parsed?.data
    return Boolean(msg?.mine === true)
  }
  if (type === 'INBOX_MESSAGE_SENT') {
    const msg = parsed?.data
    const role = String(msg?.authorRole || '').toLowerCase()
    if (msg?.isTeam === true) return false
    return role.includes('cliente') || role === ''
  }
  return false
}

type Listener = (payload: any) => void

class OpsSocketService {
  private ws: WebSocket | null = null
  private listeners = new Map<string, Set<Listener>>()
  private reconnectTimer: number | null = null
  private manualClose = false

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return
    }
    const token = getOpsToken()
    if (!token) return
    this.manualClose = false

    const base = getBackendUrl().replace(/^http/, 'ws').replace(/\/api\/?$/, '/ws')
    const url = `${base}?token=${encodeURIComponent(token)}`

    try {
      this.ws = new WebSocket(url)
      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data)
          const type = parsed?.type
          if (shouldPlayOpsSound(parsed)) {
            playNotificationSound()
          }
          if (type) {
            this.listeners.get(type)?.forEach((fn) => fn(parsed))
            this.listeners.get('allyo:event')?.forEach((fn) => fn(parsed))
          }
          this.listeners.get('*')?.forEach((fn) => fn(parsed))
        } catch {
          // ignore
        }
      }
      this.ws.onclose = () => {
        this.ws = null
        if (!this.manualClose && !this.reconnectTimer && getOpsToken()) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null
            this.connect()
          }, 4000)
        }
      }
    } catch {
      // ignore offline
    }
  }

  disconnect() {
    this.manualClose = true
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws) {
      this.ws.onclose = null
      this.ws.close()
      this.ws = null
    }
  }

  on(event: string, listener: Listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set())
    this.listeners.get(event)!.add(listener)
  }

  off(event: string, listener?: Listener) {
    if (!listener) {
      this.listeners.delete(event)
      return
    }
    this.listeners.get(event)?.delete(listener)
  }

  emit(_event: string, _payload?: any) {
    // No-op compat shim
  }
}

export const socketService = new OpsSocketService()
export default socketService
