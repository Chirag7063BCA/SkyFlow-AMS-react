import { useState } from 'react'
import { useAdminFlights } from '../../../context/useAdminFlights.js'
import AdminFlightIdentitySection from './FlightFormParts/AdminFlightIdentitySection.jsx'
import AdminFlightPricingSection from './FlightFormParts/AdminFlightPricingSection.jsx'
import AdminFlightRouteSection from './FlightFormParts/AdminFlightRouteSection.jsx'
import {
  AIRLINE_OPTIONS,
  applyAutoDuration,
  buildFlightPayload,
  buildInitialForm,
  computeDuration,
  emptyStop,
  validateFlightForm,
} from './FlightFormParts/flightFormHelpers.js'
import './FlightsStyles/AdminFlightForm.css'

function AdminFlightFormContent({
  airports = [],
  editingFlight = null,
  isSubmitting = false,
  onSubmit,
  onCancelEdit,
}) {
  const [form, setForm] = useState(() => buildInitialForm(editingFlight))
  const [localError, setLocalError] = useState('')

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const handleAirlineSelect = (value) => {
    const matched = AIRLINE_OPTIONS.find((item) => item.name === value)
    setForm((prev) => {
      const suffix = prev.flightNumber.includes('-')
        ? prev.flightNumber.split('-').slice(1).join('-')
        : prev.flightNumber
      return {
        ...prev,
        airline: value,
        flightNumber: matched ? `${matched.prefix}-${suffix}` : prev.flightNumber,
      }
    })
  }

  const patchRouteForm = (updater) => {
    setForm((prev) => applyAutoDuration(updater(prev), airports))
  }

  const handleStopsCountChange = (count) => {
    const nextCount = Math.max(0, Number(count) || 0)
    patchRouteForm((prev) => ({
      ...prev,
      stops: nextCount,
      stopList: Array.from({ length: nextCount }, (_, i) => prev.stopList[i] || emptyStop()),
    }))
  }

  const handleTimeChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'departureTime24') {
        return applyAutoDuration(next, airports)
      }
      const calc = computeDuration(next.departureTime24, next.arrivalTime24)
      if (calc) next.duration = calc
      return next
    })
  }

  const handleEconomyFareChange = (value) => {
    const eco = Math.max(0, Number(value) || 0)
    setForm((prev) => ({
      ...prev,
      economyFare: eco,
      premiumEconomyFare: Math.round(eco * 1.45),
      businessFare: Math.round(eco * 2.4),
      firstClassFare: Math.round(eco * 3.8),
    }))
  }

  const handleNumberChange = (field, value) =>
    setField(field, Math.max(0, Number(value) || 0))

  const handleSubmit = (event) => {
    event.preventDefault()
    const error = validateFlightForm(form)
    setLocalError(error)
    if (!error) onSubmit?.(buildFlightPayload(form))
  }

  return (
    <form className="af-form" onSubmit={handleSubmit}>
      <div className="af-form__top">
        <div>
          <h2>
            {editingFlight ? `Edit Flight ${editingFlight.flightNumber}` : 'Release New Flight'}
          </h2>
          <p>Set airline, route, stops, seat capacity, and INR fares.</p>
        </div>
        {editingFlight && (
          <button type="button" className="af-form__cancel-edit" onClick={onCancelEdit}>
            Cancel Edit
          </button>
        )}
      </div>

      {localError && (
        <p className="af-form__error" role="alert">
          {localError}
        </p>
      )}

      <AdminFlightIdentitySection
        form={form}
        onSelectAirline={handleAirlineSelect}
        onFieldChange={setField}
      />

      <AdminFlightRouteSection
        form={form}
        airports={airports}
        onPatchForm={patchRouteForm}
        onFieldChange={setField}
        onTimeChange={handleTimeChange}
        onStopsCountChange={handleStopsCountChange}
      />

      <AdminFlightPricingSection
        form={form}
        onNumberChange={handleNumberChange}
        onEconomyFareChange={handleEconomyFareChange}
        onMatchTotal={(total) => setField('totalSeats', total)}
      />

      <footer className="af-form__footer">
        <button type="submit" className="af-form__submit" disabled={isSubmitting}>
          {isSubmitting
            ? 'Saving...'
            : editingFlight
              ? 'Save Flight Changes'
              : 'Release Flight to Client'}
        </button>
      </footer>
    </form>
  )
}

export default function AdminFlightForm(props) {
  const ctx = useAdminFlights()
  const isFormOpen = props.isFormOpen ?? ctx?.isFormOpen ?? true
  if (!isFormOpen) return null

  const editingFlight = props.editingFlight ?? ctx?.editingFlight ?? null
  return (
    <AdminFlightFormContent
      key={editingFlight?.id ?? 'new'}
      airports={props.airports ?? ctx?.airports ?? []}
      editingFlight={editingFlight}
      isSubmitting={props.isSubmitting ?? ctx?.isSubmitting ?? false}
      onSubmit={props.onSubmit ?? ctx?.handleSubmitFlight}
      onCancelEdit={props.onCancelEdit ?? ctx?.cancelEdit}
    />
  )
}
