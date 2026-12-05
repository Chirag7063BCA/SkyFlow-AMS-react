import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MyBookingsExplore from '../components/LocalComp/MyBookingsComp/MyBookingsExplore';
import MyBookingsFilters from '../components/LocalComp/MyBookingsComp/MyBookingsFilters';
import MyBookingsHeader from '../components/LocalComp/MyBookingsComp/MyBookingsHeader';
import MyBookingsTickets from '../components/LocalComp/MyBookingsComp/MyBookingsTickets';
import { useAuth } from '../context/useAuth';
import {
  confirmStripeBooking,
  fetchBookings,
  getBookings,
  getPendingStripeBooking,
} from '../services/bookingApi';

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
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [remoteState, setRemoteState] = useState(null);
  const [stripeError, setStripeError] = useState('');

  const stripeSessionId = searchParams.get('stripe_session_id');
  const isConfirmingStripe = Boolean(stripeSessionId && currentUser?.email);
  const confirmingPreview = useMemo(
    () => (isConfirmingStripe ? getPendingStripeBooking() : null),
    [isConfirmingStripe],
  );

  useEffect(() => {
    const email = currentUser?.email;
    if (!stripeSessionId || !email) return undefined;
    let active = true;

    confirmStripeBooking(stripeSessionId)
      .then((confirmed) => {
        if (!active) return;
        setStripeError('');
        if (confirmed) {
          setRemoteState((prev) => {
            const existing =
              prev?.email === email ? prev.items || [] : getBookings(email);
            const merged = [
              confirmed,
              ...existing.filter((item) => item.pnr !== confirmed.pnr),
            ];
            return { email, items: merged };
          });
        }
        setSearchParams({}, { replace: true });
      })
      .catch((err) => {
        if (!active) return;
        setStripeError(err?.message || 'Unable to confirm Stripe payment.');
        setSearchParams({}, { replace: true });
      });

    return () => {
      active = false;
    };
  }, [stripeSessionId, currentUser?.email, setSearchParams]);

  useEffect(() => {
    const email = currentUser?.email;
    if (!email || stripeSessionId) return undefined;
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
  }, [currentUser?.email, stripeSessionId]);

  const bookings = useMemo(() => {
    const email = currentUser?.email;
    if (!email) return [];
    return remoteState?.email === email
      ? remoteState.items || []
      : getBookings(email);
  }, [remoteState, currentUser?.email]);

  const isLoadingInitial = Boolean(
    currentUser?.email && remoteState?.email !== currentUser.email && bookings.length === 0,
  );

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
      {stripeError && (
        <p
          role="alert"
          style={{
            maxWidth: '1120px',
            margin: '1rem auto 0',
            padding: '0.85rem 1.2rem',
            borderRadius: '12px',
            background: '#fff3f2',
            border: '1px solid #f4c7c3',
            color: '#b42318',
            fontWeight: 600,
            textAlign: 'center',
          }}
        >
          {stripeError}
        </p>
      )}
      <MyBookingsTickets
        bookings={filteredBookings}
        isConfirming={isConfirmingStripe}
        confirmingPreview={confirmingPreview}
        isLoading={isLoadingInitial}
      />
      <MyBookingsExplore upcomingBookings={upcomingBookings} />
    </div>
  );
}
