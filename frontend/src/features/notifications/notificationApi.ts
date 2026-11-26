import { apiClient } from '@/lib/apiClient'

type Envelope<T> = {
  data: T
  meta?: { page?: number; limit?: number; total?: number; pages?: number }
}

export type NotificationItem = {
  _id: string
  type: string
  title: string
  message: string
  link: string
  read: boolean
  meta?: Record<string, unknown>
  createdAt: string
}

export type NotificationGroup =
  'reviews' | 'credentials' | 'payments' | 'chat' | 'security' | 'system'
export type NotificationChannel = { inApp: boolean; email: boolean; push: boolean }
export type NotificationPreferences = Record<NotificationGroup, NotificationChannel>
export type NotificationPage = {
  notifications: NotificationItem[]
  page: number
  limit: number
  total: number
  pages: number
}

export const notificationApi = apiClient.injectEndpoints({
  endpoints: (builder) => ({
    getUnreadCount: builder.query<{ count: number }, void>({
      query: () => 'notifications/unread-count',
      transformResponse: (response: Envelope<{ count: number }>) => response.data,
      providesTags: ['Notification'],
    }),
    getNotifications: builder.query<
      NotificationPage,
      { page?: number; limit?: number; read?: boolean; type?: string }
    >({
      query: ({ page = 1, limit = 20, read, type }) => ({
        url: 'notifications',
        params: { page, limit, ...(read === undefined ? {} : { read }), ...(type ? { type } : {}) },
      }),
      transformResponse: (response: Envelope<{ notifications: NotificationItem[] }>) => ({
        notifications: response.data.notifications,
        page: response.meta?.page || 1,
        limit: response.meta?.limit || 20,
        total: response.meta?.total || 0,
        pages: response.meta?.pages || 1,
      }),
      providesTags: ['Notification'],
    }),
    markNotificationRead: builder.mutation<NotificationItem, string>({
      query: (id) => ({ url: `notifications/${id}/read`, method: 'PATCH' }),
      transformResponse: (response: Envelope<{ notification: NotificationItem }>) =>
        response.data.notification,
      invalidatesTags: ['Notification'],
    }),
    markAllNotificationsRead: builder.mutation<void, void>({
      query: () => ({ url: 'notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    getNotificationPreferences: builder.query<NotificationPreferences, void>({
      query: () => 'notifications/preferences',
      transformResponse: (
        response: Envelope<{ preferences: { channels: NotificationPreferences } }>,
      ) => response.data.preferences.channels,
      providesTags: ['Notification'],
    }),
    updateNotificationPreferences: builder.mutation<
      NotificationPreferences,
      { group: NotificationGroup; channel: keyof NotificationChannel; enabled: boolean }
    >({
      query: ({ group, channel, enabled }) => ({
        url: 'notifications/preferences',
        method: 'PATCH',
        body: { channels: { [group]: { [channel]: enabled } } },
      }),
      transformResponse: (
        response: Envelope<{ preferences: { channels: NotificationPreferences } }>,
      ) => response.data.preferences.channels,
      invalidatesTags: ['Notification'],
    }),
  }),
})

export const {
  useGetUnreadCountQuery,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} = notificationApi
