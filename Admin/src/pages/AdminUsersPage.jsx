import { useState, useEffect, useMemo, useCallback } from 'react'
import './AdminUsersPage.css'

function formatDate(dateStr) {
  if (!dateStr) return '—'
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

export default function AdminUsersPage() {
  const [usersData, setUsersData] = useState({
    totalUsers: 0,
    standardUsers: [],
    googleUsers: [],
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState('ALL')

  const fetchUsers = useCallback(async () => {
    setError('')
    try {
      let res = await fetch('/api/auth/users').catch(() => null)
      let data = null
      if (res && res.ok) {
        data = await res.json()
      } else {
        res = await fetch('http://localhost:8080/api/auth/users')
        if (!res.ok) {
          throw new Error(`Failed to load users (HTTP ${res.status})`)
        }
        data = await res.json()
      }
      setUsersData({
        totalUsers: data.totalUsers || 0,
        standardUsers: data.standardUsers || [],
        googleUsers: data.googleUsers || [],
      })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to connect to server.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let ignore = false
    const load = async () => {
      try {
        let res = await fetch('/api/auth/users').catch(() => null)
        let data = null
        if (res && res.ok) {
          data = await res.json()
        } else {
          res = await fetch('http://localhost:8080/api/auth/users')
          if (!res.ok) {
            throw new Error(`Failed to load users (HTTP ${res.status})`)
          }
          data = await res.json()
        }
        if (!ignore) {
          setUsersData({
            totalUsers: data.totalUsers || 0,
            standardUsers: data.standardUsers || [],
            googleUsers: data.googleUsers || [],
          })
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : 'Unable to connect.',
          )
        }
      } finally {
        if (!ignore) {
          setIsLoading(false)
        }
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [])

  const handleRefresh = () => {
    setIsLoading(true)
    fetchUsers()
  }

  const allUsersList = useMemo(() => {
    const std = usersData.standardUsers.map((u) => ({
      ...u,
      displayDate: u.createdAt,
    }))
    const goog = usersData.googleUsers.map((g) => ({
      ...g,
      displayDate: g.lastLogin,
    }))
    return [...std, ...goog]
  }, [usersData])

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return allUsersList.filter((user) => {
      const matchesType =
        filterType === 'ALL' ||
        (filterType === 'STANDARD' && user.type === 'Standard') ||
        (filterType === 'GOOGLE' && user.type === 'Google')

      if (!matchesType) return false
      if (!query) return true

      const nameMatch = user.fullName?.toLowerCase().includes(query)
      const emailMatch = user.email?.toLowerCase().includes(query)
      return Boolean(nameMatch || emailMatch)
    })
  }, [allUsersList, searchQuery, filterType])

  return (
    <div className="users-page">
      <header className="users-header">
        <span className="admin-page__eyebrow">SKYFLOW ADMIN / USERS</span>
        <h1>Users</h1>
        <p>
          View and monitor all registered accounts and authentication providers.
        </p>
      </header>

      <section className="users-stats" aria-label="User statistics">
        <div className="users-stat-card">
          <span className="users-stat-card__label">Total Accounts</span>
          <span className="users-stat-card__value">
            {usersData.totalUsers}
          </span>
        </div>
        <div className="users-stat-card">
          <span className="users-stat-card__label">Standard (Email)</span>
          <span className="users-stat-card__value">
            {usersData.standardUsers.length}
          </span>
        </div>
        <div className="users-stat-card">
          <span className="users-stat-card__label">Google OAuth</span>
          <span className="users-stat-card__value">
            {usersData.googleUsers.length}
          </span>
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
            <button
              type="button"
              className={`users-filter-btn ${
                filterType === 'ALL' ? 'active' : ''
              }`}
              onClick={() => setFilterType('ALL')}
            >
              All ({allUsersList.length})
            </button>
            <button
              type="button"
              className={`users-filter-btn ${
                filterType === 'STANDARD' ? 'active' : ''
              }`}
              onClick={() => setFilterType('STANDARD')}
            >
              Standard ({usersData.standardUsers.length})
            </button>
            <button
              type="button"
              className={`users-filter-btn ${
                filterType === 'GOOGLE' ? 'active' : ''
              }`}
              onClick={() => setFilterType('GOOGLE')}
            >
              Google ({usersData.googleUsers.length})
            </button>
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
            <button
              type="button"
              className="users-refresh-btn"
              onClick={handleRefresh}
            >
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
                            <span className="user-avatar-initials">
                              {initial}
                            </span>
                          )}
                          <span className="user-name">
                            {u.fullName || 'Unnamed User'}
                          </span>
                        </div>
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span
                          className={`badge ${
                            u.type === 'Google'
                              ? 'badge--google'
                              : 'badge--standard'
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
                    {isLoading
                      ? 'Fetching users from database…'
                      : 'No users found matching your filter.'}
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
