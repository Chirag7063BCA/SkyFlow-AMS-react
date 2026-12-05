import { useMemo, useState } from 'react';
import { dedupeAirports } from '../../../../services/flightApi';

const formatAirport = (airport) =>
  `${airport.city}, ${airport.country || ''} (${airport.iata})`;

export default function FlightAirportField({
  field,
  label,
  value,
  airports,
  isOpen,
  onOpen,
  onClose,
  onChange,
}) {
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isTyping, setIsTyping] = useState(false);
  const inputId = `fsb${field === 'from' ? 'From' : 'To'}`;
  const dropdownId = `${inputId}Dropdown`;

  const uniqueAirports = useMemo(() => dedupeAirports(airports), [airports]);

  const suggestions = useMemo(() => {
    if (!isTyping) return uniqueAirports.slice(0, 10);

    const tokens = value
      .trim()
      .toLowerCase()
      .replace(/[(),]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    if (!tokens.length) return uniqueAirports.slice(0, 10);

    const matches = [];
    for (let i = 0; i < uniqueAirports.length; i += 1) {
      const airport = uniqueAirports[i];
      const text = `${airport.city || ''} ${airport.name || ''} ${airport.iata || ''} ${airport.country || ''}`.toLowerCase();
      if (tokens.every((token) => text.includes(token))) {
        matches.push(airport);
        if (matches.length >= 10) break;
      }
    }
    return matches;
  }, [uniqueAirports, isTyping, value]);

  const selectAirport = (airport) => {
    onChange(formatAirport(airport));
    setIsTyping(false);
    setActiveIndex(-1);
    onClose();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setIsTyping(false);
      onClose();
      return;
    }

    if (!isOpen || !suggestions.length) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex(
        (current) => (current + direction + suggestions.length) % suggestions.length,
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      selectAirport(suggestions[Math.max(0, activeIndex)]);
    }
  };

  return (
    <div className="fsb-card fsb-field">
      <label className="fsb-card-label" htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className="fsb-card-input"
        type="search"
        placeholder="City or airport"
        value={value}
        autoComplete="off"
        onFocus={() => {
          setIsTyping(false);
          setActiveIndex(-1);
          onOpen();
        }}
        onChange={(event) => {
          setIsTyping(true);
          setActiveIndex(-1);
          onChange(event.target.value);
          onOpen();
        }}
        onKeyDown={handleKeyDown}
        aria-expanded={isOpen}
        aria-controls={dropdownId}
      />
      <div id={dropdownId}>
        {isOpen && (
          <div className="fsb-dropdown fsb-airport-menu" role="listbox">
            {airports.length === 0 ? (
              <p className="fsb-dropdown__empty">
                Airport suggestions are unavailable.
              </p>
            ) : suggestions.length === 0 ? (
              <p className="fsb-dropdown__empty">No matching airports.</p>
            ) : (
              suggestions.map((airport, index) => (
                <button
                  type="button"
                  className={`fsb-airport-option ${
                    activeIndex === index ? 'is-active' : ''
                  }`}
                  key={`${airport.id || index}-${airport.iata}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectAirport(airport)}
                  role="option"
                  aria-selected={value === formatAirport(airport)}
                >
                  <span className="fsb-airport-option__icon" aria-hidden="true">
                    ✈
                  </span>
                  <span className="fsb-airport-option__details">
                    <strong>
                      {airport.city}, {airport.country || ''}
                    </strong>
                    <small>{airport.name}</small>
                  </span>
                  <span className="fsb-airport-option__code">
                    {airport.iata}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
