import { createContext, useContext } from 'react'

export const AdminBookingsContext = createContext(null)

export function useAdminBookings() {
  return useContext(AdminBookingsContext)
}
