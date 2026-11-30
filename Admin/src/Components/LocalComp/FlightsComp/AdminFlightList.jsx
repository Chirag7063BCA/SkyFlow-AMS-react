import { useState } from 'react'
import { useAdminFlights } from '../../../context/useAdminFlights.js'
import AdminFlightCard from './AdminFlightCard.jsx'
import './FlightsStyles/AdminFlightList.css'

const PAGE_SIZE = 20

export default function AdminFlightList({
  flights: propFlights,
  isLoading: propIsLoading,
  onEdit: propOnEdit,
  onStatusChange: propOnStatusChange,
  onDelete: propOnDelete,
}) {
  const ctx = useAdminFlights()
  const flights = propFlights ?? ctx?.filteredFlights ?? []
  const isLoading = propIsLoading ?? ctx?.isLoading ?? false
  const onEdit = propOnEdit ?? ctx?.startEditFlight
  const onStatusChange = propOnStatusChange ?? ctx?.handleStatusChange
  const onDelete = propOnDelete ?? ctx?.handleDeleteFlight
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  if (isLoading && flights.length === 0) {
    return (
      <div className="af-list__empty">
        <p>Loading flights from database...</p>
      </div>
    )
  }

  if (!flights.length) {
    return (
      <div className="af-list__empty">
        <h3>No Flights Found</h3>
        <p>Adjust your filters or release a new flight above.</p>
      </div>
    )
  }

  const visibleFlights = flights.slice(0, visibleCount)
  const remaining = flights.length - visibleFlights.length

  return (
    <div className="af-list" aria-label="Released flights list">
      {visibleFlights.map((flight) => (
        <AdminFlightCard
          key={flight.id || flight.flightNumber}
          flight={flight}
          onEdit={onEdit}
          onStatusChange={onStatusChange}
          onDelete={onDelete}
        />
      ))}

      {remaining > 0 && (
        <button
          type="button"
          className="af-list__more"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
        >
          Show More Flights ({remaining} remaining)
        </button>
      )}
    </div>
  )
}
