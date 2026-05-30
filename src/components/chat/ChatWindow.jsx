import { useEffect, useRef } from 'react'
import { DomainBadge } from '../shared/DomainBadge.jsx'
import { MessageBubble } from './MessageBubble.jsx'

const MAX_CHARS = 500
const LINE_HEIGHT = 24
const MAX_LINES = 3

export function ChatWindow({
  messages,
  isLoading,
  query,
  onQueryChange,
  onSendMessage,
  onClearChat,
  userName,
  userRole,
  allowedDomains,
  starterQueries,
}) {
  const scrollRef = useRef(null)
  const textareaRef = useRef(null)
  const remainingChars = MAX_CHARS - query.length

  useEffect(() => {
    if (!scrollRef.current) {
      return
    }

    scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, isLoading])

  useEffect(() => {
    if (!textareaRef.current) {
      return
    }

    const element = textareaRef.current
    element.style.height = 'auto'

    const maxHeight = LINE_HEIGHT * MAX_LINES
    element.style.height = `${Math.min(element.scrollHeight, maxHeight)}px`
  }, [query])

  async function handleSubmit(event) {
    event.preventDefault()

    const nextQuery = query.trim()
    if (!nextQuery || isLoading) {
      return
    }

    const wasSent = await onSendMessage(nextQuery)

    if (wasSent !== false) {
      onQueryChange('')
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void handleSubmit(event)
    }
  }

  function handleStarterClick(value) {
    if (isLoading) {
      return
    }

    onQueryChange(value)
  }

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border border-gray-800 bg-gray-900/80 shadow-2xl shadow-black/20 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-800 px-4 py-4 sm:px-5">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-gray-500">Corporate assistant</p>
          <h2 className="mt-1 text-2xl font-semibold text-gray-50">Ask across domain knowledge</h2>
          <p className="mt-1 text-sm text-gray-400">{userName ? `Welcome back, ${userName}.` : 'Ask a policy, process, or cross-domain question.'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onClearChat ? (
            <button
              type="button"
              onClick={onClearChat}
              className="rounded-full border border-gray-700 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-gray-300 transition hover:border-gray-600 hover:bg-white/5 hover:text-white"
            >
              Clear chat
            </button>
          ) : null}
          {allowedDomains.length ? allowedDomains.map((domain) => <DomainBadge key={domain} domain={domain} />) : null}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5 pr-1 sm:px-5">
        {messages.length ? (
          <>
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}

            {isLoading ? (
              <div className="message-enter flex justify-start">
                <div className="max-w-[85%] rounded-2xl rounded-bl-none border border-gray-800 bg-gray-950/90 px-4 py-4 shadow-lg">
                  <div className="space-y-2">
                    <div className="h-3 w-3/4 animate-pulse rounded-full bg-gray-800/80" />
                    <div className="h-3 w-2/3 animate-pulse rounded-full bg-gray-800/70" />
                    <div className="h-3 w-5/6 animate-pulse rounded-full bg-gray-800/60" />
                    <div className="mt-3 flex items-center gap-1.5 text-gray-400" aria-label="Assistant is typing">
                      <span className="typing-dot h-2 w-2 rounded-full bg-gray-400" />
                      <span className="typing-dot h-2 w-2 rounded-full bg-gray-400 [animation-delay:160ms]" />
                      <span className="typing-dot h-2 w-2 rounded-full bg-gray-400 [animation-delay:320ms]" />
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <div className="flex min-h-[40vh] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-800 bg-gray-950/60 px-6 text-center">
            <p className="text-lg font-semibold text-gray-200">{userName ? `Welcome, ${userName}` : 'Welcome'}</p>
            <p className="mt-1 text-sm text-gray-400">{userRole ? `Role: ${userRole}` : 'Role: Employee'}</p>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {starterQueries.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleStarterClick(prompt)}
                  className="rounded-full border border-gray-700 bg-gray-900 px-3 py-1.5 text-sm text-gray-200 transition hover:border-indigo-400/70 hover:text-indigo-200"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-gray-800 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:px-5">
        <div className="rounded-2xl border border-gray-700 bg-gray-950 px-3 py-2 focus-within:border-indigo-500/70 focus-within:ring-2 focus-within:ring-indigo-500/20">
          <textarea
            ref={textareaRef}
            value={query}
            onChange={(event) => onQueryChange(event.target.value.slice(0, MAX_CHARS))}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Ask about policies, employees, legal, finance, or engineering operations..."
            className="w-full resize-none bg-transparent px-1 py-1 text-sm text-gray-100 outline-none placeholder:text-gray-500"
          />

          <div className="mt-2 flex items-center justify-between gap-3">
            <p className={`text-xs ${remainingChars < 50 ? 'text-amber-300' : 'text-gray-500'}`}>{remainingChars} remaining</p>
            <button
              type="submit"
              disabled={!query.trim() || isLoading}
              className="inline-flex items-center justify-center rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Send
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}