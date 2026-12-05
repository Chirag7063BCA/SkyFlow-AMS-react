import { useCallback, useState } from 'react';
import { useAuth } from '../../../../context/useAuth';
import FlightBP from '../FlightBookingProcessComp/FlightBP';
import {
  convertFlightPrice,
  formatCurrencyValue,
  getCabinInfo,
  getFlightSourceCurrency,
  getStopCount,
  parseStopDetails,
} from './flightUtils';

const formatFlightDate = (raw) => {
  if (!raw) return '';
  const value =
    raw instanceof Date
      ? raw
      : new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00` : raw);
  if (Number.isNaN(value.getTime())) return String(raw);
  return value.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default function FlightCard({ flight, index, currency, currencyCode = 'INR', search }) {
  const { isLoggedIn, openAuth } = useAuth();
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const closeBooking = useCallback(() => setIsBookingOpen(false), []);

  const rawStatus = String(flight.status || '').trim().toLowerCase();
  const isCancelled = rawStatus === 'cancelled';
  const isEnded =
    rawStatus === 'completed' ||
    rawStatus === 'landed' ||
    rawStatus === 'ended' ||
    rawStatus === 'arrived';

  const statusClass = rawStatus.replace(/\s+/g, '-');
  const stopCount = getStopCount(flight);
  const stopovers = parseStopDetails(flight.stopDetails);
  const stopLabel =
    stopCount === 0
      ? 'Non-stop'
      : `${stopCount} ${stopCount === 1 ? 'stop' : 'stops'}`;
  const travellerCount = Math.max(
    1,
    Math.floor(Number(search?.travellers) || 1),
  );
  const sourceCurrency = getFlightSourceCurrency(flight);
  const cabinInfo = getCabinInfo(flight, search?.cabinClass);
  const isSoldOut = cabinInfo.seats !== null && cabinInfo.seats < travellerCount;
  const isUnavailable = isCancelled || isEnded || isSoldOut;

  const handleBookClick = () => {
    if (isUnavailable) return;
    if (!isLoggedIn) {
      openAuth('signin', 'Please sign in to book a flight.', () => {
        setIsBookingOpen(true);
      });
      return;
    }
    setIsBookingOpen(true);
  };
  const unitFare = convertFlightPrice(
    cabinInfo.fare,
    currency,
    sourceCurrency,
  );
  const formattedPrice = formatCurrencyValue(unitFare, currency);
  const displayDate = formatFlightDate(
    flight.departureDate || search?.departureDate,
  );

  return (
    <>
      <article
        className="flight-card"
        style={{ animationDelay: `${Math.min(index, 8) * 0.03}s` }}
      >
        <div className="card-top">
          <div>
            <p className="card-airline">
              {flight.flightNumber} · {flight.airline}
              {flight.aircraft ? ` · ${flight.aircraft}` : ''}
            </p>
            <h3 className="card-route">
              {flight.originCity} → {flight.destinationCity}
            </h3>
            {displayDate && (
              <p className="card-airline" style={{ margin: '0.35rem 0 0' }}>
                {displayDate}
              </p>
            )}
          </div>
          <div className="card-time">
            <strong>
              {flight.departureTime} – {flight.arrivalTime}
            </strong>
            <span>{flight.duration}</span>
          </div>
        </div>

        <div className="card-meta">
          <span className="pill">
            {flight.fromAirportCode} → {flight.toAirportCode}
          </span>
          <span className="pill">{stopLabel}</span>
          {stopovers.map((stop, stopIdx) => (
            <span className="pill" key={`${stop.iata || stop.city}-${stopIdx}`}>
              Stop {stopIdx + 1}: {stop.city}
              {stop.state ? `, ${stop.state}` : ''} ({stop.iata})
              {stop.layover ? ` · ${stop.layover}` : ''}
            </span>
          ))}
          {cabinInfo.seats !== null && (
            <span className="pill">
              {cabinInfo.seats} {cabinInfo.label} seats
            </span>
          )}
          {flight.status && (
            <span className={`pill ${statusClass}`}>{flight.status}</span>
          )}
          <span className="card-price">{formattedPrice}</span>
          <button
            className="flight-book-button"
            type="button"
            disabled={isUnavailable}
            onClick={handleBookClick}
          >
            {isCancelled
              ? 'Cancelled'
              : isEnded
                ? flight.status
                : isSoldOut
                  ? 'Sold Out'
                  : 'Book flight'}
          </button>
        </div>
      </article>

      {isBookingOpen && isLoggedIn && (
        <FlightBP
          flight={{ ...flight, cabinClass: cabinInfo.label }}
          departureDate={search?.departureDate || flight.departureDate}
          travellerCount={travellerCount}
          priceLabel={formattedPrice}
          fareAmount={unitFare}
          currencyCode={currencyCode}
          onClose={closeBooking}
        />
      )}
    </>
  );
}
