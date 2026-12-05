import {
  useEffect,
  useMemo,
  useState,
} from 'react'
import { AdminFlightsContext } from './useAdminFlights.js'
import {
  deleteAdminFlight,
  fetchAdminAirports,
  fetchAdminFlights,
  getAdminAirportsSync,
  getAdminFlightsSync,
  releaseAdminFlight,
  updateAdminFlight,
  updateAdminFlightStatus,
} from '../services/index.js'

const INITIAL_FILTERS = {
  query: '',
  airline: '',
  status: '',
}

export function AdminFlightsProvider({ children }) {
  const [flights, setFlights] = useState(() => getAdminFlightsSync())
  const [airports, setAirports] = useState(() => getAdminAirportsSync())
  const [isLoading, setIsLoading] = useState(
    () => getAdminFlightsSync().length === 0,
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(true)
  const [editingFlight, setEditingFlight] = useState(null)
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    let active = true
    let lastSyncAt = Date.now()

    Promise.all([fetchAdminFlights(), fetchAdminAirports()]).then(
      ([flightsRes, airportsList]) => {
        if (!active) return
        lastSyncAt = Date.now()
        if (flightsRes.success) {
          setFlights(flightsRes.flights)
        } else if (flightsRes.message) {
          setFeedback({ type: 'error', message: flightsRes.message })
        }
        setAirports(airportsList)
        setIsLoading(false)
      },
    )

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastSyncAt < 20000) return
      lastSyncAt = Date.now()
      fetchAdminFlights().then((flightsRes) => {
        if (active && flightsRes.success) setFlights(flightsRes.flights)
      })
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  const airlines = useMemo(
    () => [...new Set(flights.map((f) => f.airline).filter(Boolean))].sort(),
    [flights],
  )

  const filteredFlights = useMemo(() => {
    const q = filters.query.trim().toLowerCase()
    return flights.filter((flight) => {
      const matchesQuery =
        !q ||
        `${flight.flightNumber} ${flight.airline} ${flight.originCity} ${flight.destinationCity} ${flight.fromAirportCode} ${flight.toAirportCode}`
          .toLowerCase()
          .includes(q)
      const matchesAirline = !filters.airline || flight.airline === filters.airline
      const matchesStatus =
        !filters.status ||
        String(flight.status || '').toLowerCase() ===
          filters.status.toLowerCase()

      return matchesQuery && matchesAirline && matchesStatus
    })
  }, [flights, filters])

  const handleSubmitFlight = async (payload) => {
    setIsSubmitting(true)
    const isEdit = Boolean(editingFlight)
    const res = isEdit
      ? await updateAdminFlight(editingFlight.id, payload)
      : await releaseAdminFlight(payload)
    setIsSubmitting(false)

    if (!res.success) {
      setFeedback({ type: 'error', message: res.message })
      return
    }

    if (res.flight) {
      setFlights((prev) =>
        isEdit
          ? prev.map((f) => (f.id === res.flight.id ? res.flight : f))
          : [res.flight, ...prev],
      )
    }
    setFeedback({ type: 'success', message: res.message })
    setEditingFlight(null)
  }

  const handleStatusChange = async (id, status) => {
    const res = await updateAdminFlightStatus(id, status)
    if (!res.success) {
      setFeedback({ type: 'error', message: res.message })
      return
    }
    setFlights((prev) =>
      prev.map((flight) => (flight.id === id ? { ...flight, status } : flight)),
    )
    setFeedback({ type: 'success', message: res.message })
  }

  const handleDeleteFlight = async (flight) => {
    const res = await deleteAdminFlight(flight.id)
    if (!res.success) {
      setFeedback({ type: 'error', message: res.message })
      return
    }
    setFlights((prev) => prev.filter((item) => item.id !== flight.id))
    if (editingFlight?.id === flight.id) setEditingFlight(null)
    setFeedback({ type: 'success', message: res.message })
  }

  const toggleForm = () => {
    if (isFormOpen) setEditingFlight(null)
    setIsFormOpen((open) => !open)
  }

  const startEditFlight = (flight) => {
    setEditingFlight(flight)
    setIsFormOpen(true)
  }

  const changeFilter = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }))
  }

  const resetFilters = () => setFilters(INITIAL_FILTERS)

  const value = {
    flights,
    filteredFlights,
    airports,
    airlines,
    isLoading,
    isSubmitting,
    isFormOpen,
    editingFlight,
    filters,
    feedback,
    toggleForm,
    dismissFeedback: () => setFeedback(null),
    startEditFlight,
    cancelEdit: () => setEditingFlight(null),
    changeFilter,
    resetFilters,
    handleSubmitFlight,
    handleStatusChange,
    handleDeleteFlight,
  }

  return (
    <AdminFlightsContext.Provider value={value}>
      {children}
    </AdminFlightsContext.Provider>
  )
}
