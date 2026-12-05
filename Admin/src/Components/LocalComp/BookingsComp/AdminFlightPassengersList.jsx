import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Clock, Mail, Phone, ShieldCheck, UserCheck, UserX } from 'lucide-react'
import { useAdminBookings } from '../../../context/useAdminBookings.js'
import './BookingsStyles/AdminFlightPassengersList.css'

const BOOKING_STATUS_OPTIONS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'missed', label: 'Missed' },
  { value: 'cancelled', label: 'Cancelled' },
]

const ATTENDANCE_FILTERS = [
  { id: 'all', label: 'All Passengers' },
  { id: 'came', label: 'Came (Checked In)' },
  { id: 'not_came', label: 'Not Came' },
]

function formatDocNumber(type, number) {
  const clean = String(number || '').trim()
  if (!clean) return 'Not provided'
  const label = String(type || 'ID').toUpperCase()
  return `${label}: ${clean}`
}

function formatCheckInTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function getContactPhone(booking) {
  if (!booking?.contactJson) return ''
  try {
    const parsed = JSON.parse(booking.contactJson)
    return parsed?.phone ? `${parsed.countryCode || ''} ${parsed.phone}`.trim() : ''
  } catch {
    return ''
  }
}

export default function AdminFlightPassengersList() {
  const {
    selectedFlight,
    closeFlight,
    handleToggleCheckIn,
    handleStatusChange,
  } = useAdminBookings()
  const [filterMode, setFilterMode] = useState('all')

  if (!selectedFlight) return null

  const activeTotal = Math.max(0, selectedFlight.totalCount - selectedFlight.cancelledCount)
  const attendancePct = activeTotal > 0 ? Math.round((selectedFlight.cameCount / activeTotal) * 100) : 0
  const visiblePassengers = selectedFlight.passengers.filter((p) => {
    if (filterMode === 'came') return p.checkedIn
    if (filterMode === 'not_came') return !p.checkedIn && p.status !== 'cancelled'
    return true
  })

  return (
    <div className="ab-manifest">
      <div className="ab-manifest__top">
        <button type="button" className="ab-manifest__back" onClick={closeFlight}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>All Booked Flights</span>
        </button>

        <div className="ab-manifest__flight-info">
          <span className="ab-flight-row__num">{selectedFlight.flightNumber}</span>
          <h2>
            {selectedFlight.originCity} ({selectedFlight.originCode}) to{' '}
            {selectedFlight.destinationCity} ({selectedFlight.destinationCode})
          </h2>
          <p>{selectedFlight.airline} · {selectedFlight.date} · {selectedFlight.time}</p>
        </div>

        <div className="ab-manifest__attendance">
          <div className="ab-manifest__counts">
            <span className="ab-count-pill is-came">
              <UserCheck size={14} aria-hidden="true" />
              Came: {selectedFlight.cameCount}
            </span>
            <span className="ab-count-pill is-pending">
              <UserX size={14} aria-hidden="true" />
              Not Came: {selectedFlight.notCameCount}
            </span>
          </div>
          <div className="ab-manifest__progress">
            <div className="ab-manifest__progress-fill" style={{ width: `${attendancePct}%` }} />
          </div>
          <small>{attendancePct}% boarded ({selectedFlight.cameCount} of {activeTotal} active)</small>
        </div>
      </div>

      <div className="ab-manifest__filters">
        {ATTENDANCE_FILTERS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`ab-filter-tab ${filterMode === tab.id ? 'is-active' : ''}`}
            onClick={() => setFilterMode(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="ab-passengers-list">
        {visiblePassengers.map((passenger) => {
          const phone = getContactPhone(passenger)
          const docText = formatDocNumber(
            passenger.travelDocument?.type,
            passenger.travelDocument?.number,
          )
          const isCancelled = passenger.status === 'cancelled'
          const checkInTime = formatCheckInTime(passenger.checkedInAt)

          return (
            <div
              className={`ab-passenger-row ${passenger.checkedIn ? 'is-checked-in' : ''}`}
              key={passenger.id || passenger.pnr}
            >
              <div className="ab-passenger-row__user">
                <div className="ab-passenger-row__name-line">
                  <strong>{passenger.passenger}</strong>
                  <span className="ab-pnr-tag">{passenger.pnr}</span>
                  <span className="ab-seat-tag">Seat {passenger.seat} · {passenger.travelClass}</span>
                </div>
                <div className="ab-passenger-row__contact">
                  <span>
                    <Mail size={13} aria-hidden="true" />
                    {passenger.userEmail}
                  </span>
                  {phone && (
                    <span>
                      <Phone size={13} aria-hidden="true" />
                      {phone}
                    </span>
                  )}
                </div>
              </div>

              <div className="ab-passenger-row__creds">
                <span className="ab-cred-label">
                  <ShieldCheck size={14} aria-hidden="true" />
                  Credentials
                </span>
                <strong>{docText}</strong>
              </div>

              <div className="ab-passenger-row__checkin">
                {passenger.checkedIn ? (
                  <span className="ab-checkin-badge is-in">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Came{checkInTime ? ` · ${checkInTime}` : ''}
                  </span>
                ) : (
                  <span className="ab-checkin-badge is-wait">
                    <Clock size={14} aria-hidden="true" />
                    {passenger.status === 'missed' ? 'Missed Flight' : isCancelled ? 'Cancelled' : 'Not Came Yet'}
                  </span>
                )}
                {passenger.totalAmount != null && (
                  <small className="ab-fare-note">
                    {passenger.currency === 'USD' ? '$' : '₹'}
                    {Number(passenger.totalAmount).toLocaleString('en-IN')}
                  </small>
                )}
              </div>

              <div className="ab-passenger-row__actions">
                <button
                  type="button"
                  disabled={isCancelled}
                  className={`ab-checkin-btn ${passenger.checkedIn ? 'is-undo' : ''}`}
                  onClick={() => handleToggleCheckIn(passenger)}
                >
                  {passenger.checkedIn ? 'Undo Check-In' : 'Mark Checked In'}
                </button>

                <select
                  className="ab-status-select"
                  value={passenger.status || 'upcoming'}
                  aria-label={`Status for ${passenger.pnr}`}
                  onChange={(e) => handleStatusChange(passenger.id, e.target.value)}
                >
                  {BOOKING_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
