import { useCallback, useEffect, useState } from 'react'
import {
  deactivateEmployee as deactivateEmployeeRequest,
  getDepartments,
  getEmployees,
  getPendingEmployees,
  getRoles,
  registerEmployee as registerEmployeeRequest,
  updateEmployeeRole as updateEmployeeRoleRequest,
  verifyEmployee as verifyEmployeeRequest,
} from '../api/client.js'

function normalizeList(payload) {
  if (Array.isArray(payload)) {
    return payload
  }

  return payload?.items ?? payload?.results ?? payload?.data ?? payload?.employees ?? []
}

export function useEmployees(token) {
  const [employees, setEmployees] = useState([])
  const [pendingEmployees, setPendingEmployees] = useState([])
  const [roles, setRoles] = useState([])
  const [departments, setDepartments] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!token) {
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const [employeesResponse, pendingResponse, rolesResponse, departmentsResponse] = await Promise.all([
        getEmployees(token),
        getPendingEmployees(token),
        getRoles(token),
        getDepartments(token),
      ])

      setEmployees(normalizeList(employeesResponse))
      setPendingEmployees(normalizeList(pendingResponse))
      setRoles(normalizeList(rolesResponse))
      setDepartments(normalizeList(departmentsResponse))
    } catch (caughtError) {
      setError(caughtError?.message ?? 'Failed to load employees.')
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (!token) {
      return
    }

    let active = true

    async function loadData() {
      setIsLoading(true)
      setError('')

      try {
        const [employeesResponse, pendingResponse, rolesResponse, departmentsResponse] = await Promise.all([
          getEmployees(token),
          getPendingEmployees(token),
          getRoles(token),
          getDepartments(token),
        ])

        if (!active) {
          return
        }

        setEmployees(normalizeList(employeesResponse))
        setPendingEmployees(normalizeList(pendingResponse))
        setRoles(normalizeList(rolesResponse))
        setDepartments(normalizeList(departmentsResponse))
      } catch (caughtError) {
        if (active) {
          setError(caughtError?.message ?? 'Failed to load employees.')
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadData()

    return () => {
      active = false
    }
  }, [token])

  const fetchEmployees = useCallback(
    (params) => {
      if (!token) {
        return Promise.resolve([])
      }

      return getEmployees(token, params)
    },
    [token],
  )

  const fetchPendingEmployees = useCallback(() => {
    if (!token) {
      return Promise.resolve([])
    }

    return getPendingEmployees(token)
  }, [token])

  const fetchRoles = useCallback(() => {
    if (!token) {
      return Promise.resolve([])
    }

    return getRoles(token)
  }, [token])

  const fetchDepartments = useCallback(() => {
    if (!token) {
      return Promise.resolve([])
    }

    return getDepartments(token)
  }, [token])

  const registerEmployee = useCallback(
    async (data) => {
      if (!token) {
        throw new Error('Authentication required')
      }

      setIsSubmitting(true)
      setError('')

      try {
        const result = await registerEmployeeRequest(token, data)
        await refresh()
        return result
      } catch (caughtError) {
        setError(caughtError?.message ?? 'Employee registration failed.')
        throw caughtError
      } finally {
        setIsSubmitting(false)
      }
    },
    [refresh, token],
  )

  const verifyEmployee = useCallback(
    async (id, { refreshData = true } = {}) => {
      if (!token) {
        throw new Error('Authentication required')
      }

      setIsSubmitting(true)
      setError('')

      try {
        const result = await verifyEmployeeRequest(token, id)

        if (refreshData) {
          await refresh()
        }

        return result
      } catch (caughtError) {
        setError(caughtError?.message ?? 'Employee update failed.')
        throw caughtError
      } finally {
        setIsSubmitting(false)
      }
    },
    [refresh, token],
  )

  const deactivateEmployee = useCallback(
    async (id, { refreshData = true } = {}) => {
      if (!token) {
        throw new Error('Authentication required')
      }

      setIsSubmitting(true)
      setError('')

      try {
        const result = await deactivateEmployeeRequest(token, id)

        if (refreshData) {
          await refresh()
        }

        return result
      } catch (caughtError) {
        setError(caughtError?.message ?? 'Employee update failed.')
        throw caughtError
      } finally {
        setIsSubmitting(false)
      }
    },
    [refresh, token],
  )

  const updateEmployeeRole = useCallback(
    async (id, roleId, { refreshData = true } = {}) => {
      if (!token) {
        throw new Error('Authentication required')
      }

      setIsSubmitting(true)
      setError('')

      try {
        const result = await updateEmployeeRoleRequest(token, id, roleId)

        if (refreshData) {
          await refresh()
        }

        return result
      } catch (caughtError) {
        setError(caughtError?.message ?? 'Employee update failed.')
        throw caughtError
      } finally {
        setIsSubmitting(false)
      }
    },
    [refresh, token],
  )

  return {
    employees,
    pendingEmployees,
    roles,
    departments,
    isLoading,
    isSubmitting,
    error,
    refresh,
    fetchEmployees,
    fetchPendingEmployees,
    fetchRoles,
    fetchDepartments,
    registerEmployee,
    verifyEmployee,
    deactivateEmployee,
    updateEmployeeRole,
  }
}