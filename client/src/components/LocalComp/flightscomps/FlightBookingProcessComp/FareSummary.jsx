import { calculateFareBreakdown } from '../FlightResultsParts/flightUtils';

export default function FareSummary({
  flight,
  travellerCount,
  priceLabel,
  totalPriceLabel,
  fareAmount = 0,
  formatFare,
}) {
  const { taxesAmount, baseAmount } = calculateFareBreakdown(fareAmount, travellerCount);
  const format = formatFare || (() => totalPriceLabel);

  return (
    <aside className="flight-booking-summary" aria-label="Fare summary">
      <h3>Fare summary</h3>
      <div className="flight-booking-summary-route">
        <span>{flight.fromAirportCode || 'From'}</span>
        <i aria-hidden="true" />
        <span>{flight.toAirportCode || 'To'}</span>
      </div>
      <p>{flight.airline} · {flight.flightNumber}</p>

      <div className="flight-booking-fare-row">
        <span>Fare per traveller</span>
        <strong>{priceLabel}</strong>
      </div>
      <div className="flight-booking-fare-row">
        <span>Base fare ({travellerCount})</span>
        <strong>{format(baseAmount)}</strong>
      </div>
      <div className="flight-booking-fare-row">
        <span>Taxes &amp; fees (12%)</span>
        <strong>{format(taxesAmount)}</strong>
      </div>
      <div className="flight-booking-total">
        <span>Total payable</span>
        <strong>{totalPriceLabel}</strong>
      </div>
      <small>
        Includes airport taxes, passenger service fees, and applicable GST.
      </small>
    </aside>
  );
}
