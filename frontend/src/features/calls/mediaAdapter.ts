export type MediaAdapterSession = {
  peer: RTCPeerConnection
  localStream: MediaStream
  remoteStream: MediaStream
}

export interface MediaAdapter {
  createSession(configuration: RTCConfiguration, localStream: MediaStream): MediaAdapterSession
  close(session: MediaAdapterSession | null): void
}

export const webRtcAdapter: MediaAdapter = {
  createSession(configuration, localStream) {
    const peer = new RTCPeerConnection(configuration)
    const remoteStream = new MediaStream()
    for (const track of localStream.getTracks()) {
      try {
        peer.addTrack(track, localStream)
      } catch {
        const transceiver = peer.addTransceiver(track.kind, { direction: 'sendrecv' })
        void transceiver.sender.replaceTrack(track)
      }
    }
    peer.ontrack = (event) => {
      for (const track of event.streams[0]?.getTracks() || [event.track]) {
        if (!remoteStream.getTracks().some((existing) => existing.id === track.id))
          remoteStream.addTrack(track)
      }
    }
    return { peer, localStream, remoteStream }
  },
  close(session) {
    if (!session) return
    session.peer.ontrack = null
    session.peer.onicecandidate = null
    session.peer.onnegotiationneeded = null
    session.peer.onconnectionstatechange = null
    session.peer.close()
    for (const track of session.localStream.getTracks()) track.stop()
    for (const track of session.remoteStream.getTracks()) track.stop()
  },
}
