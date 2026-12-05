import { useCallback, useEffect, useState } from 'react'
import DashboardStats from '../Components/LocalComp/DashboardComp/DashboardStats.jsx'
import FlightStatusOverview from '../Components/LocalComp/DashboardComp/FlightStatusOverview.jsx'
import QuickActionsPanel from '../Components/LocalComp/DashboardComp/QuickActionsPanel.jsx'
import RecentBookingsCard from '../Components/LocalComp/DashboardComp/RecentBookingsCard.jsx'
import RecentFlightsCard from '../Components/LocalComp/DashboardComp/RecentFlightsCard.jsx'
import '../Components/LocalComp/DashboardComp/Dashboard.css'
import {
  fetchAdminBookings,
  fetchAdminFlights,
  fetchAdminTickets,
  fetchAdminUsers,
  getAdminBookingsSync,
  getAdminFlightsSync,
  getAdminTicketsSync,
  getAdminUsersSync,
} from '../services/index.js'

function readSnapshot() {
  return {
    online: true,
    flights: getAdminFlightsSync(),
    bookings: getAdminBookingsSync(),
    totalUsers: getAdminUsersSync().totalUsers || 0,
    tickets: getAdminTicketsSync(),
  }
}

async function fetchDashboardData() {
  const [fRes, bRes, uRes, tRes] = await Promise.all([
    fetchAdminFlights(),
    fetchAdminBookings(),
    fetchAdminUsers(),
    fetchAdminTickets(),
  ])

  const online = [fRes, bRes, uRes, tRes].some((r) => r.success)
  return {
    online,
    flights: fRes.flights || [],
    bookings: bRes.bookings || [],
    totalUsers: uRes.data?.totalUsers || 0,
    tickets: tRes.tickets || [],
  }
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(readSnapshot)
  const [loading, setLoading] = useState(() => getAdminFlightsSync().length === 0)

  const syncDashboard = useCallback(async () => {
    const next = await fetchDashboardData()
    setData(next)
    setLoading(false)
  }, [])

  useEffect(() => {
    const timer = setTimeout(syncDashboard, 0)
    return () => clearTimeout(timer)
  }, [syncDashboard])

  const handleRefresh = () => {
    setLoading(true)
    syncDashboard()
  }

  return (
    <div className="dash-page">
      <header className="dash-header">
        <div>
          <span className="admin-page__eyebrow">SKYFLOW ADMIN / OVERVIEW</span>
          <h1>Dashboard</h1>
          <p>Live summary of flights, bookings, users, and support tickets.</p>
        </div>

        <div className="dash-header__actions">
          <span
            className={`dash-status ${
              data.online ? 'dash-status--online' : 'dash-status--offline'
            }`}
          >
            <span className="dash-status__dot" />
            {data.online ? 'API Online' : 'Server Offline'}
          </span>
          <button
            type="button"
            className="dash-refresh-btn"
            onClick={handleRefresh}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </header>

      <DashboardStats
        flights={data.flights}
        bookings={data.bookings}
        totalUsers={data.totalUsers}
      />

      <div className="dash-grid">
        <RecentBookingsCard bookings={data.bookings} loading={loading} />
        <FlightStatusOverview flights={data.flights} />
        <RecentFlightsCard flights={data.flights} loading={loading} />
        <QuickActionsPanel tickets={data.tickets} />
      </div>
    </div>
  )
}
