import type { Socket } from 'socket.io-client'
import type { ChatMessage } from './chatApi'

export type NewChatMessage = {
  roomId: string
  clientId: string
  text: string
  attachments: NonNullable<ChatMessage['attachments']>
}

export function makeOptimisticMessage(
  payload: NewChatMessage,
  sender: ChatMessage['sender'],
): ChatMessage {
  const now = new Date().toISOString()
  return {
    _id: `local:${payload.clientId}`,
    clientId: payload.clientId,
    room: payload.roomId,
    sender,
    text: payload.text,
    attachments: payload.attachments,
    readBy: [],
    createdAt: now,
    delivery: 'sending',
  }
}

export function mergeChatMessage(messages: ChatMessage[], incoming: ChatMessage) {
  const existingIndex = messages.findIndex(
    (message) =>
      (incoming.clientId && message.clientId === incoming.clientId) || message._id === incoming._id,
  )
  const next = [...messages]
  if (existingIndex >= 0) next[existingIndex] = { ...next[existingIndex], ...incoming }
  else next.push(incoming)
  return next.sort(
    (left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
  )
}

export async function sendChatMessage(
  socket: Socket | null,
  payload: NewChatMessage,
  fallback: () => Promise<ChatMessage>,
) {
  if (socket?.connected) {
    try {
      const response = await new Promise<ChatMessage>((resolve, reject) => {
        socket
          .timeout(5000)
          .emit(
            'chat:message',
            payload,
            (error: Error | null, ack: { ok: boolean; message?: ChatMessage | string }) => {
              if (error) reject(error)
              else if (ack.ok && ack.message && typeof ack.message === 'object')
                resolve(ack.message)
              else
                reject(
                  new Error(
                    typeof ack.message === 'string' ? ack.message : 'Message was not acknowledged.',
                  ),
                )
            },
          )
      })
      return { message: response, transport: 'socket' as const }
    } catch {
      // The REST retry shares clientId and is idempotent if the socket ack was lost.
    }
  }
  return { message: await fallback(), transport: 'rest' as const }
}
