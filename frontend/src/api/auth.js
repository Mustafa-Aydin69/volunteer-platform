import { request } from './client.js'

export const login = (email, password) =>
  request('/api/auth/login', { method: 'POST', body: { email, password } })

export const register = (data) => request('/api/auth/register', { method: 'POST', body: data })

export const me = () => request('/api/auth/me')
