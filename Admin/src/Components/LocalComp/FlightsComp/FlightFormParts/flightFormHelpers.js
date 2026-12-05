export const AIRLINE_OPTIONS = [
  { name: 'IndiGo', prefix: '6E' },
  { name: 'Air India', prefix: 'AI' },
  { name: 'Vistara', prefix: 'UK' },
  { name: 'Akasa Air', prefix: 'QP' },
  { name: 'SpiceJet', prefix: 'SG' },
  { name: 'SkyFlow Air', prefix: 'SF' },
  { name: 'Emirates', prefix: 'EK' },
  { name: 'Singapore Airlines', prefix: 'SQ' },
  { name: 'Lufthansa', prefix: 'LH' },
  { name: 'British Airways', prefix: 'BA' },
]

export const TRIP_TYPES = [
  { value: 'One Way', active: true },
  { value: 'Round Trip', active: false },
  { value: 'Multi City', active: false },
]

export const STATUS_OPTIONS = [
  'Scheduled',
  'On Time',
  'Boarding',
  'Limited Seats',
  'Delayed',
  'Landed',
  'Completed',
  'Cancelled',
]

export const AIRCRAFT_OPTIONS = [
  'Airbus A320neo',
  'Airbus A321neo',
  'Boeing 737 MAX 8',
  'Boeing 787-9 Dreamliner',
  'Airbus A350-900',
  'Boeing 777-300ER',
]

export const emptyStop = () => ({
  airportName: '',
  city: '',
  state: '',
  iata: '',
  layover: '1h 30m',
})

export const parseStopDetails = (raw) => {
  if (!raw) return []
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const getTodayIso = () => new Date().toISOString().split('T')[0]

const format12Hour = (time24) => {
  if (!time24 || !time24.includes(':')) return time24 || ''
  const [hStr, mStr] = time24.split(':')
  let h = Number.parseInt(hStr, 10)
  const period = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${String(h).padStart(2, '0')}:${mStr} ${period}`
}

const to24Hour = (timeStr) => {
  if (!timeStr) return ''
  if (/^\d{2}:\d{2}$/.test(timeStr)) return timeStr
  const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (!match) return ''
  let h = Number.parseInt(match[1], 10)
  const period = match[3].toUpperCase()
  if (period === 'PM' && h !== 12) h += 12
  if (period === 'AM' && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:${match[2]}`
}

export const computeDuration = (dep24, arr24) => {
  if (!dep24 || !arr24) return ''
  const [dh, dm] = dep24.split(':').map(Number)
  const [ah, am] = arr24.split(':').map(Number)
  if (Number.isNaN(dh) || Number.isNaN(ah)) return ''
  let diff = ah * 60 + am - (dh * 60 + dm)
  if (diff <= 0) diff += 24 * 60
  return formatMinutes(diff)
}

export const formatMinutes = (totalMinutes) => {
  const mins = Math.max(0, Math.round(totalMinutes))
  return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`
}

export const parseMinutesLabel = (label) => {
  if (!label) return 0
  const text = String(label).toLowerCase()
  const hours = Number.parseFloat(text.match(/(\d+(?:\.\d+)?)\s*h/)?.[1] || 0)
  const mins = Number.parseInt(text.match(/(\d+)\s*m/)?.[1] || 0, 10)
  if (hours || mins) return Math.round(hours * 60 + mins)
  const fallback = Number.parseInt(text.replace(/[^0-9]/g, ''), 10)
  return Number.isNaN(fallback) ? 0 : fallback
}

export const addMinutesToTime24 = (time24, addMins) => {
  if (!time24 || !time24.includes(':')) return ''
  const [h, m] = time24.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return ''
  const total = (((h * 60 + m + Math.round(addMins)) % 1440) + 1440) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

const haversineKm = (a, b) => {
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)
  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)
  const sinDLat = Math.sin(dLat / 2)
  const sinDLon = Math.sin(dLon / 2)
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

const hasCoords = (airport) =>
  airport && Number.isFinite(Number(airport.latitude)) && Number.isFinite(Number(airport.longitude))

export const estimateRouteMinutes = (fromCode, toCode, stopList = [], airports = []) => {
  const findByCode = (code) => {
    const target = String(code || '').trim().toUpperCase()
    return target ? airports.find((a) => String(a.iata || '').trim().toUpperCase() === target) : null
  }

  const origin = findByCode(fromCode)
  const dest = findByCode(toCode)
  if (!hasCoords(origin) || !hasCoords(dest)) return null

  const stopAirports = stopList.map((s) => findByCode(s.iata)).filter(hasCoords)
  const legs = [origin, ...stopAirports, dest]

  let airMinutes = 0
  for (let i = 0; i < legs.length - 1; i++) {
    const km = haversineKm(legs[i], legs[i + 1])
    airMinutes += 35 + (km / 820) * 60
  }

  const layoverMinutes = stopList.reduce((sum, s) => sum + parseMinutesLabel(s.layover), 0)
  return Math.max(30, Math.round((airMinutes + layoverMinutes) / 5) * 5)
}

export const applyAutoDuration = (nextForm, airports = []) => {
  const estimated = estimateRouteMinutes(
    nextForm.fromAirportCode,
    nextForm.toAirportCode,
    nextForm.stopList,
    airports,
  )
  if (estimated) {
    return {
      ...nextForm,
      arrivalTime24: addMinutesToTime24(nextForm.departureTime24, estimated) || nextForm.arrivalTime24,
      duration: formatMinutes(estimated),
    }
  }
  const calc = computeDuration(nextForm.departureTime24, nextForm.arrivalTime24)
  return calc ? { ...nextForm, duration: calc } : nextForm
}

const resolveInitialInrFare = (flight) => {
  if (flight.economyFare) {
    return flight.currency === 'INR' || String(flight.fare || '').startsWith('₹')
      ? flight.economyFare
      : Math.round(flight.economyFare * 83.5)
  }
  const parsed = Number.parseInt(String(flight.fare || '4500').replace(/[^0-9]/g, ''), 10) || 4500
  return String(flight.fare || '').startsWith('$') ? Math.round(parsed * 83.5) : parsed
}

export const buildInitialForm = (editingFlight) => {
  if (!editingFlight) {
    return {
      airline: 'IndiGo',
      customAirline: '',
      flightNumber: '6E-',
      originCity: '',
      fromAirportCode: '',
      destinationCity: '',
      toAirportCode: '',
      departureDate: getTodayIso(),
      departureTime24: '09:00',
      arrivalTime24: '11:15',
      duration: '2h 15m',
      stops: 0,
      stopList: [],
      aircraft: 'Airbus A320neo',
      status: 'Scheduled',
      totalSeats: 180,
      economySeats: 144,
      premiumEconomySeats: 18,
      businessSeats: 14,
      firstClassSeats: 4,
      economyFare: 4500,
      premiumEconomyFare: 6525,
      businessFare: 10800,
      firstClassFare: 17100,
    }
  }

  const economyFare = resolveInitialInrFare(editingFlight)
  const parsedStops = parseStopDetails(editingFlight.stopDetails)
  const stopsCount = editingFlight.stops ?? (editingFlight.nonStop === false ? 1 : 0)

  return {
    airline: editingFlight.airline || 'IndiGo',
    customAirline: '',
    flightNumber: editingFlight.flightNumber || '',
    originCity: editingFlight.originCity || '',
    fromAirportCode: editingFlight.fromAirportCode || '',
    destinationCity: editingFlight.destinationCity || '',
    toAirportCode: editingFlight.toAirportCode || '',
    departureDate: editingFlight.departureDate || getTodayIso(),
    departureTime24: to24Hour(editingFlight.departureTime) || '08:30',
    arrivalTime24: to24Hour(editingFlight.arrivalTime) || '10:45',
    duration: editingFlight.duration || '2h 15m',
    stops: stopsCount,
    stopList: parsedStops.length ? parsedStops : Array.from({ length: stopsCount }, emptyStop),
    aircraft: editingFlight.aircraft || 'Airbus A320neo',
    status: editingFlight.status || 'Scheduled',
    totalSeats: editingFlight.totalSeats ?? 180,
    economySeats: editingFlight.economySeats ?? 144,
    premiumEconomySeats: editingFlight.premiumEconomySeats ?? 18,
    businessSeats: editingFlight.businessSeats ?? 14,
    firstClassSeats: editingFlight.firstClassSeats ?? 4,
    economyFare,
    premiumEconomyFare: editingFlight.premiumEconomyFare ?? Math.round(economyFare * 1.45),
    businessFare: editingFlight.businessFare ?? Math.round(economyFare * 2.4),
    firstClassFare: editingFlight.firstClassFare ?? Math.round(economyFare * 3.8),
  }
}

export const getCabinSeatTotal = (form) =>
  Number(form.economySeats || 0) +
  Number(form.premiumEconomySeats || 0) +
  Number(form.businessSeats || 0) +
  Number(form.firstClassSeats || 0)

export const validateFlightForm = (form) => {
  const airline = form.airline === 'CUSTOM' ? form.customAirline.trim() : form.airline.trim()
  if (!airline || !form.flightNumber.trim()) return 'Please provide an airline and flight number.'
  if (!form.originCity.trim() || !form.fromAirportCode.trim() || !form.destinationCity.trim() || !form.toAirportCode.trim()) {
    return 'Please select both origin and destination airports.'
  }
  if (form.fromAirportCode.trim().toUpperCase() === form.toAirportCode.trim().toUpperCase()) {
    return 'Origin and destination airport codes cannot be the same.'
  }
  if (form.stopList.some((s) => !s.city?.trim() || !s.iata?.trim() || !s.airportName?.trim())) {
    return 'Please fill airport name, city, and IATA code for every stop.'
  }
  if (Number(form.totalSeats) <= 0 || getCabinSeatTotal(form) > Number(form.totalSeats || 0)) {
    return 'Check total seats and cabin seat allocation.'
  }
  if (Number(form.economyFare) <= 0) return 'Economy fare (INR) must be greater than 0.'
  return ''
}

export const buildFlightPayload = (form) => ({
  flightNumber: form.flightNumber.trim().toUpperCase(),
  airline: form.airline === 'CUSTOM' ? form.customAirline.trim() : form.airline.trim(),
  originCity: form.originCity.trim(),
  destinationCity: form.destinationCity.trim(),
  fromAirportCode: form.fromAirportCode.trim().toUpperCase(),
  toAirportCode: form.toAirportCode.trim().toUpperCase(),
  tripType: 'One Way',
  departureDate: form.departureDate,
  departureTime: format12Hour(form.departureTime24),
  arrivalTime: format12Hour(form.arrivalTime24),
  duration: form.duration.trim() || '2h 15m',
  stops: form.stopList.length,
  nonStop: form.stopList.length === 0,
  stopDetails: form.stopList.length ? JSON.stringify(form.stopList) : null,
  aircraft: form.aircraft,
  status: form.status,
  totalSeats: Number(form.totalSeats),
  economySeats: Number(form.economySeats),
  premiumEconomySeats: Number(form.premiumEconomySeats),
  businessSeats: Number(form.businessSeats),
  firstClassSeats: Number(form.firstClassSeats),
  economyFare: Number(form.economyFare),
  premiumEconomyFare: Number(form.premiumEconomyFare),
  businessFare: Number(form.businessFare),
  firstClassFare: Number(form.firstClassFare),
  currency: 'INR',
  fare: `₹${Number(form.economyFare)}`,
})
