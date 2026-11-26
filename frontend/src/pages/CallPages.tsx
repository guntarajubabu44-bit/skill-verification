import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  CalendarClock,
  Camera,
  CameraOff,
  Check,
  Clock3,
  Mic,
  MicOff,
  PhoneOff,
  ScreenShare,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader, StatusBadge } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ChatPanel } from '@/pages/ChatPages'
import {
  useGetCallQuery,
  useGetCallsQuery,
  useGetIceServersQuery,
  useJoinCallMutation,
  useScheduleCallMutation,
  type CallRecord,
} from '@/features/calls/callsApi'
import { useCall } from '@/providers/useCall'
import { useAppSelector } from '@/lib/hooks'

export function ScheduleCallDialog({
  submissionId,
  reviewId,
  label = 'Schedule call',
}: {
  submissionId?: string
  reviewId?: string
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const [scheduledAt, setScheduledAt] = useState('')
  const [durationMinutes, setDurationMinutes] = useState(30)
  const [scheduleCall, result] = useScheduleCallMutation()
  const navigate = useNavigate()
  async function submit(event: FormEvent) {
    event.preventDefault()
    try {
      const call = await scheduleCall({
        submissionId,
        reviewId,
        scheduledAt: new Date(scheduledAt).toISOString(),
        durationMinutes,
      }).unwrap()
      setOpen(false)
      navigate(`/calls/${call._id}/lobby`)
    } catch (error) {
      const message =
        error && typeof error === 'object' && 'data' in error
          ? (error as { data?: { message?: string } }).data?.message
          : undefined
      toast.error(message || 'Could not schedule the call.')
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <CalendarClock className="mr-2 size-4" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule a review call</DialogTitle>
          <DialogDescription>
            Choose a time and duration. Both participants can join ten minutes before the start.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(event) => void submit(event)}>
          <div className="space-y-2">
            <Label htmlFor="call-time">Date and time</Label>
            <Input
              id="call-time"
              type="datetime-local"
              required
              min={localDateTimeMin()}
              value={scheduledAt}
              onChange={(event) => setScheduledAt(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="call-duration">Duration</Label>
            <select
              id="call-duration"
              className="h-10 w-full rounded-md border bg-surface px-3"
              value={durationMinutes}
              onChange={(event) => setDurationMinutes(Number(event.target.value))}
            >
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>1 hour</option>
              <option value={90}>90 minutes</option>
              <option value={120}>2 hours</option>
            </select>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={!scheduledAt || result.isLoading}>
              {result.isLoading ? 'Scheduling…' : 'Schedule call'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function localDateTimeMin() {
  const date = new Date(Date.now() + 60_000)
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 16)
}

export function CallsPage() {
  const { data: calls = [], isLoading } = useGetCallsQuery()
  const [filter, setFilter] = useState<'upcoming' | 'live' | 'past'>('upcoming')
  const now = Date.now()
  const visible = calls.filter((call) =>
    filter === 'upcoming'
      ? call.status === 'upcoming' && new Date(call.scheduledAt).getTime() > now
      : filter === 'live'
        ? call.status === 'live'
        : ['completed', 'cancelled'].includes(call.status) ||
          (call.status === 'upcoming' && new Date(call.scheduledAt).getTime() <= now),
  )
  return (
    <div className="space-y-6">
      <PageHeader
        title="Calls"
        description="Scheduled review conversations and completed sessions."
      />
      <div className="flex gap-2" role="tablist" aria-label="Call status">
        {(['upcoming', 'live', 'past'] as const).map((value) => (
          <Button
            key={value}
            role="tab"
            aria-selected={filter === value}
            variant={filter === value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter(value)}
          >
            {value[0].toUpperCase() + value.slice(1)}
          </Button>
        ))}
      </div>
      <div className="space-y-3">
        {visible.map((call) => (
          <CallListItem key={call._id} call={call} />
        ))}
        {!isLoading && !visible.length && (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted">
              No {filter} calls.
            </CardContent>
          </Card>
        )}
        {isLoading && <p className="py-12 text-center text-sm text-muted">Loading calls…</p>}
      </div>
    </div>
  )
}

function CallListItem({ call }: { call: CallRecord }) {
  const title =
    typeof call.submission === 'string'
      ? 'Review call'
      : call.submission.challenge?.title || 'Review call'
  const to =
    call.status === 'completed' || call.status === 'cancelled'
      ? `/calls/${call._id}/summary`
      : `/calls/${call._id}/lobby`
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="min-w-0">
          <b className="block truncate">{title}</b>
          <p className="mt-1 text-sm text-muted">
            {new Date(call.scheduledAt).toLocaleString()} · {call.durationMinutes} minutes
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={call.status} />
          <Button size="sm" variant="outline" asChild>
            <Link to={to}>
              {call.status === 'completed'
                ? 'Summary'
                : call.status === 'live'
                  ? 'Rejoin'
                  : 'Lobby'}
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

type Device = { deviceId: string; label: string; kind: MediaDeviceKind }
export function CallLobbyPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data: call, isLoading } = useGetCallQuery(id)
  const { data: iceConfig } = useGetIceServersQuery()
  const [joinCall, joinState] = useJoinCallMutation()
  const { setActiveCall, activeCall } = useCall()
  const previewRef = useRef<HTMLVideoElement>(null)
  const [devices, setDevices] = useState<Device[]>([])
  const [cameraId, setCameraId] = useState('')
  const [microphoneId, setMicrophoneId] = useState('')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const transferred = useRef(false)
  const [retryPreview, setRetryPreview] = useState(0)
  const [previewError, setPreviewError] = useState('')
  const [hasCamera, setHasCamera] = useState(true)
  const [online, setOnline] = useState(navigator.onLine)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const onlineHandler = () => setOnline(true)
    const offlineHandler = () => setOnline(false)
    window.addEventListener('online', onlineHandler)
    window.addEventListener('offline', offlineHandler)
    return () => {
      window.removeEventListener('online', onlineHandler)
      window.removeEventListener('offline', offlineHandler)
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let cancelled = false
    let current: MediaStream | null = null
    transferred.current = false
    async function preview() {
      setPreviewError('')
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error('Camera and microphone access is not supported by this browser.')
        const next = await navigator.mediaDevices.getUserMedia({
          audio: microphoneId ? { deviceId: { exact: microphoneId } } : true,
          video: hasCamera
            ? cameraId
              ? { deviceId: { exact: cameraId }, width: { ideal: 1280 }, height: { ideal: 720 } }
              : { width: { ideal: 1280 }, height: { ideal: 720 } }
            : false,
        })
        if (cancelled) {
          next.getTracks().forEach((track) => track.stop())
          return
        }
        current = next
        setStream(next)
        if (previewRef.current) previewRef.current.srcObject = next
        const found = await navigator.mediaDevices.enumerateDevices()
        setDevices(
          found
            .filter((device) => device.kind === 'audioinput' || device.kind === 'videoinput')
            .map((device) => ({
              deviceId: device.deviceId,
              label:
                device.label ||
                `${device.kind === 'audioinput' ? 'Microphone' : 'Camera'} ${device.deviceId.slice(0, 4)}`,
              kind: device.kind,
            })),
        )
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Media permission was denied.'
        setPreviewError(message)
        if (hasCamera) {
          setHasCamera(false)
          try {
            const audioOnly = await navigator.mediaDevices.getUserMedia({
              audio: microphoneId ? { deviceId: { exact: microphoneId } } : true,
              video: false,
            })
            if (cancelled) {
              audioOnly.getTracks().forEach((track) => track.stop())
              return
            }
            current = audioOnly
            setStream(audioOnly)
          } catch (audioError) {
            setStream(null)
            setPreviewError(audioError instanceof Error ? audioError.message : message)
          }
        } else setStream(null)
      }
    }
    void preview()
    return () => {
      cancelled = true
      if (!transferred.current) current?.getTracks().forEach((track) => track.stop())
    }
  }, [cameraId, hasCamera, microphoneId, retryPreview])

  const allowed = call
    ? now >= new Date(call.scheduledAt).getTime() - 10 * 60_000 &&
      now <= new Date(call.scheduledAt).getTime() + (call.durationMinutes + 10) * 60_000
    : false
  const timeUntil = call ? Math.max(0, new Date(call.scheduledAt).getTime() - 10 * 60_000 - now) : 0
  const canJoin = Boolean(allowed && online && stream && iceConfig && call && !joinState.isLoading)

  async function join() {
    if (!call || !stream || !iceConfig) return
    try {
      const joined = await joinCall(call._id).unwrap()
      setActiveCall({ call, joined, localStream: stream, iceServers: iceConfig.iceServers })
      transferred.current = true
      setStream(null)
      navigate(`/calls/${call._id}`)
    } catch (error) {
      const message =
        error && typeof error === 'object' && 'data' in error
          ? (error as { data?: { message?: string } }).data?.message
          : undefined
      toast.error(message || 'Could not join this call.')
    }
  }

  if (isLoading || !call)
    return (
      <div className="p-10 text-center text-sm text-muted">
        {isLoading ? 'Loading call…' : 'Call not found.'}
      </div>
    )
  if (activeCall?.call._id === call._id) return <CallRoomPage />
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Before you join"
        description={`${callTitle(call)} · ${new Date(call.scheduledAt).toLocaleString()}`}
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
        <Card className="overflow-hidden">
          <div className="relative aspect-video bg-neutral-950">
            <video
              ref={previewRef}
              className="h-full w-full object-cover"
              autoPlay
              muted
              playsInline
            />
            {!hasCamera && (
              <div className="absolute inset-0 grid place-items-center text-white">
                <CameraOff className="size-8" />
                <span className="sr-only">Camera disabled</span>
              </div>
            )}
            {previewError && (
              <div
                role="alert"
                className="absolute bottom-3 left-3 right-3 rounded bg-black/75 p-3 text-sm text-white"
              >
                {previewError}
              </div>
            )}
          </div>
          <CardContent className="space-y-4 p-5">
            <div className="flex flex-wrap gap-2">
              <Button
                variant={hasCamera ? 'outline' : 'secondary'}
                size="sm"
                onClick={() => setHasCamera((value) => !value)}
              >
                {hasCamera ? (
                  <Camera className="mr-2 size-4" />
                ) : (
                  <CameraOff className="mr-2 size-4" />
                )}
                {hasCamera ? 'Camera on' : 'Audio only'}
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-muted">
                Camera
                <select
                  className="block h-10 w-full rounded-md border bg-surface px-3 text-sm text-foreground"
                  value={cameraId}
                  onChange={(event) => setCameraId(event.target.value)}
                  disabled={!hasCamera}
                >
                  <option value="">Default camera</option>
                  {devices
                    .filter((device) => device.kind === 'videoinput')
                    .map((device) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label}
                      </option>
                    ))}
                </select>
              </label>
              <label className="space-y-1 text-xs text-muted">
                Microphone
                <select
                  className="block h-10 w-full rounded-md border bg-surface px-3 text-sm text-foreground"
                  value={microphoneId}
                  onChange={(event) => setMicrophoneId(event.target.value)}
                >
                  <option value="">Default microphone</option>
                  {devices
                    .filter((device) => device.kind === 'audioinput')
                    .map((device) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label}
                      </option>
                    ))}
                </select>
              </label>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Call readiness</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="flex items-center gap-2 text-sm">
              {online ? (
                <Wifi className="size-4 text-emerald-600" />
              ) : (
                <WifiOff className="size-4 text-destructive" />
              )}
              {online ? 'Network connection available' : 'You are offline'}
            </p>
            <p className="flex items-center gap-2 text-sm">
              <Clock3 className="size-4 text-muted" />
              {allowed
                ? 'Your join window is open'
                : timeUntil
                  ? `Join opens in ${formatDuration(timeUntil)}`
                  : 'The join window has closed'}
            </p>
            {previewError && (
              <div role="alert" className="space-y-2 text-sm text-amber-700">
                <p>{previewError}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setRetryPreview((value) => value + 1)}
                >
                  Retry device access
                </Button>
              </div>
            )}
            <Button className="w-full" disabled={!canJoin} onClick={() => void join()}>
              {joinState.isLoading ? 'Joining…' : 'Join call'}
            </Button>
            <Button className="w-full" variant="ghost" asChild>
              <Link to="/calls">Back to calls</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function CallRoomPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data: call } = useGetCallQuery(id, { pollingInterval: 5000 })
  const {
    activeCall,
    remoteStream,
    connectionState,
    remoteMedia,
    media,
    toggleMic,
    toggleCamera,
    shareScreen,
    leave,
    error: callError,
  } = useCall()
  const localVideo = useRef<HTMLVideoElement>(null)
  const remoteVideo = useRef<HTMLVideoElement>(null)
  const [elapsed, setElapsed] = useState(0)
  const [notes, setNotes] = useState('')
  const localStream = activeCall?.call._id === id ? activeCall.localStream : null
  const userId = useAppSelector((state) => state.auth.user?._id || '')
  const isHost = call ? idOf(call.host) === userId : false

  useEffect(() => {
    if (localVideo.current && localStream) localVideo.current.srcObject = localStream
  }, [localStream])
  useEffect(() => {
    if (remoteVideo.current && remoteStream) remoteVideo.current.srcObject = remoteStream
  }, [remoteStream])
  useEffect(() => {
    if (!activeCall) return
    const started = new Date(activeCall.call.startedAt || activeCall.call.scheduledAt).getTime()
    const update = () => setElapsed(Math.max(0, Math.floor((Date.now() - started) / 1000)))
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [activeCall])

  async function finish(end = false) {
    if (end && !window.confirm('End this call for both participants?')) return
    if (!activeCall) {
      navigate(`/calls/${id}/summary`)
      return
    }
    await leave(end ? notes : '')
    navigate(`/calls/${id}/summary`)
  }

  if (!activeCall || activeCall.call._id !== id) {
    if (call?.status === 'completed' || call?.status === 'cancelled') return <CallSummaryPage />
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <h1 className="text-xl font-semibold">Call is not active on this device</h1>
        <p className="mt-2 text-sm text-muted">
          Join from the lobby to connect your camera and microphone.
        </p>
        <Button className="mt-5" asChild>
          <Link to={`/calls/${id}/lobby`}>Open lobby</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={callTitle(activeCall.call)}
        description={`${formatDuration(elapsed * 1000)} elapsed`}
        actions={
          <span className="flex items-center gap-2 text-sm">
            <span
              className={`size-2 rounded-full ${connectionState === 'connected' ? 'bg-emerald-500' : connectionState === 'connecting' || connectionState === 'new' ? 'animate-pulse bg-amber-500' : 'bg-destructive'}`}
            />
            {connectionState === 'connected'
              ? 'Good connection'
              : connectionState === 'failed'
                ? 'Reconnecting'
                : connectionState}
          </span>
        }
      />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-3">
          {callError && (
            <p
              role="status"
              className="border-l-2 border-amber-500 bg-amber-50 px-3 py-2 text-sm dark:bg-amber-950/20"
            >
              {callError}
            </p>
          )}
          <div className="relative aspect-video overflow-hidden rounded-lg bg-neutral-950">
            <video
              ref={remoteVideo}
              className="h-full w-full object-contain"
              autoPlay
              playsInline
            />
            {!remoteStream?.getVideoTracks().length && (
              <div className="absolute inset-0 grid place-items-center text-white">
                <div className="text-center">
                  <CameraOff className="mx-auto mb-2 size-8" />
                  <p className="text-sm">Waiting for the other participant</p>
                </div>
              </div>
            )}
            <div className="absolute bottom-3 right-3 w-[min(28%,240px)] overflow-hidden rounded-md border border-white/20 bg-black shadow-xl">
              <video
                ref={localVideo}
                className="aspect-video w-full object-cover"
                autoPlay
                muted
                playsInline
              />
              {!media.cameraEnabled && (
                <div className="absolute inset-0 grid place-items-center bg-neutral-900 text-white">
                  <CameraOff className="size-5" />
                </div>
              )}
              <span className="absolute bottom-1 left-2 text-[10px] text-white">
                You {!media.micEnabled && '· muted'}
              </span>
            </div>
          </div>
          {remoteMedia.screenSharing && (
            <p className="text-sm text-muted">Other participant is sharing their screen.</p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-lg border bg-surface p-3">
            <Button
              size="icon"
              variant={media.micEnabled ? 'outline' : 'destructive'}
              aria-label={media.micEnabled ? 'Mute microphone' : 'Unmute microphone'}
              onClick={toggleMic}
            >
              {media.micEnabled ? <Mic className="size-4" /> : <MicOff className="size-4" />}
            </Button>
            <Button
              size="icon"
              variant={media.cameraEnabled ? 'outline' : 'destructive'}
              aria-label={media.cameraEnabled ? 'Turn camera off' : 'Turn camera on'}
              onClick={toggleCamera}
            >
              {media.cameraEnabled ? (
                <Camera className="size-4" />
              ) : (
                <CameraOff className="size-4" />
              )}
            </Button>
            <Button size="sm" variant="outline" onClick={() => void shareScreen()}>
              <ScreenShare className="mr-2 size-4" />
              Share screen
            </Button>
            <Button size="sm" variant="destructive" onClick={() => void finish(isHost)}>
              <PhoneOff className="mr-2 size-4" />
              {isHost ? 'End call' : 'Leave call'}
            </Button>
          </div>
          {isHost && (
            <details className="rounded-md border p-3">
              <summary className="cursor-pointer text-sm font-medium">
                Add host notes before ending
              </summary>
              <Textarea
                className="mt-3"
                maxLength={4000}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Optional call notes"
              />
            </details>
          )}
        </div>
        <div className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Participants</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <ParticipantRow call={activeCall.call} currentUserId={userId} local media={media} />
              <ParticipantRow
                call={activeCall.call}
                currentUserId={activeCall.joined.remoteParticipantId}
                local={false}
                media={remoteMedia}
              />
              <p className="flex items-center gap-2 border-t pt-2 text-muted">
                <span
                  className={`size-2 rounded-full ${remoteMedia.micEnabled ? 'bg-emerald-500' : 'bg-slate-400'}`}
                />
                {remoteMedia.micEnabled ? 'Microphone on' : 'Muted'} ·{' '}
                {remoteMedia.cameraEnabled ? 'Camera on' : 'Camera off'}
              </p>
            </CardContent>
          </Card>
          <ChatPanel submissionId={idOf(activeCall.call.submission)} title="Call chat" />
        </div>
      </div>
    </div>
  )
}

function ParticipantRow({
  call,
  currentUserId,
  local,
  media,
}: {
  call: CallRecord
  currentUserId: string
  local: boolean
  media: { micEnabled: boolean; cameraEnabled: boolean }
}) {
  const participant = call.participants.find((item) => idOf(item.user) === currentUserId)
  const person = participant?.user
  const name =
    typeof person === 'string' ? (local ? 'You' : 'Participant') : person?.name || 'Participant'
  return (
    <p className="flex items-center justify-between">
      <span>
        {name}
        {local ? ' (you)' : ''}
      </span>
      <span
        className="flex gap-2 text-muted"
        aria-label={`${media.micEnabled ? 'Microphone on' : 'Microphone off'}, ${media.cameraEnabled ? 'camera on' : 'camera off'}`}
      >
        <span>{media.micEnabled ? <Mic className="size-4" /> : <MicOff className="size-4" />}</span>
        <span>
          {media.cameraEnabled ? <Camera className="size-4" /> : <CameraOff className="size-4" />}
        </span>
      </span>
    </p>
  )
}

export function CallSummaryPage() {
  const { id = '' } = useParams()
  const { data: call, isLoading } = useGetCallQuery(id)
  if (isLoading || !call)
    return (
      <div className="p-10 text-center text-sm text-muted">
        {isLoading ? 'Loading call summary…' : 'Call not found.'}
      </div>
    )
  const duration =
    call.startedAt && call.endedAt
      ? new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime()
      : 0
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Call summary" description={callTitle(call)} />
      <Card>
        <CardContent className="space-y-4 p-5">
          <p className="flex items-center gap-2 text-sm">
            <Check className="size-4 text-emerald-600" />
            {call.status === 'completed' ? 'Call completed' : call.status}
          </p>
          <p className="text-sm text-muted">
            Scheduled {new Date(call.scheduledAt).toLocaleString()} · Duration{' '}
            {formatDuration(duration)}
          </p>
          {call.hostNotes && (
            <div className="border-t pt-4">
              <h2 className="text-sm font-semibold">Host notes</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{call.hostNotes}</p>
            </div>
          )}
          <Button variant="outline" asChild>
            <Link to={`/submissions/${idOf(call.submission)}`}>Back to review</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function callTitle(call: CallRecord) {
  return typeof call.submission === 'string'
    ? 'Review call'
    : call.submission.challenge?.title || 'Review call'
}
function idOf(value: string | { _id: string }) {
  return typeof value === 'string' ? value : value._id
}
function formatDuration(milliseconds: number) {
  const total = Math.max(0, Math.floor(milliseconds / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${minutes}:${String(seconds).padStart(2, '0')}`
}
