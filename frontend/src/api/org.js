import { request } from './client.js'

export const getOrgDashboard = () => request('/api/org/dashboard')

export const listOrgProjects = () => request('/api/org/projects')

export const getOrgProject = (id) => request(`/api/org/projects/${id}`)

export const createProject = (data) => request('/api/org/projects', { method: 'POST', body: data })

export const updateProject = (id, data) =>
  request(`/api/org/projects/${id}`, { method: 'PUT', body: data })

export const publishProject = (id) => request(`/api/org/projects/${id}/publish`, { method: 'PATCH' })

export const cancelProject = (id) => request(`/api/org/projects/${id}/cancel`, { method: 'PATCH' })

export const deleteProject = (id) => request(`/api/org/projects/${id}`, { method: 'DELETE' })

export const listParticipants = (projectId) => request(`/api/org/projects/${projectId}/participants`)

export const listOrgApplications = ({ projectId, status } = {}) =>
  request('/api/org/applications', { params: { projectId, status } })

export const approveApplication = (id) =>
  request(`/api/org/applications/${id}/approve`, { method: 'PATCH' })

export const rejectApplication = (id, reason) =>
  request(`/api/org/applications/${id}/reject`, { method: 'PATCH', body: { reason } })

export const listOrgHours = ({ projectId, status } = {}) =>
  request('/api/org/hours', { params: { projectId, status } })

export const approveHourLog = (id) => request(`/api/org/hours/${id}/approve`, { method: 'PATCH' })

export const rejectHourLog = (id, reason) =>
  request(`/api/org/hours/${id}/reject`, { method: 'PATCH', body: { reason } })

export const createCertificate = (applicationId) =>
  request(`/api/org/applications/${applicationId}/certificate`, { method: 'POST' })
