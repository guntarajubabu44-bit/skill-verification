import { createContext } from 'react'
import type { CallJoin, CallRecord } from '@/features/calls/callsApi'

export type ActiveCall = {
  call: CallRecord
  joined: CallJoin
  localStream: MediaStream
  iceServers: RTCIceServer[]
}

export type CallContextValue = {
  activeCall: ActiveCall | null
  remoteStream: MediaStream | null
  connectionState: RTCPeerConnectionState
  remoteMedia: { micEnabled: boolean; cameraEnabled: boolean; screenSharing: boolean }
  media: { micEnabled: boolean; cameraEnabled: boolean; screenSharing: boolean }
  setActiveCall: (value: ActiveCall | null) => void
  toggleMic: () => void
  toggleCamera: () => void
  shareScreen: () => Promise<void>
  leave: (hostNotes?: string) => Promise<void>
  error: string | null
}

export const CallContext = createContext<CallContextValue | null>(null)
