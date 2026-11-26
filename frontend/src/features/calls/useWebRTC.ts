import { useCallback, useEffect, useRef, useState } from 'react'
import type { Socket } from 'socket.io-client'
import type { CallJoin } from './callsApi'
import { webRtcAdapter, type MediaAdapterSession } from './mediaAdapter'
import { isPolitePeer, shouldIgnoreOffer } from './negotiation'

type SignalEnvelope = {
  callId: string
  userId: string
  description?: RTCSessionDescriptionInit
  candidate?: RTCIceCandidateInit | null
}
type CallMedia = { micEnabled: boolean; cameraEnabled: boolean; screenSharing: boolean }

export function useWebRTC({
  socket,
  callId,
  joined,
  iceServers,
  localStream,
  userId,
  onRemoteLeave,
  onCallEnded,
}: {
  socket: Socket | null
  callId: string
  joined: CallJoin | null
  iceServers: RTCIceServer[]
  localStream: MediaStream | null
  userId: string
  onRemoteLeave?: () => void
  onCallEnded?: () => void
}) {
  const makingOffer = useRef(false)
  const ignoreOffer = useRef(false)
  const sessionRef = useRef<MediaAdapterSession | null>(null)
  const callbacks = useRef({ onRemoteLeave, onCallEnded })
  callbacks.current = { onRemoteLeave, onCallEnded }
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new')
  const [remoteMedia, setRemoteMedia] = useState<CallMedia>({
    micEnabled: true,
    cameraEnabled: true,
    screenSharing: false,
  })

  const emit = useCallback(
    (event: string, payload: Record<string, unknown>) => {
      if (socket?.connected) socket.emit(event, { ...payload, callId })
    },
    [callId, socket],
  )

  useEffect(() => {
    if (!socket || !joined || !localStream) return
    let cancelled = false
    let remotePeerId = joined.remoteParticipantId
    const session = webRtcAdapter.createSession({ iceServers }, localStream)
    sessionRef.current = session
    const peer = session.peer
    const remote = session.remoteStream
    peer.ontrack = () => setRemoteStream(remote)

    const joinSocketRoom = () => {
      socket.timeout(8000).emit(
        'call:join',
        { callId, token: joined.token },
        (
          error: Error | null,
          response: {
            ok: boolean
            message?: string
            participants?: { userId: string; micEnabled: boolean; cameraEnabled: boolean }[]
          },
        ) => {
          if (cancelled) return
          if (error || !response?.ok) {
            setConnectionState('failed')
            return
          }
          const remoteParticipant = response.participants?.[0]
          if (remoteParticipant) {
            remotePeerId = remoteParticipant.userId
            setRemoteMedia({
              micEnabled: remoteParticipant.micEnabled,
              cameraEnabled: remoteParticipant.cameraEnabled,
              screenSharing: false,
            })
          }
          if (remoteParticipant) {
            void peer
              .createOffer()
              .then((offer) => peer.setLocalDescription(offer))
              .then(() => emit('call:offer', { description: peer.localDescription?.toJSON() }))
              .catch(() => setConnectionState('failed'))
          }
        },
      )
    }

    const onOffer = async (signal: SignalEnvelope) => {
      if (signal.callId !== callId || signal.userId === userId || !signal.description) return
      remotePeerId = signal.userId
      const collision =
        signal.description.type === 'offer' &&
        (makingOffer.current || peer.signalingState !== 'stable')
      const polite = isPolitePeer(userId, remotePeerId)
      ignoreOffer.current = shouldIgnoreOffer({ polite, collision })
      if (ignoreOffer.current) return
      try {
        if (collision) await peer.setLocalDescription({ type: 'rollback' })
        await peer.setRemoteDescription(signal.description)
        if (signal.description.type === 'offer') {
          await peer.setLocalDescription(await peer.createAnswer())
          emit('call:answer', { description: peer.localDescription?.toJSON() })
        }
      } catch {
        setConnectionState('failed')
      }
    }

    const onAnswer = async (signal: SignalEnvelope) => {
      if (signal.callId !== callId || signal.userId === userId || !signal.description) return
      try {
        await peer.setRemoteDescription(signal.description)
      } catch {
        setConnectionState('failed')
      }
    }

    const onCandidate = async (signal: SignalEnvelope) => {
      if (signal.callId !== callId || signal.userId === userId || !signal.candidate) return
      try {
        await peer.addIceCandidate(signal.candidate)
      } catch (error) {
        if (!ignoreOffer.current) console.warn('Unable to add remote ICE candidate', error)
      }
    }

    const onMedia = (signal: {
      callId: string
      userId: string
      micEnabled?: boolean
      cameraEnabled?: boolean
      screenSharing?: boolean
    }) => {
      if (signal.callId !== callId || signal.userId === userId) return
      setRemoteMedia((current) => ({
        micEnabled: signal.micEnabled ?? current.micEnabled,
        cameraEnabled: signal.cameraEnabled ?? current.cameraEnabled,
        screenSharing: signal.screenSharing ?? current.screenSharing,
      }))
    }

    const onLeft = (signal: { callId?: string; userId?: string }) => {
      if ((!signal.callId || signal.callId === callId) && signal.userId !== userId)
        callbacks.current.onRemoteLeave?.()
    }
    const onEnded = (signal: { callId?: string }) => {
      if (!signal.callId || signal.callId === callId) callbacks.current.onCallEnded?.()
    }

    peer.onnegotiationneeded = async () => {
      try {
        makingOffer.current = true
        await peer.setLocalDescription(await peer.createOffer())
        emit('call:offer', { description: peer.localDescription?.toJSON() })
      } catch {
        setConnectionState('failed')
      } finally {
        makingOffer.current = false
      }
    }
    peer.onicecandidate = (event) =>
      emit('call:ice-candidate', { candidate: event.candidate?.toJSON() || null })
    peer.onconnectionstatechange = () => {
      setConnectionState(peer.connectionState)
      if (peer.connectionState === 'failed') {
        void peer.restartIce()
        void peer
          .createOffer({ iceRestart: true })
          .then((offer) => peer.setLocalDescription(offer))
          .then(() => emit('call:offer', { description: peer.localDescription?.toJSON() }))
          .catch(() => setConnectionState('failed'))
      }
    }
    socket.on('connect', joinSocketRoom)
    socket.on('call:offer', onOffer)
    socket.on('call:answer', onAnswer)
    socket.on('call:ice-candidate', onCandidate)
    socket.on('call:toggle-media', onMedia)
    socket.on('call:leave', onLeft)
    socket.on('call:ended', onEnded)
    if (socket.connected) joinSocketRoom()

    return () => {
      cancelled = true
      socket.off('connect', joinSocketRoom)
      socket.off('call:offer', onOffer)
      socket.off('call:answer', onAnswer)
      socket.off('call:ice-candidate', onCandidate)
      socket.off('call:toggle-media', onMedia)
      socket.off('call:leave', onLeft)
      socket.off('call:ended', onEnded)
      webRtcAdapter.close(session)
      if (sessionRef.current === session) sessionRef.current = null
      setRemoteStream(null)
    }
  }, [callId, emit, iceServers, joined, localStream, socket, userId])

  const toggleMedia = useCallback(
    (media: CallMedia) => emit('call:toggle-media', { media }),
    [emit],
  )

  const replaceVideoTrack = useCallback(async (track: MediaStreamTrack | null) => {
    const peer = sessionRef.current?.peer
    const sender = peer?.getSenders().find((item) => item.track?.kind === 'video')
    if (sender) await sender.replaceTrack(track)
    else if (peer && track) peer.addTrack(track, new MediaStream([track]))
  }, [])

  const addLocalTrack = useCallback((track: MediaStreamTrack) => {
    const session = sessionRef.current
    if (session) session.peer.addTrack(track, session.localStream)
  }, [])

  return {
    remoteStream,
    connectionState,
    remoteMedia,
    toggleMedia,
    replaceVideoTrack,
    addLocalTrack,
  }
}
