import { useCallback, useEffect, useMemo, useState } from 'react'
import { AdminBookingsContext } from './useAdminBookings.js'
import {
  fetchAdminBookings,
  fetchAdminCheckInLogs,
  getAdminBookingsSync,
  scanTicketCheckIn,
  togglePassengerCheckIn,
  updateAdminBookingStatus,
} from '../services/index.js'

function buildFlightKey(b) {
  return `${b.flightNumber || 'SF'}|${b.date || 'Upcoming'}|${b.origin?.code || ''}|${b.destination?.code || ''}`
}

function groupBookingsByFlight(bookings) {
  const groups = new Map()

  for (const booking of bookings) {
    const key = buildFlightKey(booking)
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        flightNumber: booking.flightNumber || '—',
        airline: booking.airline || 'SkyFlow Air',
        originCode: booking.origin?.code || '—',
        originCity: booking.origin?.city || '',
        destinationCode: booking.destination?.code || '—',
        destinationCity: booking.destination?.city || '',
        date: booking.date || 'Upcoming',
        time: booking.time || 'Scheduled',
        passengers: [],
        totalCount: 0,
        cameCount: 0,
        notCameCount: 0,
        cancelledCount: 0,
      })
    }

    const group = groups.get(key)
    group.passengers.push(booking)
    group.totalCount += 1
    if (booking.status === 'cancelled') {
      group.cancelledCount += 1
    } else if (booking.checkedIn) {
      group.cameCount += 1
    } else {
      group.notCameCount += 1
    }
  }

  return Array.from(groups.values())
}

export function AdminBookingsProvider({ children }) {
  const [bookings, setBookings] = useState(() => getAdminBookingsSync())
  const [checkInLogs, setCheckInLogs] = useState([])
  const [isLoading, setIsLoading] = useState(() => getAdminBookingsSync().length === 0)
  const [selectedFlightKey, setSelectedFlightKey] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isScannerOpen, setIsScannerOpen] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const reloadBookings = useCallback(async () => {
    const [res, logs] = await Promise.all([fetchAdminBookings(), fetchAdminCheckInLogs()])
    if (res.success) {
      setBookings(res.bookings)
    } else if (res.message) {
      setFeedback({ type: 'error', message: res.message })
    }
    setCheckInLogs(logs)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([fetchAdminBookings(), fetchAdminCheckInLogs()]).then(([res, logs]) => {
      if (!active) return
      if (res.success) setBookings(res.bookings)
      else if (res.message) setFeedback({ type: 'error', message: res.message })
      setCheckInLogs(logs)
      setIsLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const bookedFlights = useMemo(() => groupBookingsByFlight(bookings), [bookings])

  const filteredFlights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return bookedFlights
    return bookedFlights.filter(
      (f) =>
        `${f.flightNumber} ${f.airline} ${f.originCode} ${f.originCity} ${f.destinationCode} ${f.destinationCity} ${f.date}`
          .toLowerCase()
          .includes(q) ||
        f.passengers.some((p) =>
          `${p.pnr} ${p.passenger} ${p.userEmail}`.toLowerCase().includes(q),
        ),
    )
  }, [bookedFlights, searchQuery])

  const selectedFlight = useMemo(
    () => bookedFlights.find((f) => f.key === selectedFlightKey) || null,
    [bookedFlights, selectedFlightKey],
  )

  const replaceBookingInState = (updated) => {
    setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)))
  }

  const handleScanTicket = async (code, expectedOrRestrict = false) => {
    const expected =
      typeof expectedOrRestrict === 'string'
        ? expectedOrRestrict.trim()
        : expectedOrRestrict && selectedFlight
          ? selectedFlight.flightNumber
          : ''
    const res = await scanTicketCheckIn(code, expected)
    setScanResult(res)
    if (res.booking) replaceBookingInState(res.booking)
    if (res.success) fetchAdminCheckInLogs().then(setCheckInLogs)
    setFeedback({ type: res.success ? 'success' : 'error', message: res.message })
    return res
  }

  const handleToggleCheckIn = async (booking) => {
    const res = await togglePassengerCheckIn(booking.id, !booking.checkedIn)
    if (res.booking) {
      replaceBookingInState(res.booking)
      setScanResult((prev) =>
        prev?.booking?.id === res.booking.id
          ? {
              ...prev,
              success: Boolean(res.booking.checkedIn),
              alreadyCheckedIn: false,
              message: res.message,
              booking: res.booking,
            }
          : prev,
      )
    }
    if (res.success) fetchAdminCheckInLogs().then(setCheckInLogs)
    setFeedback({ type: res.success ? 'success' : 'error', message: res.message })
  }

  const handleStatusChange = async (id, status) => {
    const res = await updateAdminBookingStatus(id, status)
    if (res.booking) replaceBookingInState(res.booking)
    if (res.success) fetchAdminCheckInLogs().then(setCheckInLogs)
    setFeedback({ type: res.success ? 'success' : 'error', message: res.message })
  }

  const summary = useMemo(() => {
    const totalPassengers = bookings.length
    const came = bookings.filter((b) => b.status !== 'cancelled' && b.checkedIn).length
    const cancelled = bookings.filter((b) => b.status === 'cancelled').length
    const notCame = totalPassengers - came - cancelled
    return {
      flightCount: bookedFlights.length,
      totalPassengers,
      came,
      notCame,
    }
  }, [bookings, bookedFlights])

  return (
    <AdminBookingsContext.Provider
      value={{
        bookings,
        bookedFlights,
        filteredFlights,
        selectedFlight,
        checkInLogs,
        summary,
        isLoading,
        searchQuery,
        setSearchQuery,
        selectedFlightKey,
        openFlight: (key) => setSelectedFlightKey(key),
        closeFlight: () => setSelectedFlightKey(null),
        isScannerOpen,
        openScanner: () => setIsScannerOpen(true),
        closeScanner: () => {
          setIsScannerOpen(false)
          setScanResult(null)
        },
        scanResult,
        clearScanResult: () => setScanResult(null),
        feedback,
        dismissFeedback: () => setFeedback(null),
        reloadBookings,
        handleScanTicket,
        handleToggleCheckIn,
        handleStatusChange,
      }}
    >
      {children}
    </AdminBookingsContext.Provider>
  )
}
