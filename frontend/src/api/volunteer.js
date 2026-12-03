import { request } from './client.js'

export const getVolunteerDashboard = () => request('/api/volunteer/dashboard')

export const listMyApplications = () => request('/api/volunteer/applications')

export const applyToProject = (projectId, motivation) =>
  request('/api/volunteer/applications', { method: 'POST', body: { projectId, motivation } })

export const withdrawApplication = (id) =>
  request(`/api/volunteer/applications/${id}/withdraw`, { method: 'PATCH' })

export const listMyHours = () => request('/api/volunteer/hours')

export const createHourLog = (data) => request('/api/volunteer/hours', { method: 'POST', body: data })

export const updateHourLog = (id, data) =>
  request(`/api/volunteer/hours/${id}`, { method: 'PUT', body: data })

export const deleteHourLog = (id) => request(`/api/volunteer/hours/${id}`, { method: 'DELETE' })

export const listMyCertificates = () => request('/api/volunteer/certificates')
