import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { ChatWindow } from '../components/chat/ChatWindow.jsx'
import { useChat } from '../hooks/useChat.js'

const EXAMPLE_QUERY_GROUPS = {
  hr: [
    'How many PTO days do I have after 2 years?',
    'What is the notice period for a senior employee?',
    'What are the grounds for immediate termination?',
    'What happens during probation?',
  ],
  legal: [
    'What does the NDA cover for counterparties?',
    'How do I report a data breach internally?',
    'What is our data retention policy for payroll records?',
  ],
  finance: [
    'Can I expense a home office setup?',
    'What is the per diem for Dubai travel?',
    'What approval do I need for PKR 30,000 expense?',
  ],
  engineering: [
    'What is our CI/CD deployment strategy?',
    'How do I declare a SEV1 incident?',
    'What is our database backup policy?',
  ],
  crossDomain: [
    'How do I onboard a new vendor?',
    "What's the process for hiring a contractor?",
    "What's our data retention and destruction policy?",
  ],
}

const DOMAIN_LABELS = {
  hr: 'HR',
  legal: 'Legal',
  finance: 'Finance',
  engineering: 'Engineering',
  crossDomain: 'Cross-Domain',
}

function normalizeDomain(value) {
  return String(value ?? '').trim().toLowerCase()
}

function buildAccessibleDomainSet(primaryDomains, fallbackDomains) {
  const source = primaryDomains.length ? primaryDomains : fallbackDomains

  return new Set(source.map(normalizeDomain).filter(Boolean))
}

function buildStarterGroups(accessibleDomains) {
  return Object.entries(EXAMPLE_QUERY_GROUPS)
    .filter(([group]) => group === 'crossDomain' || accessibleDomains.has(group))
    .map(([group, prompts]) => ({
      key: group,
      label: DOMAIN_LABELS[group] ?? group,
      prompts,
    }))
}

export function ChatPage() {
  const { token, user } = useAuth()
  const { messages, isLoading, error, sendMessage, clearChat, domains } = useChat(token)
  const [query, setQuery] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    document.title = 'Nexova | Assistant'
  }, [])

  const accessibleDomains = useMemo(
    () => buildAccessibleDomainSet(domains, user?.allowed_domains ?? []),
    [domains, user?.allowed_domains],
  )

  const starterGroups = useMemo(() => buildStarterGroups(accessibleDomains), [accessibleDomains])

  const sidebarStarterQueries = useMemo(
    () => starterGroups.flatMap((group) => group.prompts),
    [starterGroups],
  )

  const defaultStarterQueries = useMemo(() => sidebarStarterQueries.slice(0, 3), [sidebarStarterQueries])

  useEffect(() => {
    if (!sidebarOpen) {
      return undefined
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => window.removeEventListener('keydown', handleEscape)
  }, [sidebarOpen])

  function handleQuickQuery(value) {
    setQuery(value)
    setSidebarOpen(false)
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      <div className="mb-4 flex items-center justify-between gap-3 md:hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen((current) => !current)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gray-800 bg-gray-900/90 text-gray-100 shadow-lg shadow-black/20 transition hover:border-gray-600 hover:bg-gray-800"
          aria-label="Toggle example queries"
        >
          <span className="flex flex-col gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-current" />
            <span className="h-0.5 w-4 rounded-full bg-current" />
            <span className="h-0.5 w-4 rounded-full bg-current" />
          </span>
        </button>

        {error ? (
          <div className="min-w-0 flex-1 rounded-2xl border border-gray-700 bg-gray-900/90 px-4 py-2 text-sm text-gray-300">
            {error}
          </div>
        ) : (
          <div className="min-w-0 flex-1" />
        )}
      </div>

      <div className="flex min-h-0 flex-1 gap-6">
        <aside
          className={`fixed inset-y-0 left-0 z-30 w-72 transform border-r border-gray-800 bg-gray-950/98 px-4 py-5 shadow-2xl shadow-black/40 backdrop-blur transition-transform duration-300 md:static md:z-auto md:block md:translate-x-0 md:rounded-3xl md:border md:bg-gray-900/70 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          }`}
        >
          <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden">
            <div className="flex items-center justify-between md:justify-start">
              <h2 className="text-lg font-semibold text-gray-50">Example Queries</h2>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-full border border-gray-700 px-3 py-1.5 text-xs font-semibold text-gray-300 transition hover:border-gray-600 hover:bg-white/5 md:hidden"
              >
                Close
              </button>
            </div>

            <div className="min-h-0 space-y-5 overflow-y-auto pr-1">
              {starterGroups.map((group) => (
                <section key={group.key} className="space-y-2 rounded-2xl border border-gray-800 bg-gray-900/70 p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.24em] text-gray-500">{group.label}</h3>
                  <div className="space-y-2">
                    {group.prompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handleQuickQuery(prompt)}
                        className="w-full rounded-xl border border-gray-800 bg-gray-950/70 px-3 py-2 text-left text-sm text-gray-200 transition hover:border-indigo-500/50 hover:bg-indigo-500/10 hover:text-indigo-100"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </aside>

        {sidebarOpen ? (
          <button
            type="button"
            className="fixed inset-0 z-20 bg-black/50 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close example queries overlay"
          />
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          {error && !sidebarOpen ? (
            <div className="mb-4 hidden rounded-2xl border border-gray-700 bg-gray-900/90 px-4 py-3 text-sm text-gray-300 md:block">
              {error}
            </div>
          ) : null}

          <div className="flex min-h-0 flex-1">
            <ChatWindow
              messages={messages}
              isLoading={isLoading}
              query={query}
              onQueryChange={setQuery}
              onSendMessage={sendMessage}
              onClearChat={clearChat}
              userName={user?.full_name || user?.username || 'Colleague'}
              userRole={user?.role || 'Employee'}
              allowedDomains={[...accessibleDomains]}
              starterQueries={defaultStarterQueries}
            />
          </div>
        </div>
      </div>
    </div>
  )
}