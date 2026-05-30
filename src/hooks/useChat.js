import { useCallback, useEffect, useState } from 'react'
import { getQueryDomains, sendQuery as sendQueryRequest } from '../api/client.js'

const MAX_QUERY_LENGTH = 500

function createId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`
}

function normalizeList(payload) {
  if (Array.isArray(payload)) {
    return payload
  }

  return payload?.items ?? payload?.results ?? payload?.data ?? payload?.domains ?? payload?.sources ?? payload?.trace ?? []
}

function readAnswer(payload) {
  if (typeof payload === 'string') {
    return payload
  }

  return payload?.answer ?? payload?.response ?? payload?.message ?? payload?.output ?? 'No response returned.'
}

function readTimestamp() {
  return new Date()
}

function normalizeDomainList(value) {
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter(Boolean).map((item) => String(item))
}

function normalizeConflicts(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean).map((item) => String(item))
  }

  if (typeof value === 'string') {
    return [value]
  }

  if (value && typeof value === 'object') {
    const message = value.message ?? value.title ?? value.reason ?? value.details

    if (message) {
      return [String(message)]
    }
  }

  return []
}

function normalizeConfidence(value) {
  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return 0
  }

  if (numeric > 1) {
    return Math.max(0, Math.min(100, numeric))
  }

  return Math.max(0, Math.min(100, numeric * 100))
}

function readSources(payload) {
  const sources = payload?.sources ?? payload?.citations ?? payload?.evidence ?? []

  return Array.isArray(sources) ? sources : []
}

function buildMessageMetadata(payload, query, responseTimeMs) {
  const route = payload?.route ?? payload?.routing ?? payload?.metadata?.routing ?? {}
  const queryMeta = payload?.query_processing ?? payload?.metadata?.query_processing ?? {}
  const confidenceValue =
    payload?.confidence ?? payload?.confidence_score ?? payload?.metadata?.confidence ?? route?.confidence ?? 0

  const variants =
    queryMeta?.query_variants ??
    queryMeta?.variants ??
    payload?.query_variants ??
    payload?.expanded_queries ??
    payload?.multi_query ??
    []

  return {
    original_query: query,
    rewritten_query: queryMeta?.rewritten_query ?? payload?.rewritten_query ?? query,
    query_variants: Array.isArray(variants) ? variants.filter(Boolean).map((item) => String(item)) : [],
    domains_consulted: normalizeDomainList(
      route?.domains_consulted ?? payload?.domains_consulted ?? payload?.consulted_domains ?? [],
    ),
    domains_classified: normalizeDomainList(
      route?.domains_classified ?? payload?.domains_classified ?? payload?.detected_domains ?? [],
    ),
    permission_denied: normalizeDomainList(
      route?.permission_denied ?? payload?.permission_denied ?? payload?.denied_domains ?? [],
    ),
    confidence: normalizeConfidence(confidenceValue),
    requires_human_review: Boolean(
      payload?.requires_human_review ?? payload?.human_review ?? payload?.metadata?.requires_human_review,
    ),
    synthesis_used: Boolean(payload?.synthesis_used ?? payload?.used_synthesis ?? payload?.metadata?.synthesis_used),
    conflicts: normalizeConflicts(payload?.conflicts ?? payload?.conflict ?? payload?.warning),
    sources: readSources(payload),
    response_time_ms: responseTimeMs,
  }
}

function buildErrorMessage({ query, responseTimeMs, status, message, onRetry }) {
  const permissionDenied = status === 403

  return {
    id: createId('error'),
    role: 'error',
    content:
      status === 403
        ? 'You do not have permission to access this domain.'
        : status === 500
          ? 'Something went wrong on our end.'
          : status
            ? message ?? 'Request failed.'
            : 'Connection failed. Check your network.',
    metadata: {
      permission_denied: permissionDenied,
      response_time_ms: responseTimeMs,
      error_status: status ?? null,
      original_query: query,
    },
    timestamp: readTimestamp(),
    onRetry,
  }
}

export function useChat(token) {
  const [domains, setDomains] = useState([])
  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDomains() {
      if (!token) {
        return
      }

      setIsLoadingDomains(true)

      try {
        const response = await getQueryDomains(token)

        if (active) {
          setDomains(normalizeList(response))
        }
      } catch (caughtError) {
        if (active) {
          setError(caughtError?.message ?? 'Failed to load query domains.')
        }
      }
    }

    loadDomains()

    return () => {
      active = false
    }
  }, [token])

  const sendMessage = useCallback(
    async (query) => {
      if (!token) {
        setError('Please sign in to continue.')
        return false
      }

      const trimmedQuery = String(query ?? '').trim()

      if (!trimmedQuery) {
        setError('Enter a question before sending.')
        return false
      }

      if (trimmedQuery.length > MAX_QUERY_LENGTH) {
        setError(`Questions must be ${MAX_QUERY_LENGTH} characters or fewer.`)
        return false
      }

      const startTime = performance.now()
      const userMessage = {
        id: createId('user'),
        role: 'user',
        content: trimmedQuery,
        metadata: null,
        timestamp: readTimestamp(),
      }

      setMessages((current) => [...current, userMessage])
      setIsLoading(true)
      setError('')

      try {
        const response = await sendQueryRequest(token, trimmedQuery)
        const responseTimeMs = Math.max(0, Math.round(performance.now() - startTime))
        const metadata = buildMessageMetadata(response, trimmedQuery, responseTimeMs)

        setMessages((current) => [
          ...current,
          {
            id: createId('assistant'),
            role: 'assistant',
            content: readAnswer(response),
            metadata,
            timestamp: readTimestamp(),
          },
        ])

        return true
      } catch (caughtError) {
        const responseTimeMs = Math.max(0, Math.round(performance.now() - startTime))

        setMessages((current) => [
          ...current,
          buildErrorMessage({
            query: trimmedQuery,
            responseTimeMs,
            status: caughtError?.status,
            message: caughtError?.message,
            onRetry: () => {
              void sendMessage(trimmedQuery)
            },
          }),
        ])

        setError(
          caughtError?.status === 403
            ? 'Permission denied for one or more requested domains.'
            : caughtError?.status === 500
              ? 'Something went wrong on our end.'
              : caughtError?.message ?? 'Connection failed. Check your network.',
        )

        return true
      } finally {
        setIsLoading(false)
      }
    },
    [token],
  )

  const clearChat = useCallback(() => {
    setMessages([])
    setError('')
  }, [])

  return {
    domains,
    messages,
    isLoading,
    error,
    sendMessage,
    clearChat,
  }
}