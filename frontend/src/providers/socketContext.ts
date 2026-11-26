import { createContext } from 'react'
import type { Socket } from 'socket.io-client'

export type SocketStatus = 'connected' | 'reconnecting' | 'offline'
export const SocketContext = createContext<Socket | null>(null)
export const SocketStatusContext = createContext<SocketStatus>('offline')