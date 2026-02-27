import type { ChatSession } from '../types/chat'

const SESSIONS_KEY = 'copilot_clone_sessions_v1'

export function loadSessions(): ChatSession[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ChatSession[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions))
  } catch {
    // ignore
  }
}


