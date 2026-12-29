
import axios from 'axios'

export const AUTH_TOKEN_KEY = 'supportflow_token'
export const ORGANIZATION_ID_KEY = 'supportflow_organization_id'
export const ORGANIZATIONS_KEY = 'supportflow_organizations'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30_000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  const organizationId = localStorage.getItem(ORGANIZATION_ID_KEY)

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  if (organizationId && !config.headers.has("X-Organization-ID")) {
    config.headers['X-Organization-ID'] = organizationId
  }

  return config
})

api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/') &&
    localStorage.getItem(AUTH_TOKEN_KEY) && error.config?.headers?.Authorization === 'Bearer ' + localStorage.getItem(AUTH_TOKEN_KEY)) {
    clearAuthStorage()
    window.dispatchEvent(new Event('supportflow:session-expired'))
  }
  return Promise.reject(error)
})

export function clearAuthStorage() {
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(ORGANIZATION_ID_KEY)
  localStorage.removeItem(ORGANIZATIONS_KEY)
}

export default api

// List endpoints return arrays with skip/limit, not total counts.
export async function getAllPages<T extends { id: string }>(path: string): Promise<T[]> {
  const organization = localStorage.getItem(ORGANIZATION_ID_KEY)
  const results = new Map<string, T>()
  for (let skip = 0; ; skip += 100) {
    if (organization !== localStorage.getItem(ORGANIZATION_ID_KEY)) throw new Error('Workspace changed')
    const { data } = await api.get<T[]>(path, { params: { skip, limit: 100 } })
    data.forEach(item => results.set(item.id, item))
    if (data.length < 100) return [...results.values()]
  }
}
