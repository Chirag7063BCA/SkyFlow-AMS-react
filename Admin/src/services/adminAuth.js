import { requestJson } from './apiClient.js'

const SESSION_KEY = 'skyflow-admin-demo-session'
const ADMIN_USER_KEY = 'skyflow-admin-user'

export async function loginAdmin({ username, password }) {
  const cleanUser = String(username || '').trim()
  if (!cleanUser || !String(password || '').trim()) {
    throw new Error('Username and password are required.')
  }

  const { ok, status, data, networkError } = await requestJson('/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: cleanUser, password }),
  })

  if (networkError) {
    throw new Error('Cannot connect to Spring Boot server on port 8080.')
  }
  if (!ok || !data?.success) {
    if (status === 403) {
      throw new Error('Request blocked by CORS (403). Restart Spring Boot Server.')
    }
    throw new Error(data?.message || 'Invalid admin username or password.')
  }

  sessionStorage.setItem(SESSION_KEY, 'authenticated')
  if (data.admin) {
    sessionStorage.setItem(ADMIN_USER_KEY, JSON.stringify(data.admin))
  }
  return data.admin
}

export function hasAdminSession() {
  return sessionStorage.getItem(SESSION_KEY) === 'authenticated'
}

export function logoutAdmin() {
  sessionStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(ADMIN_USER_KEY)
}
