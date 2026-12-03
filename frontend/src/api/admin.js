import { request } from './client.js'

export const getAdminDashboard = () => request('/api/admin/dashboard')

export const listOrganizations = (status) =>
  request('/api/admin/organizations', { params: { status } })

export const approveOrganization = (id) =>
  request(`/api/admin/organizations/${id}/approve`, { method: 'PATCH' })

export const rejectOrganization = (id, reason) =>
  request(`/api/admin/organizations/${id}/reject`, { method: 'PATCH', body: { reason } })

export const createCategory = (name) =>
  request('/api/admin/categories', { method: 'POST', body: { name } })

export const updateCategory = (id, name) =>
  request(`/api/admin/categories/${id}`, { method: 'PUT', body: { name } })

export const deleteCategory = (id) => request(`/api/admin/categories/${id}`, { method: 'DELETE' })

export const listUsers = (role) => request('/api/admin/users', { params: { role } })

export const setUserEnabled = (id, enabled) =>
  request(`/api/admin/users/${id}/enabled`, { method: 'PATCH', body: { enabled } })
