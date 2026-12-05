import { formatDocument } from '../../../../services/bookingApi';
import { calculateFareBreakdown } from '../FlightResultsParts/flightUtils';

export default function PaymentStep({
  flight,
  departureDate,
  travellers,
  contact,
  confirmedBooking,
  fareAmount = 0,
  formatFare,
}) {
  const origin = flight.originCity || flight.fromAirportCode;
  const destination = flight.destinationCity || flight.toAirportCode;
  const route = `${origin} (${flight.fromAirportCode}) → ${destination} (${flight.toAirportCode})`;
  const { count, totalAmount, taxesAmount, baseAmount } = calculateFareBreakdown(
    fareAmount,
    travellers.length,
  );
  const format = formatFare || ((amt) => `${flight.currency === 'USD' ? '$' : '₹'}${amt}`);

  const formattedDate = departureDate
    ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(departureDate) ? `${departureDate}T00:00:00` : departureDate)
        .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Upcoming';

  return (
    <section className="flight-booking-panel">
      <p className="flight-booking-kicker">Step 3 of 3</p>
      <h3>Review &amp; Book Flight</h3>
      <p className="flight-booking-intro">
        Review your flight, taxes, and passenger details before confirming your booking.
      </p>

      {confirmedBooking && (
        <div className="flight-booking-confirmed">
          <h4>Booking Confirmed (PNR: {confirmedBooking.pnr})</h4>
          <p>Your ticket and ID details are saved in My Bookings.</p>
          <span>Confirmed</span>
        </div>
      )}

      <dl className="flight-booking-review">
        <div>
          <dt>Flight</dt>
          <dd>{flight.airline} · {flight.flightNumber}</dd>
        </div>
        <div>
          <dt>Route</dt>
          <dd>{route}</dd>
        </div>
        <div>
          <dt>Departure</dt>
          <dd>{formattedDate} · {flight.departureTime || 'Scheduled'}</dd>
        </div>
        <div>
          <dt>Cabin &amp; Baggage</dt>
          <dd>{flight.cabinClass || 'Economy'} · Cabin + Check-in</dd>
        </div>
        <div>
          <dt>Base Fare ({count} {count === 1 ? 'adult' : 'adults'})</dt>
          <dd>{format(baseAmount)}</dd>
        </div>
        <div>
          <dt>Taxes &amp; Airport Fees (12%)</dt>
          <dd>{format(taxesAmount)}</dd>
        </div>
        <div>
          <dt>Total Payable</dt>
          <dd><strong>{format(totalAmount)}</strong></dd>
        </div>
        <div>
          <dt>Contact</dt>
          <dd>{contact.email} · {contact.countryCode} {contact.phone}</dd>
        </div>
        {contact.hasGst && contact.gstNumber && (
          <div>
            <dt>GSTIN</dt>
            <dd>{contact.gstNumber}</dd>
          </div>
        )}
        {travellers.map((traveller, index) => {
          const doc = formatDocument(
            traveller.identityType,
            traveller.identityNumber,
            false,
          );
          return (
            <div key={index}>
              <dt>Adult {index + 1}</dt>
              <dd>{`${traveller.firstName} ${traveller.lastName}`}</dd>
              <dd className="flight-booking-review-doc">
                {doc.label}: {doc.value}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
