import React from 'react'
import { ChatShell } from './ChatShell'

export const ChatPage: React.FC = () => {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-4 pb-8 pt-6 md:px-8 md:pt-10">
      {/* Hero / homepage intro */}
      <section className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/70 px-3 py-1 text-xs font-medium text-slate-300 backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Live AI assistant powered by a free API
        </div>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <h1 className="text-balance text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl lg:text-5xl">
              Your personal Copilot-style AI assistant.
            </h1>
            <p className="max-w-2xl text-sm text-slate-300 md:text-base">
              Ask questions, generate content, summarize long text, draft emails, and get coding help — all from one
              smart, minimal interface.
            </p>
            <ul className="grid gap-2 text-xs text-slate-300 md:grid-cols-3 md:text-sm">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-accent" />
                Real-time chat with AI
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Task templates & suggestions
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                History & saved responses
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Chat experience */}
      <section className="glass-panel flex flex-1 flex-col overflow-hidden rounded-2xl">
        <ChatShell />
      </section>
    </main>
  )
}


