import { getCabinSeatTotal } from './flightFormHelpers.js'

const SEAT_FIELDS = [
  { key: 'totalSeats', label: 'Total Seats *', min: 1, max: 850 },
  { key: 'economySeats', label: 'Economy Seats', min: 0 },
  { key: 'premiumEconomySeats', label: 'Premium Eco Seats', min: 0 },
  { key: 'businessSeats', label: 'Business Seats', min: 0 },
  { key: 'firstClassSeats', label: 'First Class Seats', min: 0 },
]

const FARE_FIELDS = [
  { key: 'economyFare', label: 'Economy Fare (INR ₹) *', isEconomy: true },
  { key: 'premiumEconomyFare', label: 'Premium Eco Fare (₹)' },
  { key: 'businessFare', label: 'Business Fare (₹)' },
  { key: 'firstClassFare', label: 'First Class Fare (₹)' },
]

export default function AdminFlightPricingSection({
  form,
  onNumberChange,
  onEconomyFareChange,
  onMatchTotal,
}) {
  const cabinSeatTotal = getCabinSeatTotal(form)
  const unallocatedSeats = Math.max(0, Number(form.totalSeats || 0) - cabinSeatTotal)
  const isOverCapacity = cabinSeatTotal > Number(form.totalSeats || 0)

  const pct = (count) =>
    Number(form.totalSeats) > 0
      ? Math.min(100, Math.round((Number(count || 0) / Number(form.totalSeats)) * 100))
      : 0

  return (
    <div className="af-form__section">
      <div className="af-form__seat-header">
        <h3>3. Seats Capacity &amp; Cabin Fares (INR ₹)</h3>
        <div className="af-form__seat-summary">
          <span className={isOverCapacity ? 'is-danger' : ''}>
            Allocated: <strong>{cabinSeatTotal}</strong> / {form.totalSeats} seats
            {!isOverCapacity && unallocatedSeats > 0 && ` (${unallocatedSeats} free)`}
          </span>
          <button
            type="button"
            className="af-form__sync-btn"
            onClick={() => onMatchTotal(cabinSeatTotal)}
          >
            Match Total
          </button>
        </div>
      </div>

      <div className="af-seat-bar" aria-hidden="true">
        <div className="af-seat-bar__eco" style={{ width: `${pct(form.economySeats)}%` }} />
        <div className="af-seat-bar__prem" style={{ width: `${pct(form.premiumEconomySeats)}%` }} />
        <div className="af-seat-bar__bus" style={{ width: `${pct(form.businessSeats)}%` }} />
        <div className="af-seat-bar__first" style={{ width: `${pct(form.firstClassSeats)}%` }} />
      </div>

      <div className="af-form__grid af-form__grid--5">
        {SEAT_FIELDS.map((field) => (
          <label className="af-field" key={field.key}>
            <span>{field.label}</span>
            <input
              type="number"
              min={field.min}
              max={field.max}
              value={form[field.key]}
              onChange={(e) => onNumberChange(field.key, e.target.value)}
            />
          </label>
        ))}
      </div>

      <div className="af-form__grid af-form__grid--4">
        {FARE_FIELDS.map((field) => (
          <label className="af-field" key={field.key}>
            <span>{field.label}</span>
            <input
              type="number"
              min="1"
              value={form[field.key]}
              onChange={(e) =>
                field.isEconomy
                  ? onEconomyFareChange(e.target.value)
                  : onNumberChange(field.key, e.target.value)
              }
            />
          </label>
        ))}
      </div>
    </div>
  )
}
