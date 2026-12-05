import { decrementCachedFlightSeats } from './flightApi';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV
    ? '/api'
    : `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:8080/api`);
const STORAGE_KEY = 'skyflow_bookings';
const PENDING_STRIPE_KEY = 'skyflow_pending_stripe_booking';

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function parseJsonSafe(raw, fallback) {
  if (!raw) return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function hydrateBooking(item) {
  if (!item) return null;
  const travellers = Array.isArray(item.travellers)
    ? item.travellers
    : parseJsonSafe(item.travellersJson, []);
  const contact = item.contact || parseJsonSafe(item.contactJson, null);
  return { ...item, travellers, contact };
}

function writeUserBookingsCache(userEmail, userList) {
  const cleanEmail = normalizeEmail(userEmail);
  const others = readSavedBookings().filter(
    (b) => normalizeEmail(b.userEmail) !== cleanEmail,
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...userList, ...others]));
}

export function formatDocument(type, number, mask = true) {
  const docType = String(type || '').toLowerCase();
  let label = 'TRAVEL DOCUMENT';
  if (docType === 'aadhaar') label = 'AADHAAR';
  if (docType === 'passport') label = 'PASSPORT';

  const clean = String(number || '').replaceAll(' ', '').toUpperCase();
  if (!clean) return { label, value: 'Not provided' };

  if (!mask) {
    if (docType === 'aadhaar') {
      const grouped = clean.match(/.{1,4}/g);
      return { label, value: grouped ? grouped.join(' ') : clean };
    }
    return { label, value: clean };
  }

  const last4 = clean.slice(-4);
  const masked = docType === 'aadhaar' ? `•••• •••• ${last4}` : `•••• ${last4}`;
  return { label, value: masked };
}

export function getBookingDocument(booking) {
  if (booking?.travelDocument) {
    return formatDocument(booking.travelDocument.type, booking.travelDocument.number);
  }
  const first = booking?.travellers?.[0];
  return formatDocument(first?.identityType, first?.identityNumber);
}

function readSavedBookings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function getBookings(userEmail) {
  const cleanEmail = normalizeEmail(userEmail);
  if (!cleanEmail) return [];
  return readSavedBookings()
    .map(hydrateBooking)
    .filter((booking) => booking && normalizeEmail(booking.userEmail) === cleanEmail);
}

export async function fetchBookings(userEmail) {
  const cleanEmail = normalizeEmail(userEmail);
  if (!cleanEmail) return [];

  try {
    const res = await fetch(
      `${API_BASE_URL}/bookings?email=${encodeURIComponent(cleanEmail)}`,
    );
    if (!res.ok) return getBookings(cleanEmail);
    const data = await res.json();
    if (!Array.isArray(data)) return getBookings(cleanEmail);

    const hydrated = data.map(hydrateBooking).filter(Boolean);
    writeUserBookingsCache(cleanEmail, hydrated);
    return hydrated;
  } catch {
    return getBookings(cleanEmail);
  }
}

export async function fetchBookingByPnr(pnr) {
  const code = String(pnr || '').trim().toUpperCase();
  if (!code) return null;

  try {
    const res = await fetch(
      `${API_BASE_URL}/bookings/pnr/${encodeURIComponent(code)}`,
    );
    if (!res.ok) return null;
    const data = await res.json();
    return hydrateBooking(data);
  } catch {
    return null;
  }
}

function formatDate(value) {
  if (!value) return 'Upcoming';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function buildBookingPayload({ flight, departureDate, travellers, contact, totalAmount, currency, userEmail }) {
  const main = travellers[0] || {};
  const fullName = `${main.firstName || ''} ${main.lastName || ''}`.trim();
  const cleanEmail = normalizeEmail(userEmail || contact?.email);
  const seatCount = Array.isArray(travellers) && travellers.length > 0 ? travellers.length : 1;

  return {
    pnr: `SF${Math.floor(1000 + Math.random() * 9000)}`,
    userEmail: cleanEmail,
    flightId: flight.id || null,
    flightNumber: flight.flightNumber || 'SF 101',
    airline: flight.airline || 'SkyFlow Air',
    originCode: flight.fromAirportCode || 'DEL',
    originCity: flight.originCity || 'Origin',
    originAirport: flight.originAirport || flight.originCity || '',
    destinationCode: flight.toAirportCode || 'BOM',
    destinationCity: flight.destinationCity || 'Destination',
    destinationAirport: flight.destinationAirport || flight.destinationCity || '',
    date: formatDate(departureDate),
    time: flight.departureTime || 'Scheduled',
    travelClass: flight.cabinClass || 'Economy',
    seat: '',
    seatCount,
    passenger: fullName || 'Guest Traveller',
    documentType: main.identityType || '',
    documentNumber: main.identityNumber || '',
    travellersJson: JSON.stringify(travellers || []),
    contactJson: JSON.stringify(contact || {}),
    totalAmount,
    currency: currency || flight.currency || 'INR',
  };
}

function finalizeSavedBooking(serverData, fallbackPayload) {
  const savedBooking = hydrateBooking(serverData);
  if (!savedBooking) return null;

  decrementCachedFlightSeats(
    savedBooking.flightId ?? fallbackPayload?.flightId,
    savedBooking.flightNumber,
    savedBooking.travelClass,
    fallbackPayload?.seatCount || savedBooking.travellers?.length || 1,
  );
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('skyflow:booking-created'));
  }

  const updated = [
    savedBooking,
    ...readSavedBookings().filter((b) => b.pnr !== savedBooking.pnr),
  ];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return savedBooking;
}

export async function getPaymentConfig() {
  try {
    const res = await fetch(`${API_BASE_URL}/payments/config`);
    if (!res.ok) return { enabled: false, provider: 'stripe', mode: 'unconfigured' };
    return await res.json();
  } catch {
    return { enabled: false, provider: 'stripe', mode: 'unconfigured' };
  }
}

export async function startStripeCheckout(bookingParams) {
  const payload = buildBookingPayload(bookingParams);
  sessionStorage.setItem(PENDING_STRIPE_KEY, JSON.stringify(payload));

  let data = null;
  try {
    const res = await fetch(`${API_BASE_URL}/payments/create-checkout-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        booking: payload,
        origin: window.location.origin,
      }),
    });
    data = await res.json().catch(() => null);
    if (!res.ok || !data?.url) {
      throw new Error(data?.message || 'Unable to start Stripe Checkout.');
    }
    return data;
  } catch (err) {
    if (err instanceof Error && data?.message) throw err;
    throw new Error(err?.message || 'Cannot connect to SkyFlow payment server.');
  }
}

const inflightStripeConfirms = new Map();
const confirmedStripeBookings = new Map();

export function getPendingStripeBooking() {
  try {
    return parseJsonSafe(sessionStorage.getItem(PENDING_STRIPE_KEY), null);
  } catch {
    return null;
  }
}

export async function confirmStripeBooking(sessionId) {
  const cleanId = String(sessionId || '').trim();
  if (!cleanId) throw new Error('Stripe session ID is required.');
  if (confirmedStripeBookings.has(cleanId)) {
    return confirmedStripeBookings.get(cleanId);
  }
  if (inflightStripeConfirms.has(cleanId)) {
    return inflightStripeConfirms.get(cleanId);
  }

  const promise = (async () => {
    const fallback = getPendingStripeBooking();

    const res = await fetch(`${API_BASE_URL}/payments/confirm-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: cleanId, booking: fallback }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.booking) {
      throw new Error(data?.message || 'Unable to verify Stripe payment.');
    }

    sessionStorage.removeItem(PENDING_STRIPE_KEY);
    const saved = finalizeSavedBooking(data.booking, fallback);
    if (saved) confirmedStripeBookings.set(cleanId, saved);
    return saved;
  })().finally(() => {
    inflightStripeConfirms.delete(cleanId);
  });

  inflightStripeConfirms.set(cleanId, promise);
  return promise;
}

export async function saveBooking(bookingParams) {
  const payload = buildBookingPayload(bookingParams);
  let serverData = null;
  let errorMessage = '';

  try {
    const res = await fetch(`${API_BASE_URL}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const parsed = await res.json().catch(() => null);
    if (res.ok && parsed) {
      serverData = parsed;
    } else {
      errorMessage = parsed?.message || 'Unable to confirm booking. Please try again.';
    }
  } catch {
    errorMessage = 'Cannot connect to SkyFlow server to confirm booking.';
  }

  const savedBooking = finalizeSavedBooking(serverData, payload);
  if (!savedBooking) {
    throw new Error(errorMessage || 'Unable to confirm booking.');
  }
  return savedBooking;
}

export function encodePassToken(booking) {
  const doc = booking.docLabel
    ? { label: booking.docLabel, value: booking.docValue }
    : getBookingDocument(booking);

  const last4 = String(doc.value || '').replace(/[^a-z0-9]/gi, '').slice(-4);
  let docCode = 'D';
  if (doc.label === 'AADHAAR') docCode = 'A';
  if (doc.label === 'PASSPORT') docCode = 'P';

  const parts = [
    booking.pnr || '',
    booking.passenger || 'Guest Traveller',
    booking.flightNumber || '',
    booking.airline || '',
    booking.origin?.code || '',
    booking.origin?.city || '',
    booking.destination?.code || '',
    booking.destination?.city || '',
    booking.date || '',
    booking.time || '',
    booking.seat || '',
    booking.travelClass || 'Economy',
    booking.status || 'upcoming',
    docCode,
    last4,
  ];

  return parts.map((item) => String(item).replaceAll('~', ' ')).join('~');
}

export function decodePassToken(token) {
  if (!token) return null;
  const parts = String(token).split('~');
  if (parts.length < 13) return null;

  const [
    pnr,
    passenger,
    flightNumber,
    airline,
    oc,
    on,
    dc,
    dn,
    date,
    time,
    seat,
    travelClass,
    status,
    docCode,
    last4,
  ] = parts;

  let docLabel = 'TRAVEL DOCUMENT';
  if (docCode === 'A') docLabel = 'AADHAAR';
  if (docCode === 'P') docLabel = 'PASSPORT';

  let docValue = 'Not provided';
  if (last4) {
    docValue = docCode === 'A' ? `•••• •••• ${last4}` : `•••• ${last4}`;
  }

  return {
    pnr,
    passenger,
    flightNumber,
    airline,
    origin: { code: oc, city: on, airport: on },
    destination: { code: dc, city: dn, airport: dn },
    date,
    time,
    seat,
    travelClass,
    status,
    docLabel,
    docValue,
  };
}
