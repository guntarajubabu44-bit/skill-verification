import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState, PageHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import {
  useGetNotificationPreferencesQuery,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useUpdateNotificationPreferencesMutation,
  type NotificationGroup,
  type NotificationItem,
} from '@/features/notifications/notificationApi'

const notificationTypes = [
  'review_assigned',
  'review_accepted',
  'revision_requested',
  'credential_issued',
  'credential_revoked',
  'payment_success',
  'payment_failed',
  'payout_released',
  'job_match',
  'badge_awarded',
  'chat_message',
  'call_scheduled',
  'dispute_update',
  'verifier_approved',
  'system',
]

export function NotificationsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [type, setType] = useState('')
  const { data, isLoading, isFetching } = useGetNotificationsQuery({
    page,
    limit: 20,
    read: unreadOnly ? false : undefined,
    type: type || undefined,
  })
  const [markRead] = useMarkNotificationReadMutation()

  async function follow(notification: NotificationItem) {
    try {
      if (!notification.read) await markRead(notification._id).unwrap()
    } catch {
      toast.error('Could not update notification state.')
    }
    navigate(notification.link || '/notifications')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Updates about reviews, credentials, payments, and your account."
      />
      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
            <div className="flex gap-2" role="group" aria-label="Notification read filter">
              <Button
                size="sm"
                variant={!unreadOnly ? 'default' : 'outline'}
                onClick={() => {
                  setUnreadOnly(false)
                  setPage(1)
                }}
              >
                All
              </Button>
              <Button
                size="sm"
                variant={unreadOnly ? 'default' : 'outline'}
                onClick={() => {
                  setUnreadOnly(true)
                  setPage(1)
                }}
              >
                Unread
              </Button>
            </div>
            <label className="text-xs font-medium text-muted">
              Type
              <select
                className="ml-2 h-9 rounded-md border bg-surface px-2 text-sm text-foreground"
                value={type}
                onChange={(event) => {
                  setType(event.target.value)
                  setPage(1)
                }}
              >
                <option value="">All types</option>
                {notificationTypes.map((value) => (
                  <option key={value} value={value}>
                    {humanize(value)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {data?.notifications.length ? (
            <ul className="divide-y">
              {data.notifications.map((notification) => (
                <li key={notification._id}>
                  <button
                    type="button"
                    onClick={() => void follow(notification)}
                    className="flex w-full items-start gap-4 px-4 py-4 text-left transition hover:bg-surface-muted/50"
                  >
                    <span
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${notification.read ? 'bg-transparent' : 'bg-primary'}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <b className="text-sm">{notification.title}</b>
                        <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[11px] capitalize text-muted">
                          {humanize(notification.type)}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm text-muted">{notification.message}</span>
                      <time className="mt-2 block text-xs text-muted">
                        {new Date(notification.createdAt).toLocaleString()}
                      </time>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : !isLoading ? (
            <div className="p-8">
              <EmptyState
                title="No notifications"
                description={
                  unreadOnly ? 'You have no unread updates.' : 'New updates will appear here.'
                }
              />
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-muted">Loading notifications…</div>
          )}
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
            <span className="text-muted">
              {data?.total || 0} updates{isFetching ? ' · Updating' : ''}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1 || isFetching}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </Button>
              <span className="flex items-center px-1 text-xs text-muted">
                {page} / {data?.pages || 1}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= (data?.pages || 1) || isFetching}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

const preferenceRows: {
  group: NotificationGroup
  label: string
  description: string
  locked?: boolean
}[] = [
  {
    group: 'reviews',
    label: 'Reviews',
    description: 'Assignments, decisions, and revision requests.',
  },
  { group: 'credentials', label: 'Credentials', description: 'Issued and revoked credentials.' },
  { group: 'payments', label: 'Payments', description: 'Escrow, refunds, and payout updates.' },
  { group: 'chat', label: 'Chat', description: 'New messages and conversation activity.' },
  { group: 'system', label: 'System updates', description: 'Service and workspace announcements.' },
  {
    group: 'security',
    label: 'Security alerts',
    description: 'Critical account and security events.',
    locked: true,
  },
]
const channels = [
  { key: 'inApp', label: 'In-app' },
  { key: 'email', label: 'Email' },
  { key: 'push', label: 'Push' },
] as const

export function NotificationPreferencesPage() {
  const { data: preferences, isLoading } = useGetNotificationPreferencesQuery()
  const [updatePreference, result] = useUpdateNotificationPreferencesMutation()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification preferences"
        description="Choose where each kind of update reaches you."
      />
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead className="bg-surface-muted text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3">Notification type</th>
                  {channels.map((channel) => (
                    <th key={channel.key} className="px-4 py-3 text-center">
                      {channel.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preferenceRows.map((row) => (
                  <tr className="border-t" key={row.group}>
                    <th scope="row" className="px-5 py-4 text-left font-normal">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        {row.label}
                        {row.locked && (
                          <span className="inline-flex" title="Security alerts cannot be disabled.">
                            <LockKeyhole
                              className="size-3.5 text-muted"
                              aria-label="Locked security preference"
                            />
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-xs font-normal text-muted">
                        {row.description}
                      </span>
                    </th>
                    {channels.map((channel) => (
                      <td key={channel.key} className="px-4 py-4 text-center">
                        <span
                          className="inline-flex"
                          title={row.locked ? 'Security alerts cannot be disabled.' : undefined}
                        >
                          <Switch
                            aria-label={`${row.label}: ${channel.label}`}
                            disabled={isLoading || result.isLoading || row.locked}
                            checked={preferences?.[row.group]?.[channel.key] ?? false}
                            onCheckedChange={(enabled) =>
                              void updatePreference({
                                group: row.group,
                                channel: channel.key,
                                enabled,
                              })
                            }
                          />
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {isLoading && (
            <p className="border-t px-5 py-3 text-xs text-muted">Loading preferences…</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function humanize(value: string) {
  return value.replaceAll('_', ' ')
}
