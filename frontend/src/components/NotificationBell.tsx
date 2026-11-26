import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAppDispatch } from '@/lib/hooks'
import { apiClient } from '@/lib/apiClient'
import {
  notificationApi,
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  type NotificationItem,
} from '@/features/notifications/notificationApi'
import { incrementUnreadCount } from '@/features/notifications/notificationState'
import { useSocket } from '@/providers/socketHooks'

export function NotificationBell() {
  const socket = useSocket()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { data: unreadData } = useGetUnreadCountQuery()
  const { data } = useGetNotificationsQuery({ page: 1, limit: 8 })
  const [markAllRead] = useMarkAllNotificationsReadMutation()
  const [markRead] = useMarkNotificationReadMutation()
  const unread = unreadData?.count || 0

  useEffect(() => {
    document.title = unread > 0 ? `(${unread}) Platform` : 'Platform'
    return () => {
      document.title = 'Platform'
    }
  }, [unread])

  useEffect(() => {
    if (!socket) return
    const onNotification = (notification: NotificationItem) => {
      dispatch(
        notificationApi.util.updateQueryData('getUnreadCount', undefined, (draft) => {
          draft.count = incrementUnreadCount(draft.count)
        }),
      )
      dispatch(apiClient.util.invalidateTags(['Notification']))
      if (notification.type === 'chat_message') dispatch(apiClient.util.invalidateTags(['Chat']))
      toast(notification.title, { description: notification.message })
    }
    socket.on('notify:new', onNotification)
    return () => {
      socket.off('notify:new', onNotification)
    }
  }, [dispatch, socket])

  async function openNotification(notification: NotificationItem) {
    if (!notification.read) {
      try {
        await markRead(notification._id).unwrap()
      } catch {
        /* Navigate even if read state cannot sync. */
      }
    }
    navigate(notification.link || '/notifications')
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
          className="relative"
        >
          <Bell className="size-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid min-h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-white">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between px-3 py-2.5">
          <span className="text-sm font-semibold">Notifications</span>
          <button
            type="button"
            className="text-xs font-medium text-primary disabled:text-muted"
            disabled={!unread}
            onClick={() => void markAllRead()}
          >
            <CheckCheck className="mr-1 inline size-3.5" />
            Mark all read
          </button>
        </div>
        <DropdownMenuSeparator />
        <div className="max-h-[min(24rem,65vh)] overflow-y-auto">
          {data?.notifications.length ? (
            data.notifications.map((notification) => (
              <DropdownMenuItem
                key={notification._id}
                onSelect={(event) => {
                  event.preventDefault()
                  void openNotification(notification)
                }}
                className="items-start gap-2 rounded-none px-3 py-3"
              >
                <span
                  className={`mt-1 size-2 shrink-0 rounded-full ${notification.read ? 'bg-transparent' : 'bg-primary'}`}
                />
                <span className="min-w-0">
                  <b className="block truncate text-sm">{notification.title}</b>
                  <span className="mt-0.5 block line-clamp-2 text-xs text-muted">
                    {notification.message}
                  </span>
                  <span className="mt-1 block text-[11px] text-muted">
                    {new Date(notification.createdAt).toLocaleString()}
                  </span>
                </span>
              </DropdownMenuItem>
            ))
          ) : (
            <p className="px-4 py-8 text-center text-sm text-muted">You’re all caught up.</p>
          )}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => navigate('/notifications')}
          className="justify-center font-medium text-primary"
        >
          View all
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
