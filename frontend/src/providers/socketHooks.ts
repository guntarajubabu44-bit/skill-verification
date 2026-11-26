import { useContext } from 'react'
import { SocketContext, SocketStatusContext } from './socketContext'

export function useSocket() {
  return useContext(SocketContext)
}

export function useSocketStatus() {
  return useContext(SocketStatusContext)
}