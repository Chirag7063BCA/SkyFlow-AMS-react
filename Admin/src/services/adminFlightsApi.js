import {
  readSessionCache,
  requestJson,
  writeSessionCache,
} from './apiClient.js'

const FLIGHTS_CACHE_KEY = 'skyflow_admin_flights_cache'
const NETWORK_ERROR_MSG = 'Cannot connect to Spring Boot server on port 8080.'
let flightsMemory = null

export function getAdminFlightsSync() {
  if (flightsMemory) return flightsMemory
  const stored = readSessionCache(FLIGHTS_CACHE_KEY)
  if (stored) flightsMemory = stored
  return stored || []
}

function saveFlightsCache(list) {
  flightsMemory = list
  writeSessionCache(FLIGHTS_CACHE_KEY, list)
}

export async function fetchAdminFlights(filters = {}) {
  const params = new URLSearchParams()
  if (filters.query) params.set('query', filters.query.trim())
  if (filters.airline) params.set('airline', filters.airline.trim())
  if (filters.status) params.set('status', filters.status.trim())

  const qs = params.toString()
  const { ok, data, networkError } = await requestJson(
    qs ? `/admin/flights?${qs}` : '/admin/flights',
  )

  if (networkError) {
    return {
      success: false,
      flights: getAdminFlightsSync(),
      message: NETWORK_ERROR_MSG,
    }
  }
  if (!ok || !Array.isArray(data)) {
    return {
      success: false,
      flights: getAdminFlightsSync(),
      message: 'Failed to load flights from database.',
    }
  }

  if (!qs) saveFlightsCache(data)
  return { success: true, flights: data }
}

export async function releaseAdminFlight(payload) {
  const { ok, data, networkError } = await requestJson('/admin/flights', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  if (networkError) return { success: false, message: NETWORK_ERROR_MSG }

  if (ok && data?.flight) {
    saveFlightsCache([data.flight, ...getAdminFlightsSync()])
  }
  return {
    success: ok && Boolean(data?.success),
    message: data?.message || (ok ? 'Flight released!' : 'Failed to release flight.'),
    flight: data?.flight || null,
  }
}

export async function updateAdminFlight(id, payload) {
  const { ok, data, networkError } = await requestJson(`/admin/flights/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  if (networkError) return { success: false, message: NETWORK_ERROR_MSG }

  if (ok && data?.flight) {
    saveFlightsCache(
      getAdminFlightsSync().map((f) => (f.id === id ? data.flight : f)),
    )
  }
  return {
    success: ok && Boolean(data?.success),
    message: data?.message || (ok ? 'Flight updated!' : 'Failed to update flight.'),
    flight: data?.flight || null,
  }
}

export async function updateAdminFlightStatus(id, status) {
  const { ok, data, networkError } = await requestJson(
    `/admin/flights/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  )
  if (networkError) return { success: false, message: NETWORK_ERROR_MSG }

  if (ok) {
    saveFlightsCache(
      getAdminFlightsSync().map((f) => (f.id === id ? { ...f, status } : f)),
    )
  }
  return {
    success: ok && Boolean(data?.success),
    message: data?.message || 'Status updated.',
    flight: data?.flight || null,
  }
}

export async function deleteAdminFlight(id) {
  const { ok, data, networkError } = await requestJson(`/admin/flights/${id}`, {
    method: 'DELETE',
  })
  if (networkError) return { success: false, message: NETWORK_ERROR_MSG }

  if (ok) {
    saveFlightsCache(getAdminFlightsSync().filter((f) => f.id !== id))
  }
  return {
    success: ok && Boolean(data?.success),
    message: data?.message || (ok ? 'Flight deleted.' : 'Failed to delete flight.'),
  }
}
