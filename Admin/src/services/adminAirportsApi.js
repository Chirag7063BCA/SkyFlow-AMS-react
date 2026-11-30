import {
  readSessionCache,
  requestJson,
  writeSessionCache,
} from './apiClient.js'

const AIRPORTS_CACHE_KEY = 'skyflow_admin_airports_cache'
let airportsMemory = null

export function dedupeAirports(list) {
  if (!Array.isArray(list)) return []
  const seenCodes = new Set()
  const seenNames = new Set()

  return list.filter((airport) => {
    if (!airport) return false
    const iata = String(airport.iata || '').trim().toUpperCase()
    const city = String(airport.city || '').trim().toLowerCase()
    const name = String(airport.name || '').trim().toLowerCase()
    const nameKey = `${city}|${name}`

    if ((iata && seenCodes.has(iata)) || seenNames.has(nameKey)) {
      return false
    }
    if (iata) seenCodes.add(iata)
    seenNames.add(nameKey)
    return true
  })
}

export function getAdminAirportsSync() {
  if (airportsMemory) return airportsMemory
  const stored = readSessionCache(AIRPORTS_CACHE_KEY)
  if (stored) {
    airportsMemory = dedupeAirports(stored)
    return airportsMemory
  }
  return []
}

export async function fetchAdminAirports() {
  const cached = getAdminAirportsSync()
  if (cached.length > 0) return cached

  const { ok, data } = await requestJson('/admin/airports')
  if (ok && Array.isArray(data)) {
    const clean = dedupeAirports(data)
    airportsMemory = clean
    writeSessionCache(AIRPORTS_CACHE_KEY, clean)
    return clean
  }
  return cached
}
