import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom'
import AdminSidebar
  from './Components/Globalcomp/GlobalAfterloginComp/AdminSidebar.jsx'
import { AdminBookingsProvider } from './context/AdminBookingsContext.jsx'
import AdminBookingsPage from './pages/AdminBookingsPage.jsx'
import AdminDashboardPage from './pages/AdminDashboardPage.jsx'
import AdminFlightsPage from './pages/AdminFlightsPage.jsx'
import AdminLoginPage from './pages/AdminLoginPage.jsx'
import AdminScannerPage from './pages/AdminScannerPage.jsx'
import AdminSettingsPage from './pages/AdminSettingsPage.jsx'
import AdminUsersPage from './pages/AdminUsersPage.jsx'
import { loginAdmin } from './services/index.js'

function AdminBookingsLayout() {
  return (
    <AdminBookingsProvider>
      <Outlet />
    </AdminBookingsProvider>
  )
}

function AppRoutes() {
  const navigate = useNavigate()

  const handleLogin = async (credentials) => {
    await loginAdmin(credentials)
    navigate('/admin/dashboard', { replace: true })
  }

  return (
    <Routes>
      <Route path="/" element={<AdminLoginPage onLogin={handleLogin} />} />
      <Route path="/admin" element={<AdminLoginPage onLogin={handleLogin} />} />
      <Route element={<AdminSidebar />}>
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route
          path="/admin/flights"
          element={<AdminFlightsPage />}
        />
        <Route element={<AdminBookingsLayout />}>
          <Route
            path="/admin/bookings"
            element={<AdminBookingsPage />}
          />
          <Route
            path="/admin/scanner"
            element={<AdminScannerPage />}
          />
        </Route>
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route
          path="/admin/passengers"
          element={<Navigate to="/admin/users" replace />}
        />
        <Route path="/admin/settings" element={<AdminSettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
