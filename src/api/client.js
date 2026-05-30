const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

function getUrl(path) {
  if (!BASE_URL) {
    return path
  }

  return `${BASE_URL}${path}`
}

async function readBody(response) {
  const text = await response.text()

  if (!text) {
    return null
  }

  try {
    return JSON.parse(text)
  } catch {
    return { message: text }
  }
}

function dispatchUnauthorized() {
  window.dispatchEvent(new CustomEvent('auth:unauthorized'))
}

function createRequestError(message, status, body) {
  const error = new Error(message)

  error.status = status
  error.body = body

  return error
}

function extractMessage(body, fallback) {
  if (!body) {
    return fallback
  }

  if (typeof body === 'string') {
    return body
  }

  return body.detail ?? body.message ?? body.error ?? fallback
}

async function request(path, { token, method = 'GET', body, headers, isFormData = false } = {}) {
  const init = {
    method,
    headers: {
      ...(headers ?? {}),
    },
  }

  if (token) {
    init.headers.Authorization = `Bearer ${token}`
  }

  if (body !== undefined) {
    if (isFormData) {
      init.body = body
    } else {
      init.headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
  }

  const response = await fetch(getUrl(path), init)
  const responseBody = await readBody(response)

  if (response.status === 401) {
    dispatchUnauthorized()
    throw createRequestError(extractMessage(responseBody, 'Authentication required'), response.status, responseBody)
  }

  if (response.status === 423) {
    return {
      locked: true,
      status: response.status,
      message: extractMessage(responseBody, 'Account locked'),
      retry_after: responseBody?.retry_after ?? responseBody?.detail?.retry_after ?? null,
    }
  }

  if (!response.ok) {
    throw createRequestError(extractMessage(responseBody, 'Request failed'), response.status, responseBody)
  }

  return responseBody
}

export function login(username, password) {
  const body = new URLSearchParams({ username, password })

  return request('/auth/login', {
    method: 'POST',
    body,
    isFormData: true,
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
    },
  })
}

export function logout(token) {
  return request('/auth/logout', {
    token,
    method: 'POST',
  })
}

export function getMe(token) {
  return request('/auth/me', { token })
}

export function changePassword(token, current_password, new_password) {
  return request('/auth/change-password', {
    token,
    method: 'POST',
    body: { current_password, new_password },
  })
}

export function sendQuery(token, query) {
  return request('/query', {
    token,
    method: 'POST',
    body: { query },
  })
}

export function getQueryDomains(token) {
  return request('/query/domains', { token })
}

export function getEmployees(token, skip = 0, limit = 20) {
  if (typeof skip === 'object' && skip !== null) {
    const search = new URLSearchParams()

    Object.entries(skip).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') {
        return
      }

      search.set(key, String(value))
    })

    const query = search.toString()

    return request(`/employees${query ? `?${query}` : ''}`, {
      token,
    })
  }

  return request(`/employees?skip=${encodeURIComponent(skip)}&limit=${encodeURIComponent(limit)}`, {
    token,
  })
}

export function getPendingEmployees(token) {
  return request('/employees/pending', { token })
}

export function registerEmployee(token, data) {
  return request('/employees/register', {
    token,
    method: 'POST',
    body: data,
  })
}

export function verifyEmployee(token, id) {
  return request(`/employees/${encodeURIComponent(id)}/verify`, {
    token,
    method: 'PATCH',
  })
}

export function deactivateEmployee(token, id) {
  return request(`/employees/${encodeURIComponent(id)}/deactivate`, {
    token,
    method: 'PATCH',
  })
}

export function updateEmployeeRole(token, id, role_id) {
  return request(`/employees/${encodeURIComponent(id)}/role`, {
    token,
    method: 'PATCH',
    body: { role_id },
  })
}

export function getRoles(token) {
  return request('/employees/roles', { token })
}

export function getDepartments(token) {
  return request('/employees/departments', { token })
}

export function getIngestStatus(token) {
  return request('/ingest/status', { token })
}

export function ingestDocument(token, file, domain, version, effective_date) {
  const formData = new FormData()

  formData.append('file', file)
  formData.append('domain', domain)
  formData.append('version', version)
  formData.append('effective_date', effective_date)

  return request('/ingest', {
    token,
    method: 'POST',
    body: formData,
    isFormData: true,
  })
}

export function ingestDocumentWithProgress(token, file, domain, version, effective_date, onProgress) {
  const formData = new FormData()

  formData.append('file', file)
  formData.append('domain', domain)
  formData.append('version', version)
  formData.append('effective_date', effective_date)

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    xhr.open('POST', getUrl('/ingest'))

    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    }

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || typeof onProgress !== 'function') {
        return
      }

      const percent = Math.round((event.loaded / event.total) * 100)
      onProgress(percent)
    }

    xhr.onload = () => {
      let responseBody = null

      if (xhr.responseText) {
        try {
          responseBody = JSON.parse(xhr.responseText)
        } catch {
          responseBody = { message: xhr.responseText }
        }
      }

      if (xhr.status === 401) {
        dispatchUnauthorized()
        reject(createRequestError(extractMessage(responseBody, 'Authentication required'), xhr.status, responseBody))
        return
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        reject(createRequestError(extractMessage(responseBody, 'Request failed'), xhr.status, responseBody))
        return
      }

      resolve(responseBody)
    }

    xhr.onerror = () => {
      reject(createRequestError('Network error while uploading file', xhr.status || 0, null))
    }

    xhr.send(formData)
  })
}