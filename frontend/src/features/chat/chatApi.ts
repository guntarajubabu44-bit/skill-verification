import { apiClient } from '@/lib/apiClient'

type Envelope<T> = { data: T }
export type ChatUser = { _id: string; name: string; avatarUrl?: string }
export type ChatAttachment = {
  _id?: string
  url: string
  name: string
  type?: string
  size?: number
}
export type ChatMessage = {
  _id: string
  clientId: string
  room: string
  sender: ChatUser | string
  text: string
  attachments: ChatAttachment[]
  readBy: { user: string | ChatUser; at: string }[]
  createdAt: string
  updatedAt?: string
  delivery?: 'sending' | 'sent' | 'failed'
}
export type ChatRoom = {
  _id: string
  submission?: { _id: string; attempt?: number; challenge?: { _id: string; title: string } }
  counterpart?: ChatUser
  participants: ChatUser[]
  lastMessage?: ChatMessage
  lastMessageAt: string
  unreadCount: number
}
export type MessagePage = { messages: ChatMessage[]; hasMore: boolean; nextCursor: string | null }

export const chatApi = apiClient.injectEndpoints({
  endpoints: (builder) => ({
    getChatRooms: builder.query<ChatRoom[], void>({
      query: () => 'chats',
      transformResponse: (response: Envelope<{ rooms: ChatRoom[] }>) => response.data.rooms,
      providesTags: ['Chat'],
    }),
    openChatRoom: builder.mutation<ChatRoom, { submissionId?: string; reviewId?: string }>({
      query: (body) => ({ url: 'chats/rooms', method: 'POST', body }),
      transformResponse: (response: Envelope<{ room: ChatRoom }>) => response.data.room,
      invalidatesTags: ['Chat'],
    }),
    getChatMessages: builder.query<MessagePage, { roomId: string; cursor?: string | null }>({
      query: ({ roomId, cursor }) => ({
        url: `chats/${roomId}/messages`,
        params: cursor ? { cursor, limit: 30 } : { limit: 30 },
      }),
      transformResponse: (response: Envelope<MessagePage>) => response.data,
      providesTags: (_result, _error, { roomId }) => [{ type: 'Chat', id: roomId }],
    }),
    sendChatMessageFallback: builder.mutation<
      ChatMessage,
      { roomId: string; clientId: string; text: string; attachments: ChatAttachment[] }
    >({
      query: ({ roomId, ...body }) => ({ url: `chats/${roomId}/messages`, method: 'POST', body }),
      transformResponse: (response: Envelope<{ message: ChatMessage }>) => response.data.message,
      invalidatesTags: ['Chat'],
    }),
    markChatRead: builder.mutation<void, string>({
      query: (roomId) => ({ url: `chats/${roomId}/read`, method: 'POST' }),
      invalidatesTags: ['Chat', 'Notification'],
    }),
  }),
})

export const {
  useGetChatRoomsQuery,
  useOpenChatRoomMutation,
  useGetChatMessagesQuery,
  useLazyGetChatMessagesQuery,
  useSendChatMessageFallbackMutation,
  useMarkChatReadMutation,
} = chatApi
