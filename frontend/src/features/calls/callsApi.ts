import { apiClient } from '@/lib/apiClient'

type Envelope<T> = { data: T }

export type CallParticipant = {
  user: string | { _id: string; name: string; avatarUrl?: string }
  joinedAt?: string | null
  leftAt?: string | null
  micEnabled: boolean
  cameraEnabled: boolean
  screenSharing: boolean
}

export type CallRecord = {
  _id: string
  roomId: string
  submission: string | { _id: string; attempt: number; challenge?: { title: string } }
  review?: string | { _id: string; status: string } | null
  host: string | { _id: string; name: string; avatarUrl?: string }
  participants: CallParticipant[]
  scheduledAt: string
  durationMinutes: number
  status: 'upcoming' | 'live' | 'completed' | 'cancelled'
  startedAt?: string | null
  endedAt?: string | null
  hostNotes?: string
  createdAt: string
}

export type CallJoin = {
  token: string
  tokenExpiresAt: string
  room: string
  remoteParticipantId: string
  call: CallRecord
}

export type IceServerConfig = { iceServers: RTCIceServer[] }

export const callsApi = apiClient.injectEndpoints({
  endpoints: (builder) => ({
    getCalls: builder.query<CallRecord[], void>({
      query: () => 'calls',
      transformResponse: (response: Envelope<{ calls: CallRecord[] }>) => response.data.calls,
      providesTags: ['Call'],
    }),
    getCall: builder.query<CallRecord, string>({
      query: (id) => `calls/${id}`,
      transformResponse: (response: Envelope<{ call: CallRecord }>) => response.data.call,
      providesTags: (_result, _error, id) => [{ type: 'Call', id }],
    }),
    getIceServers: builder.query<IceServerConfig, void>({
      query: () => 'calls/ice-servers',
      transformResponse: (response: Envelope<IceServerConfig>) => response.data,
    }),
    scheduleCall: builder.mutation<
      CallRecord,
      { submissionId?: string; reviewId?: string; scheduledAt: string; durationMinutes: number }
    >({
      query: (body) => ({ url: 'calls', method: 'POST', body }),
      transformResponse: (response: Envelope<{ call: CallRecord }>) => response.data.call,
      invalidatesTags: ['Call'],
    }),
    joinCall: builder.mutation<CallJoin, string>({
      query: (id) => ({ url: `calls/${id}/join`, method: 'POST' }),
      transformResponse: (response: Envelope<CallJoin>) => response.data,
      invalidatesTags: (_result, _error, id) => [{ type: 'Call', id }],
    }),
    leaveCall: builder.mutation<void, string>({
      query: (id) => ({ url: `calls/${id}/leave`, method: 'POST' }),
      invalidatesTags: ['Call'],
    }),
    endCall: builder.mutation<CallRecord, { id: string; hostNotes?: string }>({
      query: ({ id, hostNotes = '' }) => ({
        url: `calls/${id}/end`,
        method: 'POST',
        body: { hostNotes },
      }),
      transformResponse: (response: Envelope<{ call: CallRecord }>) => response.data.call,
      invalidatesTags: (_result, _error, { id }) => ['Call', { type: 'Call', id }],
    }),
  }),
})

export const {
  useGetCallsQuery,
  useGetCallQuery,
  useGetIceServersQuery,
  useLazyGetIceServersQuery,
  useScheduleCallMutation,
  useJoinCallMutation,
  useLeaveCallMutation,
  useEndCallMutation,
} = callsApi
