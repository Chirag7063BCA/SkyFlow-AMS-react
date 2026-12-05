import { useEffect, useState } from 'react'
import DashboardStats
  from '../Components/LocalComp/DashboardComp/DashboardStats.jsx'
import FlightStatusOverview
  from '../Components/LocalComp/DashboardComp/FlightStatusOverview.jsx'
import QuickActionsPanel
  from '../Components/LocalComp/DashboardComp/QuickActionsPanel.jsx'
import RecentBookingsCard
  from '../Components/LocalComp/DashboardComp/RecentBookingsCard.jsx'
import RecentFlightsCard
  from '../Components/LocalComp/DashboardComp/RecentFlightsCard.jsx'
import '../Components/LocalComp/DashboardComp/Dashboard.css'
import { requestJson } from '../services/index.js'

const INITIAL_DATA = {
  online: true,
  flights: [],
  bookings: [],
  totalUsers: 0,
  tickets: [],
}

async function fetchDashboardData() {
  const [fRes, bRes, uRes, tRes] = await Promise.all([
    requestJson('/admin/flights'),
    requestJson('/admin/bookings'),
    requestJson('/auth/users'),
    requestJson('/support/tickets'),
  ])

  const online = [fRes, bRes, uRes, tRes].some((r) => !r.networkError && r.ok)
  return {
    online,
    flights: Array.isArray(fRes.data) ? fRes.data : [],
    bookings: Array.isArray(bRes.data) ? bRes.data : [],
    totalUsers: uRes.data?.totalUsers || 0,
    tickets: Array.isArray(tRes.data?.tickets) ? tRes.data.tickets : [],
  }
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(INITIAL_DATA)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    fetchDashboardData().then((next) => {
      if (!cancelled) {
        setData(next)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const handleRefresh = async () => {
    setLoading(true)
    const next = await fetchDashboardData()
    setData(next)
    setLoading(false)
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
