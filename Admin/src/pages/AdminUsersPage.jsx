import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchAdminUsers, getAdminUsersSync, hasAdminUsersCache } from '../services/index.js'
import './AdminUsersPage.css'

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function AdminUsersPage() {
  const [usersData, setUsersData] = useState(getAdminUsersSync)
  const [isLoading, setIsLoading] = useState(() => !hasAdminUsersCache())
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState('ALL')

  const loadUsers = useCallback(async () => {
    setError('')
    const res = await fetchAdminUsers()
    setUsersData(res.data)
    if (!res.success && res.message) setError(res.message)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    const timer = setTimeout(loadUsers, 0)
    return () => clearTimeout(timer)
  }, [loadUsers])

  const handleRefresh = () => {
    setIsLoading(true)
    loadUsers()
  }

  const allUsersList = useMemo(
    () => [
      ...usersData.standardUsers.map((u) => ({ ...u, displayDate: u.createdAt })),
      ...usersData.googleUsers.map((g) => ({ ...g, displayDate: g.lastLogin })),
    ],
    [usersData],
  )

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return allUsersList.filter((user) => {
      if (filterType === 'STANDARD' && user.type !== 'Standard') return false
      if (filterType === 'GOOGLE' && user.type !== 'Google') return false
      if (!query) return true
      return Boolean(
        user.fullName?.toLowerCase().includes(query) ||
          user.email?.toLowerCase().includes(query),
      )
    })
  }, [allUsersList, searchQuery, filterType])

  return (
    <div className="users-page">
      <header className="users-header">
        <span className="admin-page__eyebrow">SKYFLOW ADMIN / USERS</span>
        <h1>Users</h1>
        <p>View and monitor all registered accounts and authentication providers.</p>
      </header>

      <section className="users-stats" aria-label="User statistics">
        <div className="users-stat-card">
          <span className="users-stat-card__label">Total Accounts</span>
          <span className="users-stat-card__value">{usersData.totalUsers}</span>
        </div>
        <div className="users-stat-card">
          <span className="users-stat-card__label">Standard (Email)</span>
          <span className="users-stat-card__value">{usersData.standardUsers.length}</span>
        </div>
        <div className="users-stat-card">
          <span className="users-stat-card__label">Google OAuth</span>
          <span className="users-stat-card__value">{usersData.googleUsers.length}</span>
        </div>
      </section>

      <section className="users-card" aria-label="User list">
        <div className="users-toolbar">
          <input
            type="search"
            className="users-search-input"
            placeholder="Search by name or email…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <div className="users-filter-group">
            {[
              { id: 'ALL', label: `All (${allUsersList.length})` },
              { id: 'STANDARD', label: `Standard (${usersData.standardUsers.length})` },
              { id: 'GOOGLE', label: `Google (${usersData.googleUsers.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`users-filter-btn ${filterType === tab.id ? 'active' : ''}`}
                onClick={() => setFilterType(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="users-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            {isLoading ? 'Loading…' : '↻ Refresh'}
          </button>
        </div>

        {error && (
          <div className="users-error-box" role="alert">
            <span>{error}</span>
            <button type="button" className="users-refresh-btn" onClick={handleRefresh}>
              Try Again
            </button>
          </div>
        )}

        <div className="users-table-wrapper">
          <table className="users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Provider</th>
                <th>Activity Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((u, idx) => {
                  const initial = (u.fullName || u.email || 'U')[0].toUpperCase()
                  return (
                    <tr key={`${u.type}-${u.id || idx}`}>
                      <td>
                        <div className="user-identity">
                          {u.picture ? (
                            <img
                              src={u.picture}
                              alt=""
                              className="user-avatar"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <span className="user-avatar-initials">{initial}</span>
                          )}
                          <span className="user-name">{u.fullName || 'Unnamed User'}</span>
                        </div>
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span
                          className={`badge ${
                            u.type === 'Google' ? 'badge--google' : 'badge--standard'
                          }`}
                        >
                          {u.type === 'Google' ? 'Google' : 'Standard'}
                        </span>
                      </td>
                      <td>{formatDate(u.displayDate)}</td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={4} className="users-state-box">
                    {isLoading ? 'Fetching users from database…' : 'No users found matching your filter.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
