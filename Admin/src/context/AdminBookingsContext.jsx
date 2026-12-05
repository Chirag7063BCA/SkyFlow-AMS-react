import { useCallback, useEffect, useMemo, useState } from 'react'
import { AdminBookingsContext } from './useAdminBookings.js'
import {
  fetchAdminBookings,
  fetchAdminCheckInLogs,
  fetchAdminFlights,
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

function mergeEndedFlights(historyFlights, bookedFlights) {
  const result = []
  const usedBookedKeys = new Set()
  const bookedByFlightNum = new Map()

  for (const b of bookedFlights) {
    const num = String(b.flightNumber || '').trim().toUpperCase()
    if (!bookedByFlightNum.has(num)) bookedByFlightNum.set(num, [])
    bookedByFlightNum.get(num).push(b)
  }

  for (const fl of historyFlights) {
    const flNum = String(fl.flightNumber || '').trim().toUpperCase()
    const candidates = bookedByFlightNum.get(flNum) || []
    const matched =
      candidates.find((b) => !fl.departureDate || b.date === fl.departureDate) ||
      candidates[0] ||
      null

    if (matched) usedBookedKeys.add(matched.key)

    result.push({
      id: `flight-${fl.id || flNum}`,
      flightNumber: fl.flightNumber || '—',
      airline: fl.airline || 'SkyFlow Air',
      originCode: fl.fromAirportCode || '—',
      originCity: fl.originCity || '',
      destinationCode: fl.toAirportCode || '—',
      destinationCity: fl.destinationCity || '',
      date: fl.departureDate || matched?.date || 'Ended',
      time: fl.departureTime
        ? `${fl.departureTime}${fl.arrivalTime ? ` – ${fl.arrivalTime}` : ''}`
        : matched?.time || 'Ended',
      status: fl.status || 'Completed',
      aircraft: fl.aircraft || '',
      bookedFlightKey: matched?.key || null,
      totalCount: matched?.totalCount || 0,
      cameCount: matched?.cameCount || 0,
      notCameCount: matched?.notCameCount || 0,
      cancelledCount: matched?.cancelledCount || 0,
    })
  }

  for (const b of bookedFlights) {
    if (usedBookedKeys.has(b.key)) continue
    const allEnded =
      b.passengers.length > 0 &&
      b.passengers.every(
        (p) => p.status === 'completed' || p.status === 'missed' || p.status === 'cancelled',
      )
    if (!allEnded) continue

    const allCancelled = b.cancelledCount === b.totalCount
    result.push({
      id: `booked-${b.key}`,
      flightNumber: b.flightNumber,
      airline: b.airline,
      originCode: b.originCode,
      originCity: b.originCity,
      destinationCode: b.destinationCode,
      destinationCity: b.destinationCity,
      date: b.date,
      time: b.time,
      status: allCancelled ? 'Cancelled' : 'Completed',
      aircraft: '',
      bookedFlightKey: b.key,
      totalCount: b.totalCount,
      cameCount: b.cameCount,
      notCameCount: b.notCameCount,
      cancelledCount: b.cancelledCount,
    })
  }

  return result
}

export function AdminBookingsProvider({ children }) {
  const [bookings, setBookings] = useState(() => getAdminBookingsSync())
  const [historyFlights, setHistoryFlights] = useState([])
  const [checkInLogs, setCheckInLogs] = useState([])
  const [isLoading, setIsLoading] = useState(() => getAdminBookingsSync().length === 0)
  const [selectedFlightKey, setSelectedFlightKey] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isScannerOpen, setIsScannerOpen] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const reloadBookings = useCallback(async () => {
    const [res, logs, endedRes] = await Promise.all([
      fetchAdminBookings(),
      fetchAdminCheckInLogs(),
      fetchAdminFlights({ bucket: 'history' }),
    ])
    if (res.success) setBookings(res.bookings)
    else if (res.message) setFeedback({ type: 'error', message: res.message })
    if (endedRes.success) setHistoryFlights(endedRes.flights)
    setCheckInLogs(logs)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    let lastSyncAt = Date.now()
    const timer = setTimeout(() => {
      reloadBookings()
    }, 0)

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastSyncAt < 20000) return
      lastSyncAt = Date.now()
      reloadBookings()
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [reloadBookings])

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

  const endedFlights = useMemo(
    () => mergeEndedFlights(historyFlights, bookedFlights),
    [historyFlights, bookedFlights],
  )

  const filteredEndedFlights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return endedFlights
    return endedFlights.filter((f) =>
      `${f.flightNumber} ${f.airline} ${f.originCode} ${f.originCity} ${f.destinationCode} ${f.destinationCity} ${f.date} ${f.status}`
        .toLowerCase()
        .includes(q),
    )
  }, [endedFlights, searchQuery])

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
        endedFlights: filteredEndedFlights,
        selectedFlight,
        checkInLogs,
        summary,
        isLoading,
        searchQuery,
        setSearchQuery,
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
