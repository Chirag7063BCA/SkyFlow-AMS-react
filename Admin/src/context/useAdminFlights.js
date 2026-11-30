import { createContext, useContext } from 'react'

export const AdminFlightsContext = createContext(null)

export function useAdminFlights() {
  return useContext(AdminFlightsContext)
}
