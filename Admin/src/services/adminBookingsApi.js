import { requestJson } from './apiClient.js'

const NETWORK_ERROR_MSG = 'Cannot connect to Spring Boot server on port 8080.'
let bookingsMemory = null

export function getAdminBookingsSync() {
  return bookingsMemory || []
}

export async function fetchAdminBookings(filters = {}) {
  const params = new URLSearchParams()
  if (filters.query) params.set('query', filters.query.trim())
  if (filters.email) params.set('email', filters.email.trim())
  if (filters.bucket) params.set('bucket', filters.bucket.trim())

  const qs = params.toString()
  const { ok, data, networkError } = await requestJson(
    qs ? `/admin/bookings?${qs}` : '/admin/bookings',
  )

  if (networkError) {
    return { success: false, bookings: getAdminBookingsSync(), message: NETWORK_ERROR_MSG }
  }
  if (!ok || !Array.isArray(data)) {
    return { success: false, bookings: getAdminBookingsSync(), message: 'Failed to load bookings.' }
  }

  if (!qs) bookingsMemory = data
  return { success: true, bookings: data }
}

export async function scanTicketCheckIn(code, flightNumber = '') {
  const { ok, data, networkError } = await requestJson('/admin/bookings/scan', {
    method: 'POST',
    body: JSON.stringify({ code, flightNumber }),
  })
  if (networkError) return { success: false, message: NETWORK_ERROR_MSG }

  if (data?.booking) {
    bookingsMemory = getAdminBookingsSync().map((b) =>
      b.id === data.booking.id ? data.booking : b,
    )
  }
  return {
    success: ok && Boolean(data?.success),
    alreadyCheckedIn: Boolean(data?.alreadyCheckedIn),
    message: data?.message || (ok ? 'Checked in!' : 'Ticket scan failed.'),
    booking: data?.booking || null,
  }
}

export async function togglePassengerCheckIn(id, checkedIn) {
  const { ok, data, networkError } = await requestJson(`/admin/bookings/${id}/check-in`, {
    method: 'PATCH',
    body: JSON.stringify({ checkedIn }),
  })
  if (networkError) return { success: false, message: NETWORK_ERROR_MSG }

  if (ok && data) {
    bookingsMemory = getAdminBookingsSync().map((b) => (b.id === id ? data : b))
  }
  return {
    success: ok && Boolean(data),
    message: ok ? (checkedIn ? 'Passenger checked in.' : 'Check-in reverted.') : 'Unable to update check-in.',
    booking: data || null,
  }
}

export async function updateAdminBookingStatus(id, status) {
  const { ok, data, networkError } = await requestJson(`/admin/bookings/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
  if (networkError) return { success: false, message: NETWORK_ERROR_MSG }

  if (ok && data) {
    bookingsMemory = getAdminBookingsSync().map((b) => (b.id === id ? data : b))
  }
  return {
    success: ok && Boolean(data),
    message: ok ? `Booking marked ${status}.` : 'Unable to update booking status.',
    booking: data || null,
  }
}

export async function fetchAdminCheckInLogs() {
  const { ok, data } = await requestJson('/admin/bookings/logs')
  return ok && Array.isArray(data) ? data : []
}
