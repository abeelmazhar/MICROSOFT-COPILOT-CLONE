import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useChatCompletion } from '../hooks/api/useChatCompletion'
import { loadSessions, saveSessions } from '../utils/storage'
import type { ChatMessage, ChatSession } from '../types/chat'
import { toast } from 'react-toastify'

type TaskTemplate = 'general' | 'summarize' | 'email' | 'code'

const TEMPLATES: { id: TaskTemplate; label: string; helper: string }[] = [
  {
    id: 'general',
    label: 'Ask anything',
    helper: 'Brainstorm ideas, get explanations, or ask general questions.',
  },
  {
    id: 'summarize',
    label: 'Summarize text',
    helper: 'Paste an article, email, or document to get a concise summary.',
  },
  {
    id: 'email',
    label: 'Write an email',
    helper: 'Describe who you are writing to and what you want to say.',
  },
  {
    id: 'code',
    label: 'Code help',
    helper: 'Ask for code examples, debugging tips, or refactoring help.',
  },
]

const EXAMPLE_PROMPTS = [
  'Summarize this article into 3 bullet points.',
  'Write a friendly follow-up email to a recruiter.',
  'Explain React Query in simple terms with a short example.',
  'Help me debug this error message in my React app.',
]

function createEmptySession(): ChatSession {
  const now = new Date().toISOString()
  return {
    id: `session-${now}`,
    title: 'New conversation',
    createdAt: now,
    updatedAt: now,
    messages: [],
  }
}

export const ChatShell: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const fromStorage = loadSessions()
    return fromStorage.length > 0 ? fromStorage : [createEmptySession()]
  })
  const [currentSessionId, setCurrentSessionId] = useState<string>(
    () => loadSessions()[0]?.id ?? sessions[0].id,
  )
  const [input, setInput] = useState('')
  const [activeTemplate, setActiveTemplate] = useState<TaskTemplate>('general')

  const { mutateAsync: completeChat, isPending } = useChatCompletion()

  const currentSession = useMemo(
    () => sessions.find((s) => s.id === currentSessionId) ?? sessions[0],
    [sessions, currentSessionId],
  )

  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [currentSession?.messages.length])

  useEffect(() => {
    saveSessions(sessions)
  }, [sessions])

  const handleNewSession = () => {
    const next = createEmptySession()
    setSessions((prev) => [next, ...prev])
    setCurrentSessionId(next.id)
  }

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id)
      if (filtered.length === 0) {
        const empty = createEmptySession()
        setCurrentSessionId(empty.id)
        return [empty]
      }
      if (id === currentSessionId) {
        setCurrentSessionId(filtered[0].id)
      }
      return filtered
    })
  }

  const upsertSession = (updated: ChatSession) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s)),
    )
  }

  const handleSend = async (promptOverride?: string) => {
    const trimmed = (promptOverride ?? input).trim()
    if (!trimmed) return

    if (!currentSession) return

    const now = new Date().toISOString()
    const userMessage: ChatMessage = {
      id: `msg-${now}-user`,
      role: 'user',
      content: trimmed,
      createdAt: now,
    }

    const updatedSession: ChatSession = {
      ...currentSession,
      title:
        currentSession.messages.length === 0
          ? trimmed.slice(0, 60) || 'New conversation'
          : currentSession.title,
      updatedAt: now,
      messages: [...currentSession.messages, userMessage],
    }

    upsertSession(updatedSession)
    setInput('')

    try {
      const result = await completeChat({
        prompt: trimmed,
        taskType: activeTemplate,
      })

      const assistantMessage: ChatMessage = {
        id: `msg-${new Date().toISOString()}-assistant`,
        role: 'assistant',
        content: result.text,
        createdAt: new Date().toISOString(),
      }

      upsertSession({
        ...updatedSession,
        updatedAt: assistantMessage.createdAt,
        messages: [...updatedSession.messages, assistantMessage],
      })
    } catch (error: any) {
      toast.error(
        error?.message ??
          'Something went wrong while talking to the AI. Please try again.',
      )
    }
  }

  const handleSaveToggle = (messageId: string) => {
    if (!currentSession) return
    const updated: ChatSession = {
      ...currentSession,
      messages: currentSession.messages.map((m) =>
        m.id === messageId ? { ...m, isSaved: !m.isSaved } : m,
      ),
      updatedAt: new Date().toISOString(),
    }
    upsertSession(updated)
  }

  const handleDeleteMessage = (messageId: string) => {
    if (!currentSession) return
    const updated: ChatSession = {
      ...currentSession,
      messages: currentSession.messages.filter((m) => m.id !== messageId),
      updatedAt: new Date().toISOString(),
    }
    upsertSession(updated)
  }

  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      toast.success('Copied to clipboard')
    } catch {
      toast.error('Could not copy to clipboard')
    }
  }

  const savedMessages =
    currentSession?.messages.filter((m) => m.isSaved && m.role === 'assistant') ??
    []

  return (
    <div className="flex h-[580px] flex-col md:h-[640px] md:flex-row">
      {/* Sidebar: history + saved */}
      <aside className="hidden w-full max-w-xs flex-col border-b border-slate-800/70 bg-slate-950/80 p-4 text-xs text-slate-200 md:flex md:border-b-0 md:border-r">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Sessions
            </p>
          </div>
          <button
            onClick={handleNewSession}
            className="btn-ghost text-[11px] px-2 py-1"
          >
            + New
          </button>
        </div>

        <div className="mb-4 space-y-1 overflow-y-auto pr-1">
          {sessions.map((session) => (
            <button
              key={session.id}
              onClick={() => setCurrentSessionId(session.id)}
              className={`group flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] transition ${
                session.id === currentSessionId
                  ? 'bg-slate-800/80 text-slate-50'
                  : 'text-slate-300 hover:bg-slate-900/70'
              }`}
            >
              <span className="line-clamp-1 flex-1">
                {session.title || 'New conversation'}
              </span>
              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDeleteSession(session.id)
                  }}
                  className="ml-2 hidden rounded-md px-1 text-[10px] text-slate-400 hover:bg-slate-700/80 hover:text-slate-100 group-hover:inline-flex"
                >
                  ✕
                </button>
              )}
            </button>
          ))}
        </div>

        <div className="mt-auto border-t border-slate-800/80 pt-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Saved replies
          </p>
          <div className="space-y-1 overflow-y-auto pr-1 text-[11px]">
            {savedMessages.length === 0 && (
              <p className="text-slate-500">
                Save your favorite answers to reuse them later.
              </p>
            )}
            {savedMessages.map((m) => (
              <button
                key={m.id}
                onClick={() => setInput(m.content)}
                className="block w-full rounded-lg bg-slate-900/70 px-2 py-1.5 text-left text-slate-200 hover:bg-slate-800/80"
              >
                <span className="line-clamp-2">{m.content}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main chat column */}
      <div className="flex flex-1 flex-col">
        {/* Templates / suggestions */}
        <div className="border-b border-slate-800/70 bg-slate-950/60 px-4 py-3 text-xs text-slate-300">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                onClick={() => setActiveTemplate(template.id)}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                  activeTemplate === template.id
                    ? 'border-brand-accent bg-brand-accent/20 text-brand-accent-soft'
                    : 'border-slate-700/70 bg-slate-900/60 text-slate-200 hover:border-slate-500'
                }`}
              >
                {template.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-400">
            {
              TEMPLATES.find((t) => t.id === activeTemplate)?.helper ??
              'Start typing below or pick an example prompt.'
            }
          </p>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-950/40 px-4 py-4 text-sm">
          {currentSession?.messages.length === 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {EXAMPLE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="glass-panel flex h-full flex-col items-start rounded-xl p-3 text-left text-xs text-slate-200 transition hover:border-slate-600 hover:bg-slate-900/70"
                >
                  <span className="mb-1 inline-flex items-center rounded-full bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300">
                    Example
                  </span>
                  <span className="line-clamp-3">{prompt}</span>
                </button>
              ))}
            </div>
          )}

          {currentSession?.messages.map((message) => (
            <div
              key={message.id}
              className={`group flex gap-3 ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {message.role === 'assistant' && (
                <div className="mt-1 h-7 w-7 rounded-full bg-gradient-to-br from-brand-accent to-sky-500 text-xs font-semibold text-white shadow-md">
                  <div className="flex h-full items-center justify-center">
                    AI
                  </div>
                </div>
              )}

              <div
                className={`max-w-full rounded-2xl px-3 py-2 text-sm shadow-sm md:max-w-[72%] ${
                  message.role === 'user'
                    ? 'bg-brand-accent/80 text-white'
                    : 'bg-slate-800/80 text-slate-50'
                }`}
              >
                <p className="whitespace-pre-wrap text-[13px]">
                  {message.content}
                </p>
                <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-300/80">
                  {message.role === 'assistant' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSaveToggle(message.id)}
                        className="hidden rounded px-1 py-0.5 hover:bg-slate-700/70 group-hover:inline-flex"
                      >
                        {message.isSaved ? '★ Saved' : '☆ Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(message.content)}
                        className="hidden rounded px-1 py-0.5 hover:bg-slate-700/70 group-hover:inline-flex"
                      >
                        Copy
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteMessage(message.id)}
                    className="hidden rounded px-1 py-0.5 hover:bg-slate-700/70 group-hover:inline-flex"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {message.role === 'user' && (
                <div className="mt-1 h-7 w-7 rounded-full bg-slate-700 text-xs font-semibold text-white shadow-md">
                  <div className="flex h-full items-center justify-center">
                    You
                  </div>
                </div>
              )}
            </div>
          ))}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="border-t border-slate-800/70 bg-slate-950/80 px-4 py-3">
          <form
            className="flex flex-col gap-2 md:flex-row md:items-end"
            onSubmit={(e) => {
              e.preventDefault()
              if (!isPending) {
                handleSend()
              }
            }}
          >
            <div className="flex-1">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything, or describe a task you’d like help with..."
                className="w-full resize-none rounded-xl border border-slate-700/70 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 outline-none ring-brand-accent/40 placeholder:text-slate-500 focus:border-brand-accent focus:ring-1"
              />
            </div>
            <div className="flex items-center justify-between gap-2 md:flex-col md:items-end">
              <button
                type="submit"
                disabled={isPending || !input.trim()}
                className="btn-primary min-w-[90px] px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isPending ? 'Thinking…' : 'Send'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}


