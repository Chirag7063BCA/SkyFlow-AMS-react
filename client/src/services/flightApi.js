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

async function getJson(endpoint, retries = 1) {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`);
      if (res.ok) return await res.json();
      if ((res.status === 502 || res.status === 503) && attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 700));
        continue;
      }
      return null;
    } catch {
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 700));
        continue;
      }
      return null;
    }
  }
  return null;
}

export function getAirportsSync() {
  return cachedAirports || [];
}

export function decrementCachedFlightSeats(flightId, flightNumber, cabinClass = 'Economy', count = 1) {
  if (!Array.isArray(cachedFlights)) return [];
  const qty = Math.max(1, Number(count) || 1);
  const targetNum = String(flightNumber || '').trim().toUpperCase();
  const cabin = String(cabinClass || '').toLowerCase();

  cachedFlights = cachedFlights.map((flight) => {
    const matches = flightId ? flight.id === flightId : String(flight.flightNumber || '').trim().toUpperCase() === targetNum;
    if (!matches) return flight;

    const next = { ...flight };
    if (next.totalSeats != null) next.totalSeats = Math.max(0, next.totalSeats - qty);
    if (cabin.includes('first') && next.firstClassSeats != null) {
      next.firstClassSeats = Math.max(0, next.firstClassSeats - qty);
    } else if (cabin.includes('business') && next.businessSeats != null) {
      next.businessSeats = Math.max(0, next.businessSeats - qty);
    } else if (cabin.includes('premium') && next.premiumEconomySeats != null) {
      next.premiumEconomySeats = Math.max(0, next.premiumEconomySeats - qty);
    } else if (next.economySeats != null) {
      next.economySeats = Math.max(0, next.economySeats - qty);
    }
    return next;
  });

  return cachedFlights;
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
