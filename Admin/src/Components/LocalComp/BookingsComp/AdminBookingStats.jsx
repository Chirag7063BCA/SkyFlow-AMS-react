import { Plane, UserCheck, UserX, Users } from 'lucide-react'
import { useAdminBookings } from '../../../context/useAdminBookings.js'
import './BookingsStyles/AdminBookingStats.css'

export default function AdminBookingStats() {
  const { summary, selectedFlight } = useAdminBookings()
  if (selectedFlight) return null

  const cards = [
    { label: 'Booked Flights', value: summary.flightCount, hint: 'Active schedules with passengers', Icon: Plane },
    { label: 'Total Passengers', value: summary.totalPassengers, hint: 'Booked across all flights', Icon: Users },
    { label: 'Checked In (Came)', value: summary.came, hint: 'Verified via ticket or desk', Icon: UserCheck },
    { label: 'Pending (Not Came)', value: summary.notCame, hint: 'Awaiting boarding check-in', Icon: UserX },
  ]

  return (
    <div className="ab-stats">
      {cards.map((card) => {
        const Icon = card.Icon
        return (
          <div className="ab-stats__card" key={card.label}>
            <div className="ab-stats__head">
              <span className="ab-stats__label">{card.label}</span>
              <Icon size={16} className="ab-stats__icon" aria-hidden="true" />
            </div>
            <strong className="ab-stats__value">{card.value}</strong>
            <small className="ab-stats__hint">{card.hint}</small>
          </div>
        )
      })}
    </div>
  )
}
