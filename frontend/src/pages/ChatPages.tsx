import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  Check,
  CheckCheck,
  Link2,
  LoaderCircle,
  MessageSquare,
  Paperclip,
  Send,
  WifiOff,
} from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState, PageHeader, UserAvatar } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import {
  chatApi,
  useGetChatMessagesQuery,
  useGetChatRoomsQuery,
  useLazyGetChatMessagesQuery,
  useMarkChatReadMutation,
  useOpenChatRoomMutation,
  useSendChatMessageFallbackMutation,
  type ChatAttachment,
  type ChatMessage,
  type ChatRoom,
} from '@/features/chat/chatApi'
import {
  makeOptimisticMessage,
  mergeChatMessage,
  sendChatMessage,
  type NewChatMessage,
} from '@/features/chat/chatTransport'
import { useAppDispatch, useAppSelector } from '@/lib/hooks'
import { useSocket, useSocketStatus } from '@/providers/socketHooks'

export function ChatPage() {
  const [params, setParams] = useSearchParams()
  const { data: rooms = [], isLoading } = useGetChatRoomsQuery()
  const [openRoom] = useOpenChatRoomMutation()
  const selectedId = params.get('roomId') || undefined
  const selectedRoom = rooms.find((room) => room._id === selectedId) || null
  const submissionId = params.get('submissionId') || undefined
  const reviewId = params.get('reviewId') || undefined
  const openedLink = useRef('')
  useEffect(() => {
    const linkKey = submissionId || reviewId
    if (!linkKey || openedLink.current === linkKey) return
    openedLink.current = linkKey
    void openRoom({ submissionId, reviewId })
      .unwrap()
      .then((room) => {
        setParams({ roomId: room._id }, { replace: true })
      })
      .catch(() => {
        openedLink.current = ''
        toast.error('Could not open this review conversation.')
      })
  }, [openRoom, reviewId, setParams, submissionId])
  useEffect(() => {
    if (!selectedId && !submissionId && !reviewId && rooms.length)
      setParams({ roomId: rooms[0]._id }, { replace: true })
  }, [reviewId, rooms, selectedId, setParams, submissionId])

  return (
    <div className="space-y-5">
      <PageHeader title="Chats" description="Conversations connected to your reviews." />
      <div className="grid min-h-[min(72vh,760px)] overflow-hidden rounded-lg border bg-surface md:grid-cols-[280px_minmax(0,1fr)]">
        <aside className={`${selectedRoom ? 'hidden md:block' : 'block'} border-r`}>
          <div className="border-b px-4 py-3">
            <h2 className="text-sm font-semibold">Conversations</h2>
          </div>
          <div className="max-h-[min(68vh,720px)] overflow-y-auto">
            {rooms.map((room) => (
              <button
                key={room._id}
                onClick={() => setParams({ roomId: room._id })}
                className={`flex w-full gap-3 border-b px-4 py-3 text-left hover:bg-surface-muted ${selectedId === room._id ? 'bg-surface-muted' : ''}`}
              >
                <UserAvatar
                  name={room.counterpart?.name || 'User'}
                  src={room.counterpart?.avatarUrl}
                  size="sm"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between gap-2">
                    <b className="truncate text-sm">{room.counterpart?.name || 'Conversation'}</b>
                    {room.unreadCount > 0 && (
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                        {room.unreadCount}
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {room.submission?.challenge?.title || 'Direct conversation'}
                  </span>
                  <span className="mt-1 block truncate text-xs text-muted">
                    {room.lastMessage?.text || 'Start a conversation'}
                  </span>
                </span>
              </button>
            ))}
            {!isLoading && rooms.length === 0 && (
              <p className="p-4 text-sm text-muted">Your review conversations will appear here.</p>
            )}
            {isLoading && <p className="p-4 text-sm text-muted">Loading conversations…</p>}
          </div>
        </aside>
        <section
          className={`${selectedRoom ? 'flex' : 'hidden md:flex'} min-h-[min(72vh,760px)] flex-col`}
        >
          {selectedRoom ? (
            <Conversation room={selectedRoom} onBack={() => setParams({}, { replace: true })} />
          ) : (
            <div className="m-auto hidden md:block">
              <EmptyState
                title="Select a conversation"
                description="Choose a review conversation to open it."
              />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export function ChatPanel({
  submissionId,
  reviewId,
  title = 'Chat',
}: {
  submissionId?: string
  reviewId?: string
  title?: string
}) {
  const [open, setOpen] = useState(false)
  const [room, setRoom] = useState<ChatRoom | null>(null)
  const [openRoom, openResult] = useOpenChatRoomMutation()
  async function showChat() {
    if (room) {
      setOpen((value) => !value)
      return
    }
    try {
      const result = await openRoom({ submissionId, reviewId }).unwrap()
      setRoom(result)
      setOpen(true)
    } catch (error) {
      const message =
        error && typeof error === 'object' && 'data' in error
          ? (error as { data?: { message?: string } }).data?.message
          : undefined
      toast.error(message || 'Could not open this conversation.')
    }
  }
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">{title}</h3>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={openResult.isLoading}
            onClick={() => void showChat()}
          >
            <MessageSquare className="mr-2 size-4" />
            {openResult.isLoading ? 'Opening…' : open ? 'Hide chat' : 'Open chat'}
          </Button>
        </div>
        {open && room && (
          <div className="mt-4 h-[440px] overflow-hidden rounded-md border">
            <Conversation room={room} />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Conversation({ room, onBack }: { room: ChatRoom; onBack?: () => void }) {
  const socket = useSocket()
  const dispatch = useAppDispatch()
  const connection = useSocketStatus()
  const user = useAppSelector((state) => state.auth.user)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [attachmentUrl, setAttachmentUrl] = useState('')
  const [attachmentName, setAttachmentName] = useState('')
  const [typing, setTyping] = useState(false)
  const [newCount, setNewCount] = useState(0)
  const [isLoadingOlder, setIsLoadingOlder] = useState(false)
  const [olderCursor, setOlderCursor] = useState<string | null>(null)
  const [hasOlder, setHasOlder] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const nearBottom = useRef(true)
  const scrollAfterUpdate = useRef(false)
  const initialLoaded = useRef(false)
  const messagesRef = useRef<ChatMessage[]>([])
  const retryRef = useRef<(message: ChatMessage) => Promise<void>>(async () => undefined)
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { currentData: messagePage } = useGetChatMessagesQuery({ roomId: room._id })
  const [loadPage] = useLazyGetChatMessagesQuery()
  const [markRead] = useMarkChatReadMutation()
  const [restSend] = useSendChatMessageFallbackMutation()

  useEffect(() => {
    setMessages([])
    initialLoaded.current = false
    scrollAfterUpdate.current = true
    setNewCount(0)
    setOlderCursor(null)
    setHasOlder(false)
  }, [room._id])

  useEffect(() => {
    if (!messagePage) return
    setMessages((current) =>
      messagePage.messages.reduce((merged, message) => mergeChatMessage(merged, message), current),
    )
    if (!initialLoaded.current) {
      scrollAfterUpdate.current = true
      initialLoaded.current = true
      setOlderCursor(messagePage.nextCursor)
      setHasOlder(messagePage.hasMore)
    }
  }, [messagePage, room._id])

  messagesRef.current = messages

  useEffect(() => {
    if (!socket) return
    socket.emit('chat:join', { roomId: room._id })
    socket.emit('chat:read', { roomId: room._id })
    void markRead(room._id)
    const receiveMessage = (message: ChatMessage) => {
      if (message.room !== room._id) return
      setMessages((current) => mergeChatMessage(current, { ...message, delivery: 'sent' }))
      dispatch(chatApi.util.invalidateTags(['Chat']))
      if (senderId(message.sender) !== user?._id) {
        if (nearBottom.current) scrollAfterUpdate.current = true
        else setNewCount((count) => count + 1)
      }
      socket.emit('chat:read', { roomId: room._id })
      void markRead(room._id)
    }
    const receiveRead = (event: { roomId: string; userId: string; at: string }) => {
      if (event.roomId !== room._id || event.userId === user?._id) return
      setMessages((current) =>
        current.map((message) => {
          const ownMessage = senderId(message) === user?._id
          if (!ownMessage) return message
          const readBy = message.readBy.some((item) => senderId(item.user) === event.userId)
            ? message.readBy
            : [...message.readBy, { user: event.userId, at: event.at }]
          return { ...message, readBy }
        }),
      )
    }
    const receiveTyping = (event: { roomId: string; userId: string; typing: boolean }) => {
      if (event.roomId === room._id && event.userId !== user?._id) setTyping(event.typing)
    }
    socket.on('chat:message', receiveMessage)
    socket.on('chat:read', receiveRead)
    socket.on('chat:typing', receiveTyping)
    const flushFailed = () => {
      socket.emit('chat:join', { roomId: room._id })
      for (const message of messagesRef.current.filter((item) => item.delivery === 'failed'))
        void retryRef.current(message)
    }
    socket.on('connect', flushFailed)
    return () => {
      socket.off('chat:message', receiveMessage)
      socket.off('chat:read', receiveRead)
      socket.off('chat:typing', receiveTyping)
      socket.off('connect', flushFailed)
      socket.emit('chat:leave', { roomId: room._id })
      if (typingTimer.current) clearTimeout(typingTimer.current)
    }
  }, [dispatch, markRead, room._id, socket, user?._id])

  useEffect(() => {
    if (!scrollAfterUpdate.current || !scrollRef.current) return
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    scrollAfterUpdate.current = false
    setNewCount(0)
  }, [messages])

  const byDay = useMemo(() => {
    const groups: { day: string; items: ChatMessage[] }[] = []
    for (const message of messages) {
      const day = new Date(message.createdAt).toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
      let group = groups[groups.length - 1]
      if (!group || group.day !== day) {
        group = { day, items: [] }
        groups.push(group)
      }
      group.items.push(message)
    }
    return groups
  }, [messages])

  async function olderMessages() {
    if (!olderCursor || !hasOlder || isLoadingOlder) return
    const element = scrollRef.current
    const previousHeight = element?.scrollHeight || 0
    setIsLoadingOlder(true)
    try {
      const older = await loadPage({ roomId: room._id, cursor: olderCursor }).unwrap()
      setMessages((current) => [...older.messages, ...current])
      setOlderCursor(older.nextCursor)
      setHasOlder(older.hasMore)
      requestAnimationFrame(() => {
        if (element) element.scrollTop += element.scrollHeight - previousHeight
      })
    } catch {
      toast.error('Could not load older messages.')
    } finally {
      setIsLoadingOlder(false)
    }
  }

  async function deliver(payload: NewChatMessage) {
    try {
      const result = await sendChatMessage(socket, payload, () => restSend(payload).unwrap())
      setMessages((current) => mergeChatMessage(current, { ...result.message, delivery: 'sent' }))
    } catch {
      setMessages((current) =>
        current.map((message) =>
          message.clientId === payload.clientId ? { ...message, delivery: 'failed' } : message,
        ),
      )
    }
  }

  async function retryMessage(message: ChatMessage) {
    const payload: NewChatMessage = {
      roomId: room._id,
      clientId: message.clientId,
      text: message.text,
      attachments: message.attachments || [],
    }
    setMessages((current) =>
      current.map((item) =>
        item.clientId === message.clientId ? { ...item, delivery: 'sending' } : item,
      ),
    )
    await deliver(payload)
  }

  retryRef.current = retryMessage

  async function send(event?: FormEvent) {
    event?.preventDefault()
    const trimmed = text.trim()
    const attachments: ChatAttachment[] = attachmentUrl.trim()
      ? [
          {
            url: attachmentUrl.trim(),
            name: attachmentName.trim() || attachmentUrl.trim().split('/').pop() || 'Attachment',
            type: 'link',
          },
        ]
      : []
    if (!trimmed && !attachments.length) return
    const payload: NewChatMessage = {
      roomId: room._id,
      clientId: crypto.randomUUID(),
      text: trimmed,
      attachments,
    }
    const optimistic = makeOptimisticMessage(
      payload,
      user ? { _id: user._id, name: user.name, avatarUrl: user.avatarUrl || undefined } : 'You',
    )
    setMessages((current) => mergeChatMessage(current, optimistic))
    if (nearBottom.current) scrollAfterUpdate.current = true
    setText('')
    setAttachmentUrl('')
    setAttachmentName('')
    socket?.emit('chat:typing', { roomId: room._id, typing: false })
    await deliver(payload)
  }

  function changeText(value: string) {
    setText(value)
    socket?.emit('chat:typing', { roomId: room._id, typing: Boolean(value.trim()) })
    if (typingTimer.current) clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(
      () => socket?.emit('chat:typing', { roomId: room._id, typing: false }),
      900,
    )
  }

  function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void send()
    }
  }

  const counterpart =
    room.counterpart || room.participants.find((participant) => participant._id !== user?._id)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex min-h-14 items-center gap-3 border-b px-4 py-2">
        {onBack && (
          <Button
            size="icon"
            variant="ghost"
            className="md:hidden"
            aria-label="Back to conversations"
            onClick={onBack}
          >
            <ArrowLeft className="size-4" />
          </Button>
        )}
        <UserAvatar name={counterpart?.name || 'User'} src={counterpart?.avatarUrl} size="sm" />
        <div className="min-w-0 flex-1">
          <b className="block truncate text-sm">{counterpart?.name || 'Conversation'}</b>
          <span className="block truncate text-xs text-muted">
            {room.submission?.challenge?.title || 'Review conversation'}
          </span>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-muted" title={connection}>
          <span
            className={`size-2 rounded-full ${connection === 'connected' ? 'bg-emerald-500' : connection === 'reconnecting' ? 'animate-pulse bg-amber-500' : 'bg-slate-400'}`}
          />
          {connection === 'connected'
            ? 'Connected'
            : connection === 'reconnecting'
              ? 'Reconnecting'
              : 'Offline'}
        </span>
      </header>
      {connection === 'offline' && (
        <div className="flex items-center gap-2 border-b bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:bg-amber-950/20 dark:text-amber-100">
          <WifiOff className="size-3.5" />
          Messages will retry when you reconnect.
        </div>
      )}
      <div
        ref={scrollRef}
        onScroll={(event) => {
          const element = event.currentTarget
          nearBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight < 100
          if (element.scrollTop < 24 && hasOlder && !isLoadingOlder) void olderMessages()
        }}
        className="relative min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4"
      >
        {hasOlder && (
          <div className="text-center">
            <Button
              size="sm"
              variant="ghost"
              disabled={isLoadingOlder}
              onClick={() => void olderMessages()}
            >
              {isLoadingOlder && <LoaderCircle className="mr-2 size-3 animate-spin" />}Load older
              messages
            </Button>
          </div>
        )}
        {byDay.map((group) => (
          <div key={group.day} className="space-y-3">
            <div className="sticky top-0 z-10 flex justify-center">
              <span className="rounded-full border bg-surface px-3 py-1 text-[11px] text-muted">
                {group.day}
              </span>
            </div>
            {group.items.map((message) => {
              const own = senderId(message) === user?._id || senderId(message) === 'You'
              const counterpartId = counterpart?._id
              const read = Boolean(
                counterpartId &&
                message.readBy.some((receipt) => senderId(receipt.user) === counterpartId),
              )
              return (
                <div
                  key={message._id || message.clientId}
                  className={`flex ${own ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[min(82%,34rem)] rounded-lg px-3 py-2 ${own ? 'bg-primary text-primary-foreground' : 'bg-surface-muted'}`}
                  >
                    {message.text && (
                      <p className="whitespace-pre-wrap break-words text-sm">{message.text}</p>
                    )}
                    {message.attachments?.map((attachment) => (
                      <a
                        key={attachment._id || attachment.url}
                        className={`mt-2 flex items-center gap-2 rounded border px-2 py-1.5 text-xs underline ${own ? 'border-white/30' : 'border-border'}`}
                        href={attachment.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {attachment.type === 'image' ||
                        /\.(png|jpe?g|gif|webp)(\?|$)/i.test(attachment.url) ? (
                          <img
                            className="max-h-32 max-w-48 rounded object-cover"
                            src={attachment.url}
                            alt={attachment.name}
                            loading="lazy"
                          />
                        ) : (
                          <Link2 className="size-3.5 shrink-0" />
                        )}
                        <span className="truncate">{attachment.name}</span>
                      </a>
                    ))}
                    <div
                      className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${own ? 'text-primary-foreground/75' : 'text-muted'}`}
                    >
                      <time>
                        {new Date(message.createdAt).toLocaleTimeString([], {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </time>
                      {own &&
                        (message.delivery === 'failed' ? (
                          <>
                            <span>Failed</span>
                            <button
                              className="underline"
                              onClick={() => void retryMessage(message)}
                            >
                              Retry
                            </button>
                          </>
                        ) : message.delivery === 'sending' ? (
                          <LoaderCircle className="size-3 animate-spin" />
                        ) : read ? (
                          <CheckCheck className="size-3.5" />
                        ) : (
                          <Check className="size-3" />
                        ))}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
        {typing && (
          <p className="text-xs text-muted">{counterpart?.name || 'Someone'} is typing…</p>
        )}
        {newCount > 0 && (
          <button
            type="button"
            className="sticky bottom-1 left-1/2 mx-auto flex items-center gap-2 rounded-full border bg-surface px-3 py-1.5 text-xs font-medium shadow"
            onClick={() => {
              scrollRef.current?.scrollTo({
                top: scrollRef.current.scrollHeight,
                behavior: 'smooth',
              })
              setNewCount(0)
              nearBottom.current = true
            }}
          >
            <ArrowDown className="size-3.5" />
            {newCount} new {newCount === 1 ? 'message' : 'messages'}
          </button>
        )}
      </div>
      <form onSubmit={(event) => void send(event)} className="space-y-2 border-t p-3">
        {attachmentUrl && (
          <div className="flex items-center gap-2 rounded border px-2 py-1 text-xs">
            <Paperclip className="size-3" />
            <span className="min-w-0 flex-1 truncate">{attachmentName || attachmentUrl}</span>
            <button
              type="button"
              className="text-muted"
              onClick={() => {
                setAttachmentUrl('')
                setAttachmentName('')
              }}
              aria-label="Remove attachment"
            >
              ×
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <Textarea
            aria-label="Message"
            rows={1}
            className="max-h-32 min-h-10 resize-y"
            placeholder="Write a message…"
            value={text}
            onChange={(event) => changeText(event.target.value)}
            onKeyDown={submitOnEnter}
          />
          <Button
            size="icon"
            aria-label="Send message"
            disabled={!text.trim() && !attachmentUrl.trim()}
          >
            <Send className="size-4" />
          </Button>
        </div>
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="flex items-center gap-1.5 text-xs text-muted hover:text-foreground"
            onClick={() => {
              const url = window.prompt('Attachment URL')
              if (url) {
                setAttachmentUrl(url)
                setAttachmentName(url.split('/').pop() || 'Attachment')
              }
            }}
          >
            <Paperclip className="size-3.5" />
            Add link
          </button>
        </div>
      </form>
    </div>
  )
}

function senderId(value: string | { _id?: string } | undefined) {
  return typeof value === 'string' ? value : value?._id || ''
}
