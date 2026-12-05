import { useState } from 'react'
import { QrCode, RefreshCw, ScanLine, X } from 'lucide-react'
import { useAdminBookings } from '../../../context/useAdminBookings.js'
import './BookingsStyles/AdminBookingsShell.css'

function AdminBookingsShellView({ children }) {
  const {
    selectedFlight,
    feedback,
    dismissFeedback,
    openScanner,
    reloadBookings,
    handleScanTicket,
  } = useAdminBookings()
  const [quickCode, setQuickCode] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await reloadBookings()
    setIsRefreshing(false)
  }

  const submitQuickScan = async (event) => {
    event.preventDefault()
    if (!quickCode.trim() || isScanning) return
    setIsScanning(true)
    const res = await handleScanTicket(quickCode, Boolean(selectedFlight))
    setIsScanning(false)
    if (res.success) setQuickCode('')
  }

  return (
    <div className="ab-shell">
      <div className="ab-shell__header">
        <div className="ab-shell__title-box">
          <span className="ab-shell__eyebrow">SKYFLOW CMS · PASSENGER MANIFEST</span>
          <h1 className="ab-shell__title">Booked Flights &amp; Check-In</h1>
          <p className="ab-shell__subtitle">
            View booked flights, inspect passenger credentials, and scan QR tickets for check-in.
          </p>
        </div>

        <div className="ab-shell__scanner">
          <form className="ab-shell__scan-form" onSubmit={submitQuickScan}>
            <div className="ab-shell__scan-input-wrap">
              <ScanLine size={16} aria-hidden="true" />
              <input
                type="text"
                value={quickCode}
                onChange={(e) => setQuickCode(e.target.value)}
                placeholder={
                  selectedFlight
                    ? `Scan ticket / PNR for ${selectedFlight.flightNumber}`
                    : 'Scan QR token or enter PNR (e.g. SF5254)'
                }
                aria-label="Scan ticket QR or PNR"
              />
            </div>
            <button type="submit" className="ab-shell__scan-submit" disabled={isScanning}>
              {isScanning ? 'Checking...' : 'Check In'}
            </button>
          </form>

          <button
            type="button"
            className="ab-shell__refresh-btn"
            onClick={handleRefresh}
            disabled={isRefreshing}
            title="Sync latest bookings from DB"
            aria-label="Refresh bookings"
          >
            <RefreshCw size={16} aria-hidden="true" />
          </button>

          <button type="button" className="ab-shell__qr-btn" onClick={openScanner}>
            <QrCode size={16} aria-hidden="true" />
            <span>Scan QR Ticket</span>
          </button>
        </div>
      </div>

      {feedback?.message && (
        <div
          className={`ab-shell__alert ${feedback.type === 'error' ? 'is-error' : 'is-success'}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            className="ab-shell__alert-close"
            onClick={dismissFeedback}
            aria-label="Dismiss message"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="ab-shell__body">{children}</div>
    </div>
  )
}

export default function AdminBookingsShell({ children }) {
  return <AdminBookingsShellView>{children}</AdminBookingsShellView>
}
