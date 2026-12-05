import { requestJson } from './apiClient.js'

const EMPTY_USERS = { totalUsers: 0, standardUsers: [], googleUsers: [] }
let usersMemory = null
let ticketsMemory = null

export function getAdminUsersSync() {
  return usersMemory || EMPTY_USERS
}

export function getAdminTicketsSync() {
  return ticketsMemory || []
}

export function hasAdminUsersCache() {
  return usersMemory !== null
}

export async function fetchAdminUsers() {
  const { ok, status, data, networkError } = await requestJson('/auth/users')
  if (networkError) {
    return { success: false, data: getAdminUsersSync(), message: 'Cannot connect to server on port 8080.' }
  }
  if (!ok || !data) {
    return { success: false, data: getAdminUsersSync(), message: `Failed to load users (HTTP ${status}).` }
  }

  usersMemory = {
    totalUsers: data.totalUsers || 0,
    standardUsers: Array.isArray(data.standardUsers) ? data.standardUsers : [],
    googleUsers: Array.isArray(data.googleUsers) ? data.googleUsers : [],
  }
  return { success: true, data: usersMemory }
}

export async function fetchAdminTickets() {
  const { ok, data, networkError } = await requestJson('/support/tickets')
  if (networkError || !ok || !Array.isArray(data?.tickets)) {
    return { success: false, tickets: getAdminTicketsSync() }
  }

  ticketsMemory = data.tickets
  return { success: true, tickets: ticketsMemory }
}
