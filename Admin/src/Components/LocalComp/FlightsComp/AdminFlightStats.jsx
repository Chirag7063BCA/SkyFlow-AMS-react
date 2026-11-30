import { useAdminFlights } from '../../../context/useAdminFlights.js'
import './FlightsStyles/AdminFlightStats.css'

export default function AdminFlightStats({ flights: propFlights }) {
  const ctx = useAdminFlights()
  const flights = propFlights ?? ctx?.flights ?? []
  const totalFlights = flights.length
  const liveCount = flights.filter((f) => {
    const status = String(f.status || '').toLowerCase()
    return status === 'on time' || status === 'boarding' || status === 'scheduled'
  }).length

  const totalSeats = flights.reduce(
    (sum, f) => sum + (Number(f.totalSeats) || 180),
    0,
  )

  const airlineCount = new Set(
    flights.map((f) => f.airline).filter(Boolean),
  ).size

  const cards = [
    { label: 'Total DB Flights', value: totalFlights, hint: 'Listed on Client portal' },
    { label: 'Active Schedules', value: liveCount, hint: 'Scheduled, On Time, Boarding' },
    { label: 'Total Seat Capacity', value: totalSeats.toLocaleString(), hint: 'Across all cabins' },
    { label: 'Partner Airlines', value: airlineCount, hint: 'Operating carriers' },
  ]

  return (
    <div className="af-stats" aria-label="Flight inventory summary">
      {cards.map((card) => (
        <article className="af-stats__card" key={card.label}>
          <span className="af-stats__label">{card.label}</span>
          <strong className="af-stats__value">{card.value}</strong>
          <small className="af-stats__hint">{card.hint}</small>
        </article>
      ))}
    </div>
  )
}
