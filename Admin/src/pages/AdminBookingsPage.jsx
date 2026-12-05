import AdminBookingsShell from '../Components/LocalComp/BookingsComp/AdminBookingsShell.jsx'
import AdminBookingStats from '../Components/LocalComp/BookingsComp/AdminBookingStats.jsx'
import AdminBookedFlightsList from '../Components/LocalComp/BookingsComp/AdminBookedFlightsList.jsx'
import AdminCheckInLogs from '../Components/LocalComp/BookingsComp/AdminCheckInLogs.jsx'
import AdminEndedFlightsList from '../Components/LocalComp/BookingsComp/AdminEndedFlightsList.jsx'
import AdminFlightPassengersList from '../Components/LocalComp/BookingsComp/AdminFlightPassengersList.jsx'
import AdminTicketScannerModal from '../Components/LocalComp/BookingsComp/AdminTicketScannerModal.jsx'

export default function AdminBookingsPage() {
  return (
    <AdminBookingsShell>
      <AdminBookingStats />
      <AdminBookedFlightsList />
      <AdminFlightPassengersList />
      <AdminCheckInLogs />
      <AdminEndedFlightsList />
      <AdminTicketScannerModal />
    </AdminBookingsShell>
  )
}
