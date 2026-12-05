import { useMemo, useState } from 'react'
import { CheckCircle2, Clock, Plane, QrCode, RefreshCw } from 'lucide-react'
import AdminLiveScanner from '../Components/LocalComp/BookingsComp/AdminLiveScanner.jsx'
import { useAdminBookings } from '../context/useAdminBookings.js'
import './AdminScannerPage.css'

export default function AdminScannerPage() {
  const {
    bookedFlights,
    checkInLogs,
    summary,
    scanResult,
    clearScanResult,
    handleScanTicket,
    handleToggleCheckIn,
    reloadBookings,
  } = useAdminBookings()

  const [selectedGateFlight, setSelectedGateFlight] = useState('')
  const [isRefreshing, setIsRefreshing] = useState(false)

  const activeFlight = useMemo(
    () => bookedFlights.find((f) => f.flightNumber === selectedGateFlight) || null,
    [bookedFlights, selectedGateFlight],
  )

  const gateStats = useMemo(() => {
    if (!activeFlight) {
      return {
        label: 'All Active Flights',
        came: summary.came,
        pending: summary.notCame,
      }
    }
    return {
      label: `${activeFlight.flightNumber} (${activeFlight.originCode} → ${activeFlight.destinationCode})`,
      came: activeFlight.cameCount,
      pending: activeFlight.notCameCount,
    }
  }, [activeFlight, summary])

  const refreshAll = async () => {
    setIsRefreshing(true)
    await reloadBookings()
    setIsRefreshing(false)
  }

  return (
    <div className="as-page">
      <div className="as-header">
        <div>
          <span className="as-eyebrow">SKYFLOW GATE CONTROL · LIVE QR CHECK-IN</span>
          <h1>Ticket Scanner System</h1>
          <p>
            Point the camera at any passenger&apos;s boarding pass QR code for instant product-style
            verification and check-in.
          </p>
        </div>

        <div className="as-header__controls">
          <label className="as-gate-select">
            <Plane size={15} aria-hidden="true" />
            <select
              value={selectedGateFlight}
              onChange={(e) => {
                setSelectedGateFlight(e.target.value)
                clearScanResult()
              }}
              aria-label="Filter scanner by flight"
            >
              <option value="">All Flights (Any Gate)</option>
              {bookedFlights.map((f) => (
                <option key={f.key} value={f.flightNumber}>
                  {f.flightNumber} · {f.originCode} → {f.destinationCode} ({f.cameCount}/{f.totalCount})
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="as-refresh-btn"
            onClick={refreshAll}
            disabled={isRefreshing}
            title="Sync latest bookings and logs"
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>{isRefreshing ? 'Syncing...' : 'Sync'}</span>
          </button>
        </div>
      </div>

      <div className="as-grid">
        <section className="as-panel" aria-label="Live ticket camera scanner">
          <div className="as-panel__head">
            <div className="as-panel__title">
              <QrCode size={18} aria-hidden="true" />
              <h2>{gateStats.label}</h2>
            </div>
            <div className="as-pill-group">
              <span className="as-count-pill is-in">
                <CheckCircle2 size={13} aria-hidden="true" />
                {gateStats.came} Checked In
              </span>
              <span className="as-count-pill is-wait">
                <Clock size={13} aria-hidden="true" />
                {gateStats.pending} Pending
              </span>
            </div>
          </div>

          <AdminLiveScanner
            expectedFlight={selectedGateFlight}
            scanResult={scanResult}
            onScan={handleScanTicket}
            onClearResult={clearScanResult}
            onUndoCheckIn={handleToggleCheckIn}
          />
        </section>

        <aside className="as-panel as-side" aria-label="Gate passenger queue and recent check-ins">
          {activeFlight && (
            <div className="as-side-block">
              <h3>Gate Manifest · {activeFlight.flightNumber}</h3>
              <div className="as-manifest-list">
                {activeFlight.passengers.map((p) => (
                  <div className={`as-manifest-item ${p.checkedIn ? 'is-in' : ''}`} key={p.id || p.pnr}>
                    <div>
                      <strong>{p.passenger}</strong>
                      <small>
                        {p.pnr} · Seat {p.seat}
                      </small>
                    </div>
                    <span className={`as-mini-badge ${p.checkedIn ? 'is-in' : 'is-wait'}`}>
                      {p.checkedIn ? 'Checked In' : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="as-side-block">
            <h3>Recent Scans &amp; Check-Ins</h3>
            {checkInLogs.length === 0 ? (
              <p className="as-empty-note">No check-in activity recorded yet.</p>
            ) : (
              <div className="as-log-list">
                {checkInLogs.slice(0, 10).map((log) => (
                  <div className="as-log-item" key={log.id}>
                    <div className="as-log-item__top">
                      <span className="as-pnr-tag">{log.pnr}</span>
                      <strong>{log.passengerName}</strong>
                      <span className="as-flight-tag">{log.flightNumber}</span>
                    </div>
                    <div className="as-log-item__meta">
                      <span>{log.action}</span>
                      <small>
                        {log.createdAt
                          ? new Date(log.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
