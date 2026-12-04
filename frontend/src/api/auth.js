import { request } from './client.js'

export const login = (email, password) =>
  request('/api/auth/login', { method: 'POST', body: { email, password } })

export const register = (data) => request('/api/auth/register', { method: 'POST', body: data })

export const me = () => request('/api/auth/me')

export const updateProfile = (data) => request('/api/auth/me', { method: 'PUT', body: data })

export const changePassword = (data) => request('/api/auth/me/password', { method: 'PUT', body: data })

export const forgotPassword = (email) =>
  request('/api/auth/forgot-password', { method: 'POST', body: { email } })

export const resetPassword = (token, newPassword) =>
  request('/api/auth/reset-password', { method: 'POST', body: { token, newPassword } })
