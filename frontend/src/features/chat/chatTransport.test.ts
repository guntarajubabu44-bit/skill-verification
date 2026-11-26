import { describe, expect, it, vi } from 'vitest'
import { makeOptimisticMessage, mergeChatMessage, sendChatMessage } from './chatTransport'
import { incrementUnreadCount } from '@/features/notifications/notificationState'

const payload = { roomId: 'room-1', clientId: 'client-1', text: 'hello', attachments: [] }
const sender = { _id: 'user-1', name: 'Learner' }

describe('chat transport', () => {
  it('inserts an optimistic message before transport completes', () => {
    const optimistic = makeOptimisticMessage(payload, sender)
    expect(optimistic.delivery).toBe('sending')
    expect(mergeChatMessage([], optimistic)).toEqual([optimistic])
  })

  it('falls back to REST after a socket acknowledgement failure', async () => {
    const emit = vi.fn(
      (_event: string, _payload: unknown, ack: (error: Error | null, result?: unknown) => void) =>
        ack(new Error('timeout')),
    )
    const socket = { connected: true, timeout: () => ({ emit }) }
    const message = {
      ...makeOptimisticMessage(payload, sender),
      _id: 'message-1',
      delivery: 'sent' as const,
    }
    const fallback = vi.fn().mockResolvedValue(message)
    const result = await sendChatMessage(socket as never, payload, fallback)
    expect(result.transport).toBe('rest')
    expect(fallback).toHaveBeenCalledOnce()
    expect(result.message._id).toBe('message-1')
  })

  it('increments an unread total from the cached count or zero', () => {
    expect(incrementUnreadCount(4)).toBe(5)
    expect(incrementUnreadCount(undefined)).toBe(1)
  })
})
