import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_BASE_URL, logoutAdmin } from '../services/index.js'
import './AdminSettingsPage.css'

const SETTINGS_KEY = 'skyflow_admin_settings'
const CACHE_KEYS = [
  'skyflow_admin_flights_cache',
  'skyflow_admin_airports_cache',
]
const DEFAULTS = {
  supportEmail: 'support@skyflow.com',
  currency: 'INR',
  defaultSeats: '180',
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS
  } catch {
    return DEFAULTS
  }
}

export default function AdminSettingsPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState(loadSettings)
  const [msg, setMsg] = useState({ saved: '', cache: '', api: '', err: false })

  const setField = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    setMsg((m) => ({ ...m, saved: '' }))
  }

  const handleSave = (e) => {
    e.preventDefault()
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(form))
    setMsg((m) => ({ ...m, saved: 'Settings saved.' }))
  }

  const handleReset = () => {
    setForm(DEFAULTS)
    localStorage.removeItem(SETTINGS_KEY)
    setMsg((m) => ({ ...m, saved: 'Defaults restored.' }))
  }

  const checkHealth = async () => {
    setMsg((m) => ({ ...m, api: 'Checking...', err: false }))
    try {
      const res = await fetch(`${API_BASE_URL}/auth/health`)
      const text = await res.text()
      if (!res.ok) throw new Error()
      setMsg((m) => ({ ...m, api: text || 'Server is online.', err: false }))
    } catch {
      setMsg((m) => ({ ...m, api: 'Server offline (port 8080).', err: true }))
    }
  }

  const clearCache = () => {
    CACHE_KEYS.forEach((k) => sessionStorage.removeItem(k))
    setMsg((m) => ({ ...m, cache: 'Cached flights & airports cleared.' }))
  }

  return (
    <div className="settings-page">
      <header className="settings-header">
        <span className="admin-page__eyebrow">SKYFLOW ADMIN / SETTINGS</span>
        <h1>Settings</h1>
        <p>Manage portal defaults, API health checks, and local cache.</p>
      </header>

      <div className="settings-grid">
        <section className="settings-card">
          <h2>Portal Preferences</h2>
          <form className="settings-form" onSubmit={handleSave}>
            <label className="settings-field">
              Support Email
              <input
                type="email"
                value={form.supportEmail}
                onChange={setField('supportEmail')}
                required
              />
            </label>
            <label className="settings-field">
              Default Currency
              <select value={form.currency} onChange={setField('currency')}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </label>
            <label className="settings-field">
              Default Seat Capacity
              <input
                type="number"
                min="20"
                max="600"
                value={form.defaultSeats}
                onChange={setField('defaultSeats')}
                required
              />
            </label>
            <div className="settings-row">
              <button type="submit" className="settings-btn">Save</button>
              <button
                type="button"
                className="settings-btn settings-btn--ghost"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
            {msg.saved && <p className="settings-msg">{msg.saved}</p>}
          </form>
        </section>

        <section className="settings-card">
          <h2>System & Session</h2>
          <div className="settings-meta">
            <strong>API:</strong> {API_BASE_URL}
          </div>
          <div className="settings-row">
            <button type="button" className="settings-btn" onClick={checkHealth}>
              Test Connection
            </button>
            <button
              type="button"
              className="settings-btn settings-btn--ghost"
              onClick={clearCache}
            >
              Clear Cache
            </button>
          </div>
          {msg.api && (
            <p className={`settings-msg${msg.err ? ' settings-msg--error' : ''}`}>
              {msg.api}
            </p>
          )}
          {msg.cache && <p className="settings-msg">{msg.cache}</p>}
          <div className="settings-meta">
            <strong>Session:</strong> Active (sessionStorage)
          </div>
          <div className="settings-row">
            <button
              type="button"
              className="settings-btn settings-btn--danger"
              onClick={() => {
                logoutAdmin()
                navigate('/admin', { replace: true })
              }}
            >
              Sign Out
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
