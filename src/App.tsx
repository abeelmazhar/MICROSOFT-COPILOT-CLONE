import React from 'react'
import { ChatPage } from './components/ChatPage'

export const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <ChatPage />
    </div>
  )
}


