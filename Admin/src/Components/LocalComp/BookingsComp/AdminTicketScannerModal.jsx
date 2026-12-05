import { QrCode, X } from 'lucide-react'
import { useAdminBookings } from '../../../context/useAdminBookings.js'
import AdminLiveScanner from './AdminLiveScanner.jsx'
import './BookingsStyles/AdminTicketScannerModal.css'

export default function AdminTicketScannerModal() {
  const {
    isScannerOpen,
    closeScanner,
    selectedFlight,
    scanResult,
    clearScanResult,
    handleScanTicket,
    handleToggleCheckIn,
  } = useAdminBookings()

  if (!isScannerOpen) return null

  return (
    <div className="ab-scanner-backdrop" role="dialog" aria-modal="true" aria-label="Ticket scanner">
      <div className="ab-scanner-modal">
        <div className="ab-scanner-modal__head">
          <div className="ab-scanner-modal__title">
            <QrCode size={20} aria-hidden="true" />
            <div>
              <h2>Scan Ticket for Check-In</h2>
              <p>
                {selectedFlight
                  ? `Gate lock: ${selectedFlight.flightNumber} (${selectedFlight.originCode} → ${selectedFlight.destinationCode})`
                  : 'Point camera at boarding pass QR code to verify and check in'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="ab-scanner-modal__close"
            onClick={closeScanner}
            aria-label="Close scanner"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <AdminLiveScanner
          expectedFlight={selectedFlight?.flightNumber || ''}
          scanResult={scanResult}
          onScan={handleScanTicket}
          onClearResult={clearScanResult}
          onUndoCheckIn={handleToggleCheckIn}
        />
      </div>
    </div>
  )
}
