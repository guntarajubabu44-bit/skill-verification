import { useEffect, useState, type ReactNode } from 'react'
import type { Socket } from 'socket.io-client'
import { connectSocket, disconnectSocket, getSocket } from '@/lib/socket'
import { useAppSelector } from '@/lib/hooks'
import { SocketContext, SocketStatusContext, type SocketStatus } from './socketContext'

export function SocketProvider({ children }: { children: ReactNode }) {
  const token = useAppSelector((state) => state.auth.accessToken)
  const authenticated = useAppSelector((state) => state.auth.authenticated)
  const activeToken = authenticated ? token : null
  const [activeSocket, setActiveSocket] = useState<Socket | null>(null)
  const [status, setStatus] = useState<SocketStatus>('offline')
  useEffect(() => {
    if (activeToken) {
      const socket = connectSocket(activeToken)
      setActiveSocket(socket)
      setStatus(socket.connected ? 'connected' : navigator.onLine ? 'reconnecting' : 'offline')
      const connected = () => setStatus('connected')
      const disconnected = () => setStatus(navigator.onLine ? 'reconnecting' : 'offline')
      const failed = () => setStatus(navigator.onLine ? 'reconnecting' : 'offline')
      const online = () => setStatus(socket.connected ? 'connected' : 'reconnecting')
      const offline = () => setStatus('offline')
      socket.on('connect', connected)
      socket.on('disconnect', disconnected)
      socket.on('connect_error', failed)
      window.addEventListener('online', online)
      window.addEventListener('offline', offline)
      return () => {
        socket.off('connect', connected)
        socket.off('disconnect', disconnected)
        socket.off('connect_error', failed)
        window.removeEventListener('online', online)
        window.removeEventListener('offline', offline)
      }
    } else {
      disconnectSocket()
      setActiveSocket(null)
      setStatus('offline')
    }
  }, [activeToken])
  return (
    <SocketStatusContext.Provider value={status}>
      <SocketContext.Provider value={activeToken ? activeSocket || getSocket() : null}>
        {children}
      </SocketContext.Provider>
    </SocketStatusContext.Provider>
  )
}
