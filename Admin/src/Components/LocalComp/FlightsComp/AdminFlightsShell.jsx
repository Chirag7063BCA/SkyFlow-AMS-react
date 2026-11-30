import { EyeOff, Plus, X } from 'lucide-react'
import { AdminFlightsProvider } from '../../../context/AdminFlightsContext.jsx'
import { useAdminFlights } from '../../../context/useAdminFlights.js'
import './FlightsStyles/AdminFlightsShell.css'

function AdminFlightsShellView({
  isFormOpen: propIsFormOpen,
  onToggleForm: propOnToggleForm,
  feedback: propFeedback,
  onDismissFeedback: propOnDismissFeedback,
  children,
}) {
  const ctx = useAdminFlights()
  const isFormOpen = propIsFormOpen ?? ctx?.isFormOpen ?? true
  const onToggleForm = propOnToggleForm ?? ctx?.toggleForm
  const feedback = propFeedback !== undefined ? propFeedback : ctx?.feedback
  const onDismissFeedback = propOnDismissFeedback ?? ctx?.dismissFeedback

  return (
    <section className="af-shell" aria-label="Flight management console">
      <header className="af-shell__header">
        <div>
          <span className="af-shell__eyebrow">SKYFLOW CMS · FLIGHT OPERATIONS</span>
          <h1 className="af-shell__title">Flight Release &amp; Inventory</h1>
          <p className="af-shell__subtitle">
            Create, publish, and manage flights directly in MySQL. Published flights appear immediately on the Client portal.
          </p>
        </div>

        <button
          type="button"
          className={`af-shell__cta ${isFormOpen ? 'is-secondary' : ''}`}
          onClick={onToggleForm}
        >
          {isFormOpen ? (
            <>
              <EyeOff size={16} aria-hidden="true" />
              <span>Hide Release Form</span>
            </>
          ) : (
            <>
              <Plus size={16} aria-hidden="true" />
              <span>Release New Flight</span>
            </>
          )}
        </button>
      </header>

      {feedback?.message && (
        <div
          className={`af-shell__alert ${feedback.type === 'error' ? 'is-error' : 'is-success'}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            className="af-shell__alert-close"
            onClick={onDismissFeedback}
            aria-label="Dismiss notification"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="af-shell__body">{children}</div>
    </section>
  )
}

export default function AdminFlightsShell(props) {
  if (props.onToggleForm) {
    return <AdminFlightsShellView {...props} />
  }
  return (
    <AdminFlightsProvider>
      <AdminFlightsShellView {...props} />
    </AdminFlightsProvider>
  )
}
