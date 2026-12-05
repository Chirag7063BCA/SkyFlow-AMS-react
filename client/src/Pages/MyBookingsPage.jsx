import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MyBookingsExplore from '../components/LocalComp/MyBookingsComp/MyBookingsExplore';
import MyBookingsFilters from '../components/LocalComp/MyBookingsComp/MyBookingsFilters';
import MyBookingsHeader from '../components/LocalComp/MyBookingsComp/MyBookingsHeader';
import MyBookingsTickets from '../components/LocalComp/MyBookingsComp/MyBookingsTickets';
import { useAuth } from '../context/useAuth';
import { fetchBookings, getBookings } from '../services/bookingApi';

function matchesSearch(booking, query) {
  const fields = [
    booking.pnr,
    booking.passenger,
    booking.flightNumber,
    booking.airline,
    booking.origin?.city,
    booking.origin?.code,
    booking.destination?.city,
    booking.destination?.code,
  ];
  return fields.some((val) => val && val.toLowerCase().includes(query));
}

export default function MyBookingsPage() {
  const { currentUser, isLoggedIn, openAuth, closeAuth } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [remoteState, setRemoteState] = useState(null);

  useEffect(() => {
    const email = currentUser?.email;
    if (!email) return undefined;
    let active = true;
    let lastSyncAt = Date.now();

    fetchBookings(email).then((items) => {
      if (!active) return;
      lastSyncAt = Date.now();
      setRemoteState({ email, items });
    });

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastSyncAt < 20000) return;
      lastSyncAt = Date.now();
      fetchBookings(email).then((items) => active && setRemoteState({ email, items }));
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [currentUser?.email]);

  const bookings = useMemo(() => {
    const email = currentUser?.email;
    if (!email) return [];
    return remoteState?.email === email
      ? remoteState.items || []
      : getBookings(email);
  }, [remoteState, currentUser?.email]);

  useEffect(() => {
    if (isLoggedIn) return;
    openAuth('signin', 'Login to view your bookings.', null, () => {
      navigate('/', { replace: true });
    });
    return () => closeAuth(false);
  }, [isLoggedIn, openAuth, closeAuth, navigate]);

  const upcomingBookings = bookings.filter((b) => b.status === 'upcoming');

  const filteredBookings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (statusFilter !== 'all' && booking.status !== statusFilter) return false;
      return !query || matchesSearch(booking, query);
    });
  }, [bookings, searchQuery, statusFilter]);

  return (
    <div className={isLoggedIn ? '' : 'mb-page-locked'}>
      <MyBookingsHeader upcomingBookings={upcomingBookings}>
        <MyBookingsFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
        />
      </MyBookingsHeader>
      <MyBookingsTickets bookings={filteredBookings} />
      <MyBookingsExplore upcomingBookings={upcomingBookings} />
    </div>
  );
}
