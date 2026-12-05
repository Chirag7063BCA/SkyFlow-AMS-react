import { Link } from 'react-router-dom'
import StatusPill from './StatusPill.jsx'

export default function RecentBookingsCard({ bookings, loading }) {
  const recent = bookings.slice(0, 5)

  return (
    <section className="dash-card" aria-label="Recent bookings">
      <div className="dash-card__head">
        <h2>Recent Bookings</h2>
        <Link className="dash-card__link" to="/admin/bookings">
          View all →
        </Link>
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>PNR</th>
              <th>Passenger</th>
              <th>Route</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {recent.length > 0 ? (
              recent.map((b, idx) => (
                <tr key={b.id || b.pnr || idx}>
                  <td>{b.pnr || '—'}</td>
                  <td>{b.passenger || b.userEmail || 'Guest'}</td>
                  <td>
                    {b.origin?.code || '—'} → {b.destination?.code || '—'}
                  </td>
                  <td>
                    ₹{(Number(b.totalAmount) || 0).toLocaleString('en-IN')}
                  </td>
                  <td>
                    <StatusPill status={b.status} />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="dash-empty">
                  {loading ? 'Loading bookings…' : 'No bookings recorded yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
