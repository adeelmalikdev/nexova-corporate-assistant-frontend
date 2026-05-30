import { useCallback, useEffect, useRef, useState } from 'react'
import { getMe, login as loginRequest, logout as logoutRequest } from '../api/client.js'
import { AuthContext } from './authContextState.js'

const TOKEN_KEY = 'nexova:token'

function normalizeUser(payload) {
  const user = payload?.user ?? payload ?? {}

  return {
    username: user.username ?? '',
    full_name: user.full_name ?? '',
    role: user.role ?? '',
    allowed_domains: Array.isArray(user.allowed_domains) ? user.allowed_domains : [],
    employee_id: user.employee_id ?? null,
    force_password_change: Boolean(user.force_password_change),
    department_id: user.department_id ?? null,
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const logoutRequestedRef = useRef(false)

  const logout = useCallback(async () => {
    const activeToken = token

    logoutRequestedRef.current = true
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)

    if (!activeToken) {
      logoutRequestedRef.current = false
      return
    }

    try {
      await logoutRequest(activeToken)
    } catch {
      // Ignore logout failures during teardown.
    } finally {
      logoutRequestedRef.current = false
    }
  }, [token])

  useEffect(() => {
    let active = true

    async function loadSession() {
      if (!token) {
        if (active) {
          setIsLoading(false)
        }

        return
      }

      try {
        const data = await getMe(token)

        if (!active) {
          return
        }

        setUser(normalizeUser(data))
      } catch {
        if (!active) {
          return
        }

        localStorage.removeItem(TOKEN_KEY)
        setToken(null)
        setUser(null)
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    loadSession()

    return () => {
      active = false
    }
  }, [token])

  useEffect(() => {
    function handleUnauthorized() {
      if (logoutRequestedRef.current) {
        return
      }

      void logout()
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized)

    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized)
    }
  }, [logout])

  const login = useCallback(async (username, password) => {
    const response = await loginRequest(username, password)
    const nextToken = response?.access_token ?? response?.token ?? response?.auth_token ?? null
    const nextUser = normalizeUser(response)

    if (nextToken) {
      localStorage.setItem(TOKEN_KEY, nextToken)
      setToken(nextToken)
    }

    setUser(nextUser)
    setIsLoading(false)
    logoutRequestedRef.current = false

    return {
      force_password_change: nextUser.force_password_change,
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}