import { ArrowLeftRight } from 'lucide-react'
import AdminFlightAirportSelect from '../AdminFlightAirportSelect.jsx'
import AdminFlightStopsSection from '../AdminFlightStopsSection.jsx'
import { TRIP_TYPES } from './flightFormHelpers.js'

export default function AdminFlightRouteSection({
  form,
  airports,
  onPatchForm,
  onFieldChange,
  onTimeChange,
  onStopsCountChange,
}) {
  const swapAirports = () =>
    onPatchForm((p) => ({
      ...p,
      originCity: p.destinationCity,
      fromAirportCode: p.toAirportCode,
      destinationCity: p.originCity,
      toAirportCode: p.fromAirportCode,
    }))

  return (
    <div className="af-form__section">
      <h3>2. Route, Schedule &amp; Stops</h3>

      <div className="af-trip-pills" role="radiogroup" aria-label="Trip type">
        {TRIP_TYPES.map((type) => (
          <button
            key={type.value}
            type="button"
            disabled={!type.active}
            className={`af-trip-pill ${type.active ? 'is-active' : 'is-coming-soon'}`}
          >
            {type.value}
            {!type.active && <span className="af-trip-soon">Coming Soon</span>}
          </button>
        ))}
      </div>

      <div className="af-form__route-row">
        <AdminFlightAirportSelect
          id="admin-flight-from"
          label="From (Origin)"
          cityValue={form.originCity}
          codeValue={form.fromAirportCode}
          airports={airports}
          onSelectAirport={(airport) =>
            onPatchForm((p) => ({ ...p, originCity: airport.city, fromAirportCode: airport.iata }))
          }
          onChangeManual={(val) => onFieldChange('originCity', val)}
        />

        <button
          type="button"
          className="af-form__swap"
          onClick={swapAirports}
          aria-label="Swap origin and destination"
        >
          <ArrowLeftRight size={17} aria-hidden="true" />
        </button>

        <AdminFlightAirportSelect
          id="admin-flight-to"
          label="To (Destination)"
          cityValue={form.destinationCity}
          codeValue={form.toAirportCode}
          airports={airports}
          onSelectAirport={(airport) =>
            onPatchForm((p) => ({ ...p, destinationCity: airport.city, toAirportCode: airport.iata }))
          }
          onChangeManual={(val) => onFieldChange('destinationCity', val)}
        />
      </div>

      <div className="af-form__grid af-form__grid--4">
        <label className="af-field">
          <span>From IATA *</span>
          <input
            type="text"
            maxLength={5}
            value={form.fromAirportCode}
            placeholder="DEL"
            onChange={(e) =>
              onPatchForm((p) => ({ ...p, fromAirportCode: e.target.value.toUpperCase() }))
            }
          />
        </label>

        <label className="af-field">
          <span>To IATA *</span>
          <input
            type="text"
            maxLength={5}
            value={form.toAirportCode}
            placeholder="BOM"
            onChange={(e) =>
              onPatchForm((p) => ({ ...p, toAirportCode: e.target.value.toUpperCase() }))
            }
          />
        </label>

        <label className="af-field">
          <span>Departure Date *</span>
          <input
            type="date"
            value={form.departureDate}
            onChange={(e) => onFieldChange('departureDate', e.target.value)}
          />
        </label>

        <label className="af-field">
          <span>Stops</span>
          <select value={form.stops} onChange={(e) => onStopsCountChange(e.target.value)}>
            <option value={0}>Non-stop (0 Stops)</option>
            <option value={1}>1 Stop</option>
            <option value={2}>2 Stops</option>
            {form.stops > 2 && <option value={form.stops}>{form.stops} Stops</option>}
          </select>
        </label>

        <label className="af-field">
          <span>Departure Time *</span>
          <input
            type="time"
            value={form.departureTime24}
            onChange={(e) => onTimeChange('departureTime24', e.target.value)}
          />
        </label>

        <label className="af-field">
          <span>Arrival Time *</span>
          <input
            type="time"
            value={form.arrivalTime24}
            onChange={(e) => onTimeChange('arrivalTime24', e.target.value)}
          />
        </label>

        <label className="af-field">
          <span>Duration (Auto)</span>
          <input
            type="text"
            value={form.duration}
            readOnly
            aria-readonly="true"
            title="Auto-calculated from route distance, layovers, and schedule times"
          />
          <small className="af-field__hint">Auto-calculated from route &amp; schedule</small>
        </label>
      </div>

      <AdminFlightStopsSection
        stopList={form.stopList}
        airports={airports}
        onUpdateStop={(index, updated) =>
          onPatchForm((p) => ({
            ...p,
            stopList: p.stopList.map((s, idx) => (idx === index ? updated : s)),
          }))
        }
      />
    </div>
  )
}
