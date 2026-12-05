export default function DashboardStats({
  flights,
  bookings,
  totalUsers,
}) {
  const revenue = bookings
    .filter((b) => String(b.status || '').toLowerCase() !== 'cancelled')
    .reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0)

  const activeFlights = flights.filter((f) => {
    const s = String(f.status || '').toLowerCase()
    return s !== 'completed' && s !== 'cancelled'
  }).length

  const cards = [
    {
      label: 'Total Flights',
      value: flights.length,
      hint: `${activeFlights} active schedules`,
    },
    {
      label: 'Total Bookings',
      value: bookings.length,
      hint: 'Synced with MySQL',
    },
    {
      label: 'Total Revenue',
      value: `₹${revenue.toLocaleString('en-IN')}`,
      hint: 'Confirmed bookings',
    },
    {
      label: 'Registered Users',
      value: totalUsers,
      hint: 'Standard & Google',
    },
  ]

  return (
    <section className="dash-stats" aria-label="Dashboard summary">
      {cards.map((card) => (
        <article className="dash-stat-card" key={card.label}>
          <span className="dash-stat-card__label">{card.label}</span>
          <strong className="dash-stat-card__value">{card.value}</strong>
          <small className="dash-stat-card__hint">{card.hint}</small>
        </article>
      ))}
    </section>
  )
}
