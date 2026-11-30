const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const AIRPORTS_CACHE_KEY = 'skyflow_client_airports_cache';
const FLIGHTS_CACHE_KEY = 'skyflow_client_flights_cache';

function readCache(key) {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(key) || 'null');
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(key, value) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function dedupeAirports(list) {
  if (!Array.isArray(list)) return [];
  const seenCodes = new Set();
  const seenNames = new Set();

  return list.filter((airport) => {
    if (!airport) return false;
    const iata = String(airport.iata || '').trim().toUpperCase();
    const city = String(airport.city || '').trim().toLowerCase();
    const name = String(airport.name || '').trim().toLowerCase();
    const nameKey = `${city}|${name}`;

    if ((iata && seenCodes.has(iata)) || seenNames.has(nameKey)) {
      return false;
    }
    if (iata) seenCodes.add(iata);
    seenNames.add(nameKey);
    return true;
  });
}

let cachedAirports = (() => {
  const stored = readCache(AIRPORTS_CACHE_KEY);
  return stored ? dedupeAirports(stored) : null;
})();
let cachedFlights = readCache(FLIGHTS_CACHE_KEY);

// Reusable GET helper that returns parsed JSON or null on failure
async function getJson(endpoint) {
  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// Synchronous getters reading memory cache
export function getAirportsSync() {
  return cachedAirports || [];
}

export function getFlightsSync() {
  return cachedFlights || [];
}

// Find airport by IATA code synchronously from cache
export function findAirportSync(iata) {
  if (!iata) return null;
  const code = iata.trim().toUpperCase();
  return (
    getAirportsSync().find((a) => a.iata?.toUpperCase() === code) || null
  );
}

// Fetch all airports from MySQL or search by query (?query=del)
export async function getAirports(query = '') {
  const q = query.trim();
  const endpoint = q
    ? `/airports?query=${encodeURIComponent(q)}`
    : '/airports';

  const data = await getJson(endpoint);
  if (Array.isArray(data)) {
    const clean = dedupeAirports(data);
    if (!q) {
      cachedAirports = clean;
      writeCache(AIRPORTS_CACHE_KEY, clean);
    }
    return clean;
  }
  return cachedAirports || [];
}

// Fetch a single airport by its IATA code
export async function getAirportByIata(iata) {
  if (!iata) return null;
  const data = await getJson(`/airports/${encodeURIComponent(iata.trim())}`);
  return data || findAirportSync(iata);
}

// Fetch flights from MySQL with optional filters (?from=DEL&to=BOM)
export async function getFlights(filters = {}) {
  const params = new URLSearchParams();
  if (filters.from) params.set('from', filters.from.trim());
  if (filters.to) params.set('to', filters.to.trim());
  if (filters.airline) params.set('airline', filters.airline.trim());
  if (filters.status) params.set('status', filters.status.trim());

  const qs = params.toString();
  const endpoint = qs ? `/flights?${qs}` : '/flights';

  const data = await getJson(endpoint);
  if (Array.isArray(data)) {
    if (!qs) {
      cachedFlights = data;
      writeCache(FLIGHTS_CACHE_KEY, data);
    }
    return data;
  }
  return cachedFlights || [];
}

// Fetch a single flight by flight number
export async function getFlightByNumber(flightNumber) {
  if (!flightNumber) return null;
  const num = flightNumber.trim();
  const data = await getJson(`/flights/${encodeURIComponent(num)}`);
  if (data) return data;

  const target = num.toUpperCase();
  return (
    getFlightsSync().find((f) => f.flightNumber?.toUpperCase() === target) ||
    null
  );
}
