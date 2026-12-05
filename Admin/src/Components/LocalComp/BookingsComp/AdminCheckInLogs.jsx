import { History } from 'lucide-react'
import { useAdminBookings } from '../../../context/useAdminBookings.js'
import './BookingsStyles/AdminCheckInLogs.css'

export default function AdminCheckInLogs() {
  const { checkInLogs, selectedFlight } = useAdminBookings()
  if (selectedFlight || !checkInLogs.length) return null

  return (
    <div className="ab-logs">
      <div className="ab-logs__head">
        <History size={16} aria-hidden="true" />
        <h3>Recent Admin Check-In Activity (DB: admin_checkins)</h3>
      </div>

      <div className="ab-logs__list">
        {checkInLogs.slice(0, 8).map((log) => (
          <div className="ab-logs__item" key={log.id}>
            <span className="ab-logs__pnr">{log.pnr}</span>
            <strong>{log.passengerName}</strong>
            <span className="ab-logs__flight">{log.flightNumber}</span>
            <span className="ab-logs__action">{log.action}</span>
            <small>
              {log.createdAt
                ? new Date(log.createdAt).toLocaleString([], {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : ''}
            </small>
          </div>
        ))}
      </div>
    </div>
  )
}
