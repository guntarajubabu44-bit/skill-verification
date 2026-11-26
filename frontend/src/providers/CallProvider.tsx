import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useEndCallMutation, useLeaveCallMutation } from '@/features/calls/callsApi'
import { useWebRTC } from '@/features/calls/useWebRTC'
import { useAppSelector } from '@/lib/hooks'
import { useSocket, useSocketStatus } from '@/providers/socketHooks'
import { Button } from '@/components/ui/button'
import { CallContext, type ActiveCall, type CallContextValue } from './callContext'

export function CallProvider({ children }: { children: ReactNode }) {
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null)
  const [media, setMedia] = useState({
    micEnabled: true,
    cameraEnabled: true,
    screenSharing: false,
  })
  const [error, setError] = useState<string | null>(null)
  const socket = useSocket()
  const status = useSocketStatus()
  const userId = useAppSelector((state) => state.auth.user?._id || '')
  const [leaveRequest] = useLeaveCallMutation()
  const [endRequest] = useEndCallMutation()
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const screenTrack = useRef<MediaStreamTrack | null>(null)
  const navigate = useNavigate()
  const location = useLocation()

  const cleanup = useCallback(
    async (notifyServer: boolean, hostNotes = '') => {
      const current = activeCall
      if (!current) return
      if (notifyServer) {
        try {
          if (idOf(current.call.host) === userId)
            await endRequest({ id: current.call._id, hostNotes }).unwrap()
          else await leaveRequest(current.call._id).unwrap()
        } catch {
          if (idOf(current.call.host) === userId) toast.error('Could not save the call summary.')
        }
      }
      socket?.emit('call:room-leave', { callId: current.call._id })
      screenTrack.current?.stop()
      screenTrack.current = null
      current.localStream.getTracks().forEach((track) => track.stop())
      setActiveCall(null)
      setMedia({ micEnabled: true, cameraEnabled: true, screenSharing: false })
      setError(null)
    },
    [activeCall, endRequest, leaveRequest, socket, userId],
  )

  const webrtc = useWebRTC({
    socket,
    callId: activeCall?.call._id || '',
    joined: activeCall?.joined || null,
    iceServers: activeCall?.iceServers || [],
    localStream: activeCall?.localStream || null,
    userId,
    onRemoteLeave: () => setError('The other participant left the call.'),
    onCallEnded: () => {
      const callId = activeCall?.call._id
      if (callId) void cleanup(false).then(() => navigate(`/calls/${callId}/summary`))
    },
  })

  useEffect(() => {
    if (!activeCall) return
    if (status === 'connected') {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      reconnectTimer.current = null
      setError(null)
    } else if (!reconnectTimer.current) {
      setError('Connection interrupted. Reconnecting…')
      reconnectTimer.current = setTimeout(() => {
        toast.error('Call connection was lost.')
        void cleanup(true)
      }, 30_000)
    }
    return () => {
      if (status === 'connected' && reconnectTimer.current) {
        clearTimeout(reconnectTimer.current)
        reconnectTimer.current = null
      }
    }
  }, [activeCall, cleanup, status])

  useEffect(
    () => () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
    },
    [],
  )

  const toggleMic = useCallback(() => {
    if (!activeCall) return
    const enabled = !media.micEnabled
    activeCall.localStream.getAudioTracks().forEach((track) => {
      track.enabled = enabled
    })
    const next = { ...media, micEnabled: enabled }
    setMedia(next)
    socket?.emit('call:toggle-media', { callId: activeCall.call._id, media: next })
  }, [activeCall, media, socket])

  const toggleCamera = useCallback(() => {
    if (!activeCall) return
    if (!activeCall.localStream.getVideoTracks().length) {
      void navigator.mediaDevices
        .getUserMedia({ video: true })
        .then((cameraStream) => {
          const track = cameraStream.getVideoTracks()[0]
          if (!track) return
          activeCall.localStream.addTrack(track)
          webrtc.addLocalTrack(track)
          const next = { ...media, cameraEnabled: true }
          setMedia(next)
          socket?.emit('call:toggle-media', { callId: activeCall.call._id, media: next })
        })
        .catch(() => toast.error('Camera access is unavailable.'))
      return
    }
    const enabled = !media.cameraEnabled
    activeCall.localStream.getVideoTracks().forEach((track) => {
      track.enabled = enabled
    })
    const next = { ...media, cameraEnabled: enabled }
    setMedia(next)
    socket?.emit('call:toggle-media', { callId: activeCall.call._id, media: next })
  }, [activeCall, media, socket, webrtc.addLocalTrack])

  const stopScreenShare = useCallback(async () => {
    const track = screenTrack.current
    if (!track || !activeCall) return
    const cameraTrack = activeCall.localStream.getVideoTracks()[0]
    await webrtc.replaceVideoTrack(cameraTrack || null)
    track.stop()
    screenTrack.current = null
    const next = { ...media, screenSharing: false }
    setMedia(next)
    socket?.emit('call:toggle-media', { callId: activeCall.call._id, media: next })
  }, [activeCall, media, socket, webrtc.replaceVideoTrack])

  const shareScreen = useCallback(async () => {
    if (!activeCall || !navigator.mediaDevices?.getDisplayMedia) {
      toast.error('Screen sharing is unavailable in this browser.')
      return
    }
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const track = display.getVideoTracks()[0]
      if (!track) return
      screenTrack.current = track
      await webrtc.replaceVideoTrack(track)
      track.onended = () => {
        void stopScreenShare()
      }
      const next = { ...media, screenSharing: true }
      setMedia(next)
      socket?.emit('call:toggle-media', { callId: activeCall.call._id, media: next })
    } catch {
      toast.error('Screen sharing was cancelled or blocked.')
    }
  }, [activeCall, media, socket, stopScreenShare, webrtc.replaceVideoTrack])

  const value = useMemo<CallContextValue>(
    () => ({
      activeCall,
      remoteStream: webrtc.remoteStream,
      connectionState: webrtc.connectionState,
      remoteMedia: webrtc.remoteMedia,
      media,
      setActiveCall: (next) => {
        setMedia({
          micEnabled: Boolean(next?.localStream.getAudioTracks().length),
          cameraEnabled: Boolean(next?.localStream.getVideoTracks().length),
          screenSharing: false,
        })
        setError(null)
        setActiveCall(next)
      },
      toggleMic,
      toggleCamera,
      shareScreen,
      leave: (hostNotes) => cleanup(true, hostNotes),
      error,
    }),
    [
      activeCall,
      cleanup,
      error,
      media,
      shareScreen,
      toggleCamera,
      toggleMic,
      webrtc.connectionState,
      webrtc.remoteMedia,
      webrtc.remoteStream,
    ],
  )

  return (
    <CallContext.Provider value={value}>
      {children}
      {activeCall && !location.pathname.startsWith(`/calls/${activeCall.call._id}`) && (
        <div className="fixed bottom-4 right-4 z-50 w-64 overflow-hidden rounded-lg border bg-surface shadow-xl">
          <video
            className="aspect-video w-full bg-black object-cover"
            autoPlay
            playsInline
            ref={(element) => {
              if (element && webrtc.remoteStream) element.srcObject = webrtc.remoteStream
            }}
          />
          <div className="flex items-center justify-between gap-2 p-2">
            <span className="min-w-0 flex-1 truncate text-xs font-medium">
              {error || 'Call in progress'}
            </span>
            <Button size="sm" onClick={() => navigate(`/calls/${activeCall.call._id}`)}>
              Return
            </Button>
            <Button size="sm" variant="outline" onClick={() => void cleanup(true)}>
              Leave
            </Button>
          </div>
        </div>
      )}
    </CallContext.Provider>
  )
}

function idOf(value: string | { _id: string }) {
  return typeof value === 'string' ? value : value._id
}
