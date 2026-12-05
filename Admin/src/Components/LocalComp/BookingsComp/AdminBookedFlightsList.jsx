import { ArrowRight, ChevronRight, Search, UserCheck, UserX, Users } from 'lucide-react'
import { useAdminBookings } from '../../../context/useAdminBookings.js'
import './BookingsStyles/AdminBookedFlightsList.css'

export default function AdminBookedFlightsList() {
  const {
    filteredFlights,
    selectedFlight,
    isLoading,
    searchQuery,
    setSearchQuery,
    openFlight,
  } = useAdminBookings()

  if (selectedFlight) return null

  return (
    <div className="ab-flights-wrap">
      <div className="ab-flights-search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search booked flight number, route, passenger name, or PNR..."
          aria-label="Search booked flights"
        />
      </div>

      {isLoading && filteredFlights.length === 0 ? (
        <div className="ab-flights-empty">
          <p>Loading booked flights from database...</p>
        </div>
      ) : filteredFlights.length === 0 ? (
        <div className="ab-flights-empty">
          <h3>No Booked Flights Found</h3>
          <p>Bookings made on the Client portal will appear here automatically.</p>
        </div>
      ) : (
        <div className="ab-flights-list">
          {filteredFlights.map((flight) => (
            <div
              className="ab-flight-row"
              key={flight.key}
              onClick={() => openFlight(flight.key)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  openFlight(flight.key)
                }
              }}
            >
              <div className="ab-flight-row__identity">
                <span className="ab-flight-row__num">{flight.flightNumber}</span>
                <div className="ab-flight-row__meta">
                  <strong>{flight.airline}</strong>
                  <small>{flight.date} · {flight.time}</small>
                </div>
              </div>

              <div className="ab-flight-row__route">
                <span>{flight.originCode}</span>
                <ArrowRight size={15} className="ab-flight-row__arrow" aria-hidden="true" />
                <span>{flight.destinationCode}</span>
                <small>{flight.originCity} to {flight.destinationCity}</small>
              </div>

              <div className="ab-flight-row__counts">
                <span className="ab-count-pill is-total">
                  <Users size={13} aria-hidden="true" />
                  {flight.totalCount} Booked
                </span>
                <span className="ab-count-pill is-came">
                  <UserCheck size={13} aria-hidden="true" />
                  {flight.cameCount} Came
                </span>
                <span className="ab-count-pill is-pending">
                  <UserX size={13} aria-hidden="true" />
                  {flight.notCameCount} Not Came
                </span>
              </div>

              <div className="ab-flight-row__action">
                <span>View Passengers</span>
                <ChevronRight size={16} aria-hidden="true" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
