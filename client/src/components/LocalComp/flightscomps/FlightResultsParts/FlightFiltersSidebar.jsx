import { currencies, formatFlightPrice, stopOptions } from './flightUtils';

export default function FlightFiltersSidebar({
  currencyCode,
  onCurrencyChange,
  maxPrice,
  onMaxPriceChange,
  selectedStops,
  onToggleStop,
  airlines,
  selectedAirlines,
  onToggleAirline,
}) {
  const currency = currencies[currencyCode];

  return (
    <aside className="flights-sidebar">
      <div className="filter-card">
        <h3 className="filter-title">Filters</h3>

        <div className="filter-group">
          <label className="filter-label" htmlFor="currencySelect">
            Currency
          </label>
          <select
            id="currencySelect"
            className="filter-select"
            value={currencyCode}
            onChange={(event) => onCurrencyChange(event.target.value)}
          >
            {Object.entries(currencies).map(([code, option]) => (
              <option key={code} value={code}>
                {code} ({option.symbol.trim()}) - {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="priceRange">
            Max Price: <span>{formatFlightPrice(maxPrice, currency, 'USD')}</span>
          </label>
          <input
            id="priceRange"
            className="filter-range"
            type="range"
            min="20"
            max="5000"
            step="20"
            value={maxPrice}
            onChange={(event) => onMaxPriceChange(Number(event.target.value))}
          />
        </div>

        <fieldset className="filter-group filter-fieldset">
          <legend className="filter-label">Stops</legend>
          <div className="checkbox-group">
            {stopOptions.map((option) => (
              <label className="checkbox-label" key={option.value}>
                <input
                  type="checkbox"
                  value={option.value}
                  checked={selectedStops.includes(option.value)}
                  onChange={() => onToggleStop(option.value)}
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="filter-group filter-fieldset">
          <legend className="filter-label">Airlines</legend>
          <div className="checkbox-group">
            {airlines.length ? (
              airlines.map((airline) => (
                <label className="checkbox-label" key={airline}>
                  <input
                    type="checkbox"
                    checked={selectedAirlines.includes(airline)}
                    onChange={() => onToggleAirline(airline)}
                  />
                  {airline}
                </label>
              ))
            ) : (
              <p className="filter-empty">
                Airline filters will appear when flight data is available.
              </p>
            )}
          </div>
        </fieldset>
      </div>
    </aside>
  );
}
