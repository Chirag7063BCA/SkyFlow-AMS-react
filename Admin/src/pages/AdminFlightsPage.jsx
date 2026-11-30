import AdminFlightsShell from '../Components/LocalComp/FlightsComp/AdminFlightsShell.jsx'
import AdminFlightStats from '../Components/LocalComp/FlightsComp/AdminFlightStats.jsx'
import AdminFlightForm from '../Components/LocalComp/FlightsComp/AdminFlightForm.jsx'
import AdminFlightSearchBar from '../Components/LocalComp/FlightsComp/AdminFlightSearchBar.jsx'
import AdminFlightList from '../Components/LocalComp/FlightsComp/AdminFlightList.jsx'

export default function AdminFlightsPage() {
  return (
    <AdminFlightsShell>
      <AdminFlightStats />
      <AdminFlightForm />
      <AdminFlightSearchBar />
      <AdminFlightList />
    </AdminFlightsShell>
  )
}
