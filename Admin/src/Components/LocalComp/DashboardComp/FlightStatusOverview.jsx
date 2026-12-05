const STATUS_LIST = [
  'Scheduled',
  'On Time',
  'Boarding',
  'Delayed',
  'Landed',
  'Completed',
  'Cancelled',
]

export default function FlightStatusOverview({ flights }) {
  const total = flights.length

  return (
    <section className="dash-card" aria-label="Flight status breakdown">
      <div className="dash-card__head">
        <h2>Flight Status Breakdown</h2>
      </div>

      <div className="dash-bars">
        {STATUS_LIST.map((label) => {
          const count = flights.filter(
            (f) => String(f.status || '').toLowerCase() === label.toLowerCase(),
          ).length
          const pct = total > 0 ? Math.round((count / total) * 100) : 0

          return (
            <div className="dash-bar-row" key={label}>
              <div className="dash-bar-row__top">
                <span>{label}</span>
                <span>
                  {count} ({pct}%)
                </span>
              </div>
              <div className="dash-bar-track">
                <div className="dash-bar-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
