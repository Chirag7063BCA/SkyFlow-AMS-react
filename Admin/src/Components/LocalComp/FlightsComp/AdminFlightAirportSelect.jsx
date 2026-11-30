import { useEffect, useMemo, useRef, useState } from 'react'
import { dedupeAirports } from '../../../services/index.js'
import './FlightsStyles/AdminFlightAirportSelect.css'

export default function AdminFlightAirportSelect({
  id,
  label,
  cityValue,
  codeValue,
  airports = [],
  placeholder = 'Search city or IATA (e.g. Delhi, DEL)',
  onSelectAirport,
  onChangeManual,
}) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const wrapperRef = useRef(null)

  const displayValue = isOpen
    ? query
    : cityValue && codeValue
      ? `${cityValue} (${codeValue})`
      : cityValue || codeValue || ''

  useEffect(() => {
    const handleOutside = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setIsOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const uniqueAirports = useMemo(() => dedupeAirports(airports), [airports])

  const matches = useMemo(() => {
    const tokens = query
      .trim()
      .toLowerCase()
      .replace(/[(),]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)

    const list = tokens.length
      ? uniqueAirports.filter((a) => {
          const text = `${a.city} ${a.name} ${a.iata} ${a.country}`.toLowerCase()
          return tokens.every((token) => text.includes(token))
        })
      : uniqueAirports

    return list.slice(0, 8)
  }, [uniqueAirports, query])

  return (
    <div className="af-airport" ref={wrapperRef}>
      <label className="af-airport__label" htmlFor={id}>
        {label} <span aria-hidden="true">*</span>
      </label>

      <input
        id={id}
        type="text"
        className="af-airport__input"
        value={displayValue}
        placeholder={placeholder}
        autoComplete="off"
        onFocus={() => {
          setQuery('')
          setIsOpen(true)
        }}
        onChange={(event) => {
          const val = event.target.value
          setQuery(val)
          setIsOpen(true)
          onChangeManual?.(val)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setIsOpen(false)
        }}
      />

      {codeValue && <span className="af-airport__code-badge">{codeValue}</span>}

      {isOpen && (
        <div className="af-airport__dropdown" role="listbox">
          {matches.length > 0 ? (
            matches.map((airport) => (
              <button
                key={`${airport.id || airport.name}-${airport.iata}`}
                type="button"
                role="option"
                className="af-airport__option"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onSelectAirport(airport)
                  setQuery('')
                  setIsOpen(false)
                }}
              >
                <span className="af-airport__option-iata">{airport.iata}</span>
                <span className="af-airport__option-meta">
                  <strong>
                    {airport.city}, {airport.country}
                  </strong>
                  <small>{airport.name}</small>
                </span>
              </button>
            ))
          ) : (
            <p className="af-airport__empty">
              {airports.length === 0
                ? 'Airports unavailable. Check backend on port 8080.'
                : 'No matching airports found.'}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
