import { useContext } from 'react'
import { CallContext } from './callContext'

export function useCall() {
  const value = useContext(CallContext)
  if (!value) throw new Error('useCall must be used within CallProvider')
  return value
}
