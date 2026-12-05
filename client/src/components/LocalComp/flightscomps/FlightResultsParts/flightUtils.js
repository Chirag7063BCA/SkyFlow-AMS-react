export const currencies = {
  INR: { symbol: '₹', rate: 83.5, label: 'Indian Rupee' },
  USD: { symbol: '$', rate: 1, label: 'US Dollar' },
  EUR: { symbol: '€', rate: 0.92, label: 'Euro' },
  GBP: { symbol: '£', rate: 0.79, label: 'British Pound' },
  AED: { symbol: 'AED ', rate: 3.67, label: 'UAE Dirham' },
  JPY: { symbol: '¥', rate: 155, label: 'Japanese Yen' },
};

export const stopOptions = [
  { value: '0', label: 'Non-Stop' },
  { value: '1', label: '1 Stop' },
  { value: '2', label: '2+ Stops' },
];

export const parseFare = (fare) => {
  if (typeof fare === 'number') return fare;
  return Number.parseInt(String(fare || '').replace(/[^0-9]/g, ''), 10) || 0;
};

export const getStopCount = (flight) => {
  if (flight.stops !== null && flight.stops !== undefined) {
    return Number(flight.stops) || 0;
  }
  return flight.nonStop ? 0 : 1;
};

export const parseStopDetails = (raw) => {
  if (!raw) return [];
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const getCabinInfo = (flight, cabinClass = '') => {
  const baseFare = parseFare(flight.fare);
  const cabin = String(cabinClass || '').toLowerCase();

  if (cabin.includes('first')) {
    return {
      label: 'First Class',
      fare: flight.firstClassFare ?? baseFare,
      seats: flight.firstClassSeats ?? flight.totalSeats ?? null,
    };
  }
  if (cabin.includes('business')) {
    return {
      label: 'Business Class',
      fare: flight.businessFare ?? baseFare,
      seats: flight.businessSeats ?? flight.totalSeats ?? null,
    };
  }
  if (cabin === 'premium economy') {
    return {
      label: 'Premium Economy',
      fare: flight.premiumEconomyFare ?? baseFare,
      seats: flight.premiumEconomySeats ?? flight.totalSeats ?? null,
    };
  }

  return {
    label: 'Economy',
    fare: flight.economyFare ?? baseFare,
    seats: flight.economySeats ?? flight.totalSeats ?? null,
  };
};

export const getFlightSourceCurrency = (flight) =>
  flight?.currency === 'INR' || String(flight?.fare || '').startsWith('₹')
    ? 'INR'
    : 'USD';

export const toUsdAmount = (amount, sourceCurrency = 'USD') =>
  sourceCurrency === 'INR' ? amount / currencies.INR.rate : amount;

export const convertFlightPrice = (amount, targetCurrency, sourceCurrency = 'USD') =>
  Math.round(toUsdAmount(amount, sourceCurrency) * targetCurrency.rate);

export const formatCurrencyValue = (amount, targetCurrency) => {
  const locale = targetCurrency.symbol === '₹' ? 'en-IN' : undefined;
  return `${targetCurrency.symbol}${Math.round(amount).toLocaleString(locale)}`;
};

export const formatFlightPrice = (amount, targetCurrency, sourceCurrency = 'USD') =>
  formatCurrencyValue(convertFlightPrice(amount, targetCurrency, sourceCurrency), targetCurrency);

export const calculateFareBreakdown = (fareAmount = 0, travellerCount = 1) => {
  const count = Math.max(1, Number(travellerCount) || 1);
  const totalAmount = (Number(fareAmount) || 0) * count;
  const taxesAmount = Math.round(totalAmount * 0.12);
  return { count, totalAmount, taxesAmount, baseAmount: totalAmount - taxesAmount };
};

export const toLocalIsoDate = (raw) => {
  if (!raw) return '';
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return raw.trim();
  }
  const d = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const ENDED_STATUSES = new Set(['completed', 'landed', 'ended', 'arrived']);

export const isFlightActiveForSearch = (flight, searchDate) => {
  const status = String(flight?.status || '').trim().toLowerCase();
  if (ENDED_STATUSES.has(status)) return false;

  const flightDate = toLocalIsoDate(flight?.departureDate);
  if (!flightDate) return true;

  const todayIso = toLocalIsoDate(new Date());
  if (flightDate < todayIso) return false;

  const targetIso = toLocalIsoDate(searchDate);
  return !targetIso || flightDate === targetIso;
};

export const locationMatches = (city, code, input) => {
  const query = input.trim().toLowerCase();
  if (!query) return true;

  const codeMatch = query.match(/\(([^)]+)\)/)?.[1];
  const cityQuery = query.split(',')[0].replace(/\([^)]*\)/, '').trim();
  const cityValue = String(city || '').toLowerCase();
  const codeValue = String(code || '').toLowerCase();

  return (
    cityValue.includes(query) ||
    (cityQuery && cityValue.includes(cityQuery)) ||
    codeValue.includes(query) ||
    (codeMatch ? codeValue === codeMatch.toLowerCase() : false)
  );
};
