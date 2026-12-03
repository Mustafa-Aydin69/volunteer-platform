// Single place that talks HTTP to the backend. Pages never call fetch directly, so the base
// URL, the token header and the error shape are decided here once.
// Exported for links the backend serves itself, such as the public certificate page.
export const BASE_URL =(import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')
const TOKEN_KEY = 'imece.token'

let unauthorizedHandler = null

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

// AuthContext registers the logout here; the client cannot import React state itself.
export function onUnauthorized(handler) {
  unauthorizedHandler = handler
}

function buildUrl(path, params) {
  const url = new URL(BASE_URL + path)
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value)
    }
  }
  return url
}

export async function request(path, { method = 'GET', body, params } = {}) {
  const token = getToken()
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Sunucuya ulaşılamıyor. Bağlantını kontrol edip tekrar dene.')
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    // A 401 on a request that carried no token is just a failed login, not an expired session.
    if (response.status === 401 && token && unauthorizedHandler) unauthorizedHandler()
    throw new ApiError(response.status, data?.message || 'Beklenmeyen bir hata oluştu.')
  }
  return data
}
