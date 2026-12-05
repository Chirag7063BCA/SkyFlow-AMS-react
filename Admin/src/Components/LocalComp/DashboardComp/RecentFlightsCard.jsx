import { Link } from 'react-router-dom'
import StatusPill from './StatusPill.jsx'

export default function RecentFlightsCard({ flights, loading }) {
  const active = flights
    .filter((f) => {
      const s = String(f.status || '').toLowerCase()
      return s !== 'completed' && s !== 'landed' && s !== 'cancelled'
    })
    .slice(0, 5)

  return (
    <section className="dash-card" aria-label="Active flights">
      <div className="dash-card__head">
        <h2>Active Flights Snapshot</h2>
        <Link className="dash-card__link" to="/admin/flights">
          Manage flights →
        </Link>
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>Flight</th>
              <th>Airline</th>
              <th>Route</th>
              <th>Departure</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {active.length > 0 ? (
              active.map((f, idx) => (
                <tr key={f.id || f.flightNumber || idx}>
                  <td>{f.flightNumber || '—'}</td>
                  <td>{f.airline || '—'}</td>
                  <td>
                    {f.fromAirportCode || '—'} → {f.toAirportCode || '—'}
                  </td>
                  <td>{f.departureTime || '—'}</td>
                  <td>
                    <StatusPill status={f.status} />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="dash-empty">
                  {loading ? 'Loading flights…' : 'No active flights found.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
