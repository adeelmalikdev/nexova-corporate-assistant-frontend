import { useState } from 'react'
import { AgentTrace } from './AgentTrace.jsx'
import { ConflictBanner } from './ConflictBanner.jsx'
import { SourceCard } from './SourceCard.jsx'

function formatTimestamp(value) {
  if (!value) {
    return ''
  }

  const parsed = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return ''
  }

  return parsed.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function renderInlineFormatting(text) {
  const segments = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let cursor = 0
  let match = pattern.exec(text)

  while (match) {
    const [token] = match
    const tokenStart = match.index

    if (tokenStart > cursor) {
      segments.push(text.slice(cursor, tokenStart))
    }

    if (token.startsWith('**')) {
      segments.push(
        <strong key={`strong-${tokenStart}`} className="font-semibold text-inherit">
          {token.slice(2, -2)}
        </strong>,
      )
    } else {
      segments.push(
        <code key={`code-${tokenStart}`} className="rounded bg-gray-800 px-1.5 py-0.5 text-[0.95em] text-gray-100">
          {token.slice(1, -1)}
        </code>,
      )
    }

    cursor = tokenStart + token.length
    match = pattern.exec(text)
  }

  if (cursor < text.length) {
    segments.push(text.slice(cursor))
  }

  return segments.length ? segments : text
}

function renderContent(content) {
  const value = String(content ?? '')
  const lines = value.split('\n')

  return lines.map((line, lineIndex) => (
    <span key={`line-${lineIndex}`}>
      {renderInlineFormatting(line)}
      {lineIndex < lines.length - 1 ? <br /> : null}
    </span>
  ))
}

function ErrorActions({ message }) {
  const [isCopied, setIsCopied] = useState(false)
  const isPermissionDenied = Boolean(message?.metadata?.permission_denied)
  const isServerError = message?.metadata?.error_status === 500

  async function handleReport() {
    const reportPayload = [
      `Query: ${message?.metadata?.original_query ?? 'unknown'}`,
      `Status: ${message?.metadata?.error_status ?? 'network'}`,
      `Message: ${message?.content ?? 'unknown'}`,
      `Timestamp: ${message?.timestamp instanceof Date ? message.timestamp.toISOString() : String(message?.timestamp ?? '')}`,
    ].join('\n')

    try {
      await navigator.clipboard.writeText(reportPayload)
      setIsCopied(true)
      window.setTimeout(() => setIsCopied(false), 1800)
    } catch {
      setIsCopied(false)
    }
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {typeof message?.onRetry === 'function' ? (
        <button
          type="button"
          onClick={() => message.onRetry()}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            isPermissionDenied
              ? 'border border-gray-600 bg-gray-800 text-gray-300 hover:border-gray-500 hover:bg-gray-700'
              : 'border border-rose-400/30 bg-rose-500/10 text-rose-100 hover:bg-rose-500/20'
          }`}
        >
          Retry
        </button>
      ) : null}

      {isServerError ? (
        <button
          type="button"
          onClick={() => void handleReport()}
          className="rounded-full border border-gray-600 bg-gray-800 px-3 py-1.5 text-xs font-semibold text-gray-200 transition hover:border-gray-500 hover:bg-gray-700"
        >
          {isCopied ? 'Reported' : 'Report issue'}
        </button>
      ) : null}
    </div>
  )
}

export function MessageBubble({ message }) {
  const role = message?.role ?? 'assistant'
  const isUser = role === 'user'
  const isError = role === 'error'
  const content = message?.content ?? ''
  const metadata = message?.metadata ?? {}
  const timestamp = formatTimestamp(message?.timestamp)

  if (isError) {
    const isPermissionDenied = Boolean(metadata?.permission_denied)

    return (
      <div className="space-y-2 message-enter">
        <div className="flex justify-start">
          <div
            className={`max-w-[85%] rounded-2xl rounded-bl-none px-4 py-3 text-sm leading-6 shadow-lg ${
              isPermissionDenied
                ? 'border border-gray-700 bg-gray-900 text-gray-300'
                : 'border border-rose-500/20 bg-rose-500/10 text-rose-100'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 text-base">{isPermissionDenied ? '🔒' : '⚠'}</div>
              <div className="min-w-0 flex-1">
                <div className="whitespace-pre-wrap break-words text-sm text-inherit">{renderContent(content)}</div>
                <ErrorActions message={message} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-start">
          <p className="text-xs text-gray-500">{timestamp}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2 message-enter">
      <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
        <div
          className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 text-white shadow-lg ${
            isUser ? 'rounded-br-none bg-indigo-600' : 'rounded-bl-none bg-gray-900'
          }`}
        >
          <div className="whitespace-pre-wrap break-words text-sm text-inherit">{renderContent(content)}</div>
        </div>
      </div>

      <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
        <p className="text-xs text-gray-500">{timestamp}</p>
      </div>

      {!isUser ? (
        <div className="space-y-3 pl-0 sm:pl-1">
          <AgentTrace
            domains_consulted={metadata?.domains_consulted}
            domains_classified={metadata?.domains_classified}
            query_variants={metadata?.query_variants}
            confidence={metadata?.confidence}
            requires_human_review={metadata?.requires_human_review}
            permission_denied={metadata?.permission_denied}
            original_query={metadata?.original_query}
            rewritten_query={metadata?.rewritten_query}
            synthesis_used={metadata?.synthesis_used}
            response_time_ms={metadata?.response_time_ms}
          />
          <SourceCard sources={metadata?.sources} />
          <ConflictBanner conflicts={metadata?.conflicts} />
        </div>
      ) : null}
    </div>
  )
}