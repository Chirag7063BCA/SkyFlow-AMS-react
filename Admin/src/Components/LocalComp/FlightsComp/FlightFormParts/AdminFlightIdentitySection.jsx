import {
  AIRCRAFT_OPTIONS,
  AIRLINE_OPTIONS,
  STATUS_OPTIONS,
} from './flightFormHelpers.js'

export default function AdminFlightIdentitySection({
  form,
  onSelectAirline,
  onFieldChange,
}) {
  const isKnownAirline = AIRLINE_OPTIONS.some((a) => a.name === form.airline)

  return (
    <div className="af-form__section">
      <h3>1. Airline &amp; Flight Identity</h3>
      <div className="af-form__grid af-form__grid--4">
        <label className="af-field">
          <span>Airline *</span>
          <select
            value={isKnownAirline ? form.airline : 'CUSTOM'}
            onChange={(e) => onSelectAirline(e.target.value)}
          >
            {AIRLINE_OPTIONS.map((item) => (
              <option key={item.prefix} value={item.name}>
                {item.name} ({item.prefix})
              </option>
            ))}
            <option value="CUSTOM">Other / Custom</option>
          </select>
        </label>

        {form.airline === 'CUSTOM' && (
          <label className="af-field">
            <span>Custom Airline Name *</span>
            <input
              type="text"
              value={form.customAirline}
              placeholder="e.g. Qatar Airways"
              onChange={(e) => onFieldChange('customAirline', e.target.value)}
            />
          </label>
        )}

        <label className="af-field">
          <span>Flight Number *</span>
          <input
            type="text"
            value={form.flightNumber}
            placeholder="e.g. 6E-412"
            onChange={(e) => onFieldChange('flightNumber', e.target.value.toUpperCase())}
          />
        </label>

        <label className="af-field">
          <span>Aircraft</span>
          <select
            value={form.aircraft}
            onChange={(e) => onFieldChange('aircraft', e.target.value)}
          >
            {AIRCRAFT_OPTIONS.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
        </label>

        <label className="af-field">
          <span>Flight Status</span>
          <select
            value={form.status}
            onChange={(e) => onFieldChange('status', e.target.value)}
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}
