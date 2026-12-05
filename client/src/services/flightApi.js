const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV
    ? '/api'
    : `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:8080/api`);

const AIRPORTS_CACHE_KEY = 'skyflow_client_airports_cache';

function readAirportsCache() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(AIRPORTS_CACHE_KEY) || 'null');
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeAirportsCache(value) {
  try {
    sessionStorage.setItem(AIRPORTS_CACHE_KEY, JSON.stringify(value));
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
  const stored = readAirportsCache();
  return stored ? dedupeAirports(stored) : null;
})();
let cachedFlights = null;

async function getJson(endpoint) {
  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export function getAirportsSync() {
  return cachedAirports || [];
}

export function getFlightsSync() {
  return cachedFlights || [];
}

export async function getAirports(query = '') {
  const q = query.trim();
  if (!q && cachedAirports?.length > 0) return cachedAirports;

  const endpoint = q ? `/airports?query=${encodeURIComponent(q)}` : '/airports';
  const data = await getJson(endpoint);
  if (Array.isArray(data)) {
    const clean = dedupeAirports(data);
    if (!q) {
      cachedAirports = clean;
      writeAirportsCache(clean);
    }
    return clean;
  }
  return cachedAirports || [];
}

export async function getFlights(filters = {}) {
  const params = new URLSearchParams();
  if (filters.from) params.set('from', filters.from.trim());
  if (filters.to) params.set('to', filters.to.trim());
  if (filters.airline) params.set('airline', filters.airline.trim());
  if (filters.status) params.set('status', filters.status.trim());

  const qs = params.toString();
  const data = await getJson(qs ? `/flights?${qs}` : '/flights');
  if (Array.isArray(data)) {
    if (!qs) cachedFlights = data;
    return data;
  }
  return cachedFlights || [];
}

export async function getFlightByNumber(flightNumber) {
  if (!flightNumber) return null;
  const num = flightNumber.trim();
  const data = await getJson(`/flights/${encodeURIComponent(num)}`);
  if (data) return data;

  const target = num.toUpperCase();
  return getFlightsSync().find((f) => f.flightNumber?.toUpperCase() === target) || null;
}
