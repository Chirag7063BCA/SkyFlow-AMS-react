import { ArrowRight } from 'lucide-react'
import { parseStopDetails, STATUS_OPTIONS } from './FlightFormParts/flightFormHelpers.js'

const formatInr = (flight, rawAmount) => {
  if (rawAmount === null || rawAmount === undefined) return '—'
  const isInr =
    flight.currency === 'INR' || String(flight.fare || '').startsWith('₹')
  const inrValue = isInr ? Number(rawAmount) : Math.round(Number(rawAmount) * 83.5)
  return `₹${inrValue.toLocaleString('en-IN')}`
}

export default function AdminFlightCard({
  flight,
  onEdit,
  onStatusChange,
  onDelete,
}) {
  const statusSlug = String(flight.status || 'scheduled')
    .toLowerCase()
    .replace(/\s+/g, '-')
  const stopsCount = flight.stops ?? (flight.nonStop === false ? 1 : 0)
  const stopsLabel =
    stopsCount === 0 ? 'Non-stop' : `${stopsCount} ${stopsCount === 1 ? 'Stop' : 'Stops'}`
  const stopovers = parseStopDetails(flight.stopDetails)
  const baseNumeric =
    flight.economyFare ??
    Number.parseInt(String(flight.fare || '0').replace(/[^0-9]/g, ''), 10)

  return (
    <article className="af-card">
      <div className="af-card__main">
        <div className="af-card__identity">
          <span className="af-card__number">{flight.flightNumber}</span>
          <strong className="af-card__airline">{flight.airline}</strong>
          {flight.aircraft && <span className="af-card__aircraft">{flight.aircraft}</span>}
          <span className="af-card__trip">One Way</span>
        </div>

        <div className="af-card__route">
          <div>
            <strong>{flight.fromAirportCode}</strong>
            <span>{flight.originCity}</span>
          </div>
          <div className="af-card__arrow">
            <small>{flight.duration || '—'}</small>
            <span>
              <ArrowRight size={15} aria-hidden="true" />
            </span>
            <small>{stopsLabel}</small>
          </div>
          <div>
            <strong>{flight.toAirportCode}</strong>
            <span>{flight.destinationCity}</span>
          </div>
        </div>

        <div className="af-card__schedule">
          <span>
            {flight.departureTime} – {flight.arrivalTime}
          </span>
          {flight.departureDate && <small>Date: {flight.departureDate}</small>}
        </div>
      </div>

      {stopovers.length > 0 && (
        <div className="af-card__stopovers">
          <strong>Stops:</strong>
          {stopovers.map((stop, idx) => (
            <span className="af-card__stop-pill" key={`${stop.iata}-${idx}`}>
              Stop {idx + 1}: {stop.city}
              {stop.state ? `, ${stop.state}` : ''} ·{' '}
              {stop.airportName ? `${stop.airportName} ` : ''}({stop.iata})
              {stop.layover ? ` · ${stop.layover}` : ''}
            </span>
          ))}
        </div>
      )}

      <div className="af-card__details">
        <div className="af-card__seats">
          <span>
            <strong>Total Seats:</strong> {flight.totalSeats ?? 180}
          </span>
          <span>
            Eco: {flight.economySeats ?? '—'} · Prem: {flight.premiumEconomySeats ?? '—'} · Bus:{' '}
            {flight.businessSeats ?? '—'} · First: {flight.firstClassSeats ?? '—'}
          </span>
        </div>

        <div className="af-card__fares">
          <span>
            Economy: <strong>{formatInr(flight, baseNumeric)}</strong>
          </span>
          {(flight.businessFare || flight.firstClassFare) && (
            <small>
              Bus: {formatInr(flight, flight.businessFare)} · First:{' '}
              {formatInr(flight, flight.firstClassFare)}
            </small>
          )}
        </div>

        <div className="af-card__actions">
          <select
            className={`af-card__status is-${statusSlug}`}
            aria-label={`Change status for ${flight.flightNumber}`}
            value={flight.status || 'Scheduled'}
            onChange={(e) => onStatusChange?.(flight.id, e.target.value)}
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <button type="button" className="af-card__btn" onClick={() => onEdit?.(flight)}>
            Edit
          </button>

          <button
            type="button"
            className="af-card__btn is-danger"
            onClick={() => onDelete?.(flight)}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  )
}
