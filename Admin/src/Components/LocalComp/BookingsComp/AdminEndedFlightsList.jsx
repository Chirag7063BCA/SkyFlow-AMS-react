import { useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, ChevronRight, PlaneLanding, UserCheck, UserX } from 'lucide-react'
import { useAdminBookings } from '../../../context/useAdminBookings.js'
import './BookingsStyles/AdminEndedFlightsList.css'

const PAGE_SIZE = 12

const FILTER_TABS = [
  { id: 'all', label: 'All Ended' },
  { id: 'completed', label: 'Done / Landed' },
  { id: 'cancelled', label: 'Cancelled' },
]

export default function AdminEndedFlightsList() {
  const { endedFlights, selectedFlight, isLoading, openFlight } = useAdminBookings()
  const [filterMode, setFilterMode] = useState('all')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const filteredFlights = useMemo(() => {
    if (filterMode === 'all') return endedFlights
    return endedFlights.filter((flight) => {
      const isCancelled = String(flight.status || '').toLowerCase() === 'cancelled'
      return filterMode === 'cancelled' ? isCancelled : !isCancelled
    })
  }, [endedFlights, filterMode])

  const visibleFlights = filteredFlights.slice(0, visibleCount)
  const remaining = filteredFlights.length - visibleFlights.length

  if (selectedFlight) return null

  return (
    <section className="ab-ended" aria-label="Done, landed, and ended flights">
      <div className="ab-ended__head">
        <div className="ab-ended__title">
          <PlaneLanding size={17} aria-hidden="true" />
          <div>
            <h3>Done, Landed &amp; Ended Flights</h3>
            <p>All flights marked Landed, Completed, Cancelled, or past departure date</p>
          </div>
        </div>

        <div className="ab-ended__controls">
          <span className="ab-ended__count">{filteredFlights.length} flights</span>
          <div className="ab-ended__tabs">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`ab-ended__tab ${filterMode === tab.id ? 'is-active' : ''}`}
                onClick={() => {
                  setFilterMode(tab.id)
                  setVisibleCount(PAGE_SIZE)
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading && visibleFlights.length === 0 ? (
        <p className="ab-ended__empty">Loading completed and landed flights...</p>
      ) : visibleFlights.length === 0 ? (
        <p className="ab-ended__empty">
          No done, landed, or ended flights found. Mark a flight as Landed or Completed in Flights
          to archive it here.
        </p>
      ) : (
        <div className="ab-ended__list">
          {visibleFlights.map((flight) => {
            const isCancelled = String(flight.status || '').toLowerCase() === 'cancelled'
            const hasBookings = Boolean(flight.bookedFlightKey)

            return (
              <div
                key={flight.id}
                className={`ab-ended__row ${hasBookings ? 'is-clickable' : ''}`}
                onClick={hasBookings ? () => openFlight(flight.bookedFlightKey) : undefined}
                role={hasBookings ? 'button' : undefined}
                tabIndex={hasBookings ? 0 : undefined}
                onKeyDown={
                  hasBookings
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          openFlight(flight.bookedFlightKey)
                        }
                      }
                    : undefined
                }
              >
                <div className="ab-ended__identity">
                  <span className="ab-ended__num">{flight.flightNumber}</span>
                  <div>
                    <strong>{flight.airline}</strong>
                    <small>
                      {flight.date} · {flight.time}
                    </small>
                  </div>
                </div>

                <div className="ab-ended__route">
                  <span>{flight.originCode}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                  <span>{flight.destinationCode}</span>
                  <small>
                    {flight.originCity} to {flight.destinationCity}
                  </small>
                </div>

                <div className="ab-ended__meta">
                  <span className={`ab-ended__status ${isCancelled ? 'is-cancelled' : 'is-done'}`}>
                    <CheckCircle2 size={13} aria-hidden="true" />
                    {flight.status || 'Completed'}
                  </span>

                  {hasBookings ? (
                    <div className="ab-ended__counts">
                      <span className="ab-ended__pill is-in">
                        <UserCheck size={12} aria-hidden="true" />
                        {flight.cameCount} Came
                      </span>
                      <span className="ab-ended__pill is-miss">
                        <UserX size={12} aria-hidden="true" />
                        {flight.notCameCount} Missed
                      </span>
                    </div>
                  ) : (
                    <small className="ab-ended__nobook">No passenger bookings</small>
                  )}
                </div>

                {hasBookings && (
                  <div className="ab-ended__action">
                    <span>Manifest</span>
                    <ChevronRight size={15} aria-hidden="true" />
                  </div>
                )}
              </div>
            )
          })}

          {remaining > 0 && (
            <button
              type="button"
              className="ab-ended__more"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            >
              Show More Ended Flights ({remaining} remaining)
            </button>
          )}
        </div>
      )}
    </section>
  )
}
