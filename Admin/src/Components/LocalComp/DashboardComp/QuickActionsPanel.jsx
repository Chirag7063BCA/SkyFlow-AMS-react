import { Link } from 'react-router-dom'
import StatusPill from './StatusPill.jsx'

export default function QuickActionsPanel({ tickets }) {
  const recentTickets = tickets.slice(0, 3)

  return (
    <section className="dash-card" aria-label="Quick actions and support">
      <div className="dash-card__head">
        <h2>Quick Actions</h2>
      </div>

      <div className="dash-actions">
        <Link className="dash-action-btn" to="/admin/flights">
          <span>+ Manage Flights</span>
          <span>→</span>
        </Link>
        <Link className="dash-action-btn" to="/admin/users">
          <span>View Registered Users</span>
          <span>→</span>
        </Link>
        <Link className="dash-action-btn" to="/admin/bookings">
          <span>Manage Bookings</span>
          <span>→</span>
        </Link>
      </div>

      <div className="dash-tickets">
        <h3>Recent Support Tickets ({tickets.length})</h3>
        {recentTickets.length > 0 ? (
          recentTickets.map((t, idx) => (
            <div className="dash-ticket-item" key={t.id || idx}>
              <div>
                <strong>{t.subject || 'General Inquiry'}</strong>
                <span>{t.email}</span>
              </div>
              <StatusPill status={t.status} />
            </div>
          ))
        ) : (
          <p className="dash-empty">No support tickets found.</p>
        )}
      </div>
    </section>
  )
}
