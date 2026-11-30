import AdminFlightAirportSelect from './AdminFlightAirportSelect.jsx'
import './FlightsStyles/AdminFlightStopsSection.css'

const AIRPORT_STATE_MAP = {
  DEL: 'Delhi',
  BOM: 'Maharashtra',
  PNQ: 'Maharashtra',
  NAG: 'Maharashtra',
  BLR: 'Karnataka',
  IXE: 'Karnataka',
  HYD: 'Telangana',
  MAA: 'Tamil Nadu',
  CJB: 'Tamil Nadu',
  CCU: 'West Bengal',
  IXB: 'West Bengal',
  AMD: 'Gujarat',
  STV: 'Gujarat',
  GOI: 'Goa',
  GOX: 'Goa',
  COK: 'Kerala',
  TRV: 'Kerala',
  CCJ: 'Kerala',
  JAI: 'Rajasthan',
  UDR: 'Rajasthan',
  LKO: 'Uttar Pradesh',
  VNS: 'Uttar Pradesh',
  AYJ: 'Uttar Pradesh',
  IXC: 'Chandigarh',
  ATQ: 'Punjab',
  SXR: 'Jammu & Kashmir',
  IXJ: 'Jammu & Kashmir',
  IXL: 'Ladakh',
  GAU: 'Assam',
  BBI: 'Odisha',
  IDR: 'Madhya Pradesh',
  PAT: 'Bihar',
  IXR: 'Jharkhand',
  DED: 'Uttarakhand',
  VTZ: 'Andhra Pradesh',
}

const LAYOVER_PRESETS = ['45m', '1h 00m', '1h 30m', '2h 00m']

export default function AdminFlightStopsSection({
  stopList = [],
  airports = [],
  onUpdateStop,
}) {
  if (!stopList.length) return null

  const handleAirportPick = (index, airport) => {
    const code = String(airport.iata || '').toUpperCase()
    onUpdateStop(index, {
      ...stopList[index],
      airportName: airport.name || '',
      city: airport.city || '',
      state: AIRPORT_STATE_MAP[code] || airport.country || '',
      iata: code,
    })
  }

  return (
    <div className="af-stops" aria-label="Stopover airport configuration">
      <div className="af-stops__head">
        <h4>Stopover Location &amp; Layover Time</h4>
        <p>Pick each stopover airport fetched from DB and set layover time.</p>
      </div>

      <div className="af-stops__list">
        {stopList.map((stop, index) => (
          <div className="af-stops__card" key={`stop-${index}`}>
            <div className="af-stops__card-head">
              <span>Stop #{index + 1}</span>
              {(stop.city || stop.iata) && (
                <span className="af-stops__preview">
                  {stop.city || 'City'}
                  {stop.state ? `, ${stop.state}` : ''} · {stop.airportName || 'Airport'} ({stop.iata || '—'})
                  {stop.layover ? ` · ${stop.layover}` : ''}
                </span>
              )}
            </div>

            <div className="af-stops__grid">
              <AdminFlightAirportSelect
                id={`stop-airport-${index}`}
                label="Stop Airport (City / IATA)"
                cityValue={stop.city}
                codeValue={stop.iata}
                airports={airports}
                placeholder="Search airport (e.g. Mumbai, BOM)"
                onSelectAirport={(airport) => handleAirportPick(index, airport)}
                onChangeManual={(val) =>
                  onUpdateStop(index, { ...stop, city: val })
                }
              />

              <label className="af-stops__field">
                <span>State / Location *</span>
                <input
                  type="text"
                  value={stop.state}
                  placeholder="e.g. Maharashtra"
                  onChange={(e) =>
                    onUpdateStop(index, { ...stop, state: e.target.value })
                  }
                />
              </label>

              <div className="af-stops__field">
                <span>Layover Time *</span>
                <input
                  type="text"
                  value={stop.layover}
                  placeholder="e.g. 1h 30m"
                  onChange={(e) =>
                    onUpdateStop(index, { ...stop, layover: e.target.value })
                  }
                />
                <div className="af-stops__presets">
                  {LAYOVER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`af-stops__preset ${stop.layover === preset ? 'is-active' : ''}`}
                      onClick={() =>
                        onUpdateStop(index, { ...stop, layover: preset })
                      }
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
