import { request } from './client.js'

export const listProjects = ({ category, city, q } = {}) =>
  request('/api/projects', { params: { category, city, q } })

export const getProject = (id) => request(`/api/projects/${id}`)

export const listCategories = () => request('/api/categories')

export const getStats = () => request('/api/stats')
