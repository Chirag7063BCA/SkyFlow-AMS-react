import { useAdminFlights } from '../../../context/useAdminFlights.js'
import './FlightsStyles/AdminFlightSearchBar.css'

const STATUS_FILTERS = [
  'All',
  'Scheduled',
  'On Time',
  'Boarding',
  'Limited Seats',
  'Delayed',
  'Cancelled',
]

export default function AdminFlightSearchBar({
  filters: propFilters,
  airlines: propAirlines,
  resultCount: propResultCount,
  onChangeFilter: propOnChangeFilter,
  onReset: propOnReset,
}) {
  const ctx = useAdminFlights()
  const filters = propFilters ?? ctx?.filters ?? { query: '', airline: '', status: '' }
  const airlines = propAirlines ?? ctx?.airlines ?? []
  const resultCount = propResultCount ?? ctx?.filteredFlights?.length ?? 0
  const onChangeFilter = propOnChangeFilter ?? ctx?.changeFilter
  const onReset = propOnReset ?? ctx?.resetFilters
  return (
    <section className="af-search" aria-label="Search and filter flights">
      <div className="af-search__row">
        <input
          type="search"
          className="af-search__input"
          value={filters.query}
          placeholder="Search flight no, airline, city, or IATA..."
          onChange={(e) => onChangeFilter('query', e.target.value)}
        />

        <select
          className="af-search__select"
          aria-label="Filter by airline"
          value={filters.airline}
          onChange={(e) => onChangeFilter('airline', e.target.value)}
        >
          <option value="">All Airlines</option>
          {airlines.map((airline) => (
            <option key={airline} value={airline}>
              {airline}
            </option>
          ))}
        </select>

        <select
          className="af-search__select"
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => onChangeFilter('status', e.target.value)}
        >
          {STATUS_FILTERS.map((status) => (
            <option key={status} value={status === 'All' ? '' : status}>
              {status === 'All' ? 'All Statuses' : status}
            </option>
          ))}
        </select>

        <button type="button" className="af-search__reset" onClick={onReset}>
          Reset
        </button>
      </div>

      <p className="af-search__meta">
        Showing <strong>{resultCount}</strong> flight{resultCount === 1 ? '' : 's'}
      </p>
    </section>
  )
}
