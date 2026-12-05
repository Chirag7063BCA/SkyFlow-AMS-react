import { useMemo, useState } from 'react';
import logo from '../../../assets/navbar logo.gif';
import FlightCard from './FlightResultsParts/FlightCard';
import FlightFiltersSidebar from './FlightResultsParts/FlightFiltersSidebar';
import FlightSpotlight from './FlightResultsParts/FlightSpotlight';
import {
  currencies,
  getCabinInfo,
  getFlightSourceCurrency,
  getStopCount,
  isFlightActiveForSearch,
  locationMatches,
  toUsdAmount,
} from './FlightResultsParts/flightUtils';
import './FlightsStyles/FlightResults.css';

export default function FlightResults({ flights = [], search, adContent = null }) {
  const [currencyCode, setCurrencyCode] = useState('INR');
  const [maxPrice, setMaxPrice] = useState(5000);
  const [selectedStops, setSelectedStops] = useState([]);
  const [selectedAirlines, setSelectedAirlines] = useState([]);
  const [displayLimit, setDisplayLimit] = useState(20);
  const currency = currencies[currencyCode];

  const airlines = useMemo(
    () =>
      [...new Set(flights.map((flight) => flight.airline).filter(Boolean))].sort(),
    [flights],
  );

  const hasSearch = Boolean(search?.from?.trim() || search?.to?.trim());
  const travellerCount = Math.max(
    1,
    Math.floor(Number(search?.travellers) || 1),
  );

  const matchingFlights = useMemo(() => {
    if (!hasSearch) return [];

    return flights.filter((flight) => {
      const cabinInfo = getCabinInfo(flight, search?.cabinClass);
      const fareInUsd = toUsdAmount(
        cabinInfo.fare,
        getFlightSourceCurrency(flight),
      );
      const stopCount = getStopCount(flight);

      const matchesFrom = locationMatches(
        flight.originCity,
        flight.fromAirportCode,
        search.from || '',
      );
      const matchesTo = locationMatches(
        flight.destinationCity,
        flight.toAirportCode,
        search.to || '',
      );
      const matchesNonStop =
        !search.nonStop || flight.nonStop === true || stopCount === 0;
      const matchesPrice = fareInUsd <= maxPrice;
      const matchesStops =
        selectedStops.length === 0 ||
        selectedStops.some((stop) =>
          stop === '2' ? stopCount >= 2 : stopCount === Number(stop),
        );
      const matchesAirline =
        selectedAirlines.length === 0 ||
        selectedAirlines.includes(flight.airline);
      const matchesSeats =
        cabinInfo.seats === null || cabinInfo.seats >= travellerCount;

      return (
        isFlightActiveForSearch(flight, search?.departureDate) &&
        matchesFrom &&
        matchesTo &&
        matchesNonStop &&
        matchesPrice &&
        matchesStops &&
        matchesAirline &&
        matchesSeats
      );
    });
  }, [
    flights,
    hasSearch,
    maxPrice,
    search,
    selectedAirlines,
    selectedStops,
    travellerCount,
  ]);

  const toggleOption = (setOptions, value) => {
    setOptions((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
    setDisplayLimit(20);
  };

  const title = !hasSearch
    ? 'Search'
    : matchingFlights.length
      ? 'Matching'
      : 'No';
  const note = !hasSearch
    ? 'Enter your travel details above to search.'
    : matchingFlights.length
      ? `${matchingFlights.length} match${
          matchingFlights.length === 1 ? '' : 'es'
        } found.`
      : 'No flights found matching your search.';
  const visibleFlights = matchingFlights.slice(0, displayLimit);
  const liveFlights = matchingFlights.filter(
    (flight) => String(flight.status || '').toLowerCase() !== 'scheduled',
  ).length;

  return (
    <section className="flights-view" id="flights">
      <div className="flights-section">
        <header className="flights-header">
          <h2 className="flights-title">
            {title} <span className="flights-title-accent">Flights</span>
          </h2>
          <p className="flights-note" aria-live="polite">
            {hasSearch ? (
              `${note}${matchingFlights.length ? ` ${liveFlights} live` : ''}`
            ) : (
              <span className="animated-note-wrapper">
                <span className="animated-note">
                  Enter your departure or destination above to search flights.
                </span>
                <span className="animated-note delay">
                  Discover top deals on domestic &amp; international routes.
                </span>
              </span>
            )}
          </p>
        </header>

        <div className="flights-layout">
          <div className="flights-main" aria-live="polite">
            {!hasSearch ? (
              <div className="flight-empty-state">
                <img src={logo} alt="SkyFlow Logo" />
                <h3>Search for a Flight</h3>
                <p>
                  Please enter a departure or destination city in the search
                  fields above.
                </p>
              </div>
            ) : matchingFlights.length ? (
              <div className="flights-grid">
                {visibleFlights.map((flight, index) => (
                  <FlightCard
                    key={
                      flight.id ||
                      flight.flightNumber ||
                      `${flight.airline}-${index}`
                    }
                    flight={flight}
                    index={index}
                    currency={currency}
                    currencyCode={currencyCode}
                    search={search}
                  />
                ))}
                {matchingFlights.length > displayLimit && (
                  <button
                    className="load-more-flights"
                    type="button"
                    onClick={() => setDisplayLimit((limit) => limit + 20)}
                  >
                    Load More Flights ({matchingFlights.length - displayLimit}{' '}
                    remaining)
                  </button>
                )}
              </div>
            ) : (
              <div className="flight-empty-state">
                <span className="flight-empty-state__icon" aria-hidden="true">
                  🔍
                </span>
                <h3>No Flights Found</h3>
                <p>
                  No flights match your search criteria. Try searching for
                  different cities or codes.
                </p>
              </div>
            )}

            {!hasSearch && <FlightSpotlight adContent={adContent} />}
          </div>

          <FlightFiltersSidebar
            currencyCode={currencyCode}
            onCurrencyChange={setCurrencyCode}
            maxPrice={maxPrice}
            onMaxPriceChange={(price) => {
              setMaxPrice(price);
              setDisplayLimit(20);
            }}
            selectedStops={selectedStops}
            onToggleStop={(value) => toggleOption(setSelectedStops, value)}
            airlines={airlines}
            selectedAirlines={selectedAirlines}
            onToggleAirline={(airline) =>
              toggleOption(setSelectedAirlines, airline)
            }
          />
        </div>
      </div>
    </section>
  );
}
