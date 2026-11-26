import { io, type Socket } from 'socket.io-client'

let socket: Socket | null = null
const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

export function connectSocket(token: string) {
  if (socket?.auth && (socket.auth as { token?: string }).token === token) return socket
  if (socket) {
    socket.disconnect()
    socket.auth = { token }
    socket.connect()
    return socket
  }
  socket = io(socketUrl, {
    autoConnect: false,
    withCredentials: true,
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
  })
  socket.connect()
  return socket
}

export function disconnectSocket() {
  socket?.disconnect()
  socket = null
}

export function getSocket() {
  return socket
}
