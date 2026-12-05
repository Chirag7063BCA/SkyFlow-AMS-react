import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  getAirports,
  getAirportsSync,
  getFlights,
  getFlightsSync,
} from '../services/flightApi';
import FlightHeader from '../components/LocalComp/flightscomps/FlightHeader';
import FlightResults from '../components/LocalComp/flightscomps/FlightResults';

export default function FlightsPage() {
  const location = useLocation();
  const [search, setSearch] = useState(() => location.state?.search || null);
  const [flights, setFlights] = useState(() => getFlightsSync());
  const [airports, setAirports] = useState(() => getAirportsSync());

  useEffect(() => {
    let active = true;
    let lastSyncAt = Date.now();

    getAirports().then((data) => active && setAirports(data));
    getFlights().then((data) => {
      if (!active) return;
      lastSyncAt = Date.now();
      setFlights(data);
    });

    const handleBookingCreated = () => {
      setFlights([...getFlightsSync()]);
      getFlights().then((data) => {
        if (!active) return;
        lastSyncAt = Date.now();
        setFlights(data);
      });
    };

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastSyncAt < 20000) return;
      lastSyncAt = Date.now();
      getFlights().then((data) => active && setFlights(data));
    };

    window.addEventListener('skyflow:booking-created', handleBookingCreated);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      window.removeEventListener('skyflow:booking-created', handleBookingCreated);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <>
      <FlightHeader
        airports={airports}
        initialSearch={location.state?.search}
        onSearch={setSearch}
      />
      <FlightResults flights={flights} search={search} />
    </>
  );
}
