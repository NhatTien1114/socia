import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { Client } from '@stomp/stompjs'
import { AppState } from 'react-native'
import { ApiError, API_BASE_URL, onExpiry, notifySessionExpired } from '../services/api'
import { getSession } from '@/features/auth/services/authApi'
import { chatApi, websocketTicket } from '@/features/chat/services/chatApi'
import { ChatStore } from '@/features/chat/state/chatStore'
import type {
  ChatMessage,
  ReadReceiptBatch,
  Presence,
} from '@/features/chat/types/chatApi.types'

export function useChat() {
  // Fast Refresh recreates memoized values when the store implementation changes.
  const store = useMemo(() => new ChatStore(chatApi), [])
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot)
  useEffect(() => {
    store.start()
    let disposed = false
    let expiryTimer: ReturnType<typeof setTimeout> | undefined
    let retryTimer: ReturnType<typeof setTimeout> | undefined
    let socketTicket: Awaited<ReturnType<typeof websocketTicket>> | undefined
    const client = new Client({
      reconnectDelay: 3000,
      connectionTimeout: 10000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      webSocketFactory: () => {
        if (!socketTicket)
          throw new Error('WebSocket authorization unavailable')
        const { ticket, url } = socketTicket
        socketTicket = undefined
        const endpoint = new URL(url, API_BASE_URL)
        if (endpoint.protocol === 'https:') endpoint.protocol = 'wss:'
        if (endpoint.protocol === 'http:') endpoint.protocol = 'ws:'
        // React Native exposes request headers as a third WebSocket argument.
        const Socket = WebSocket as unknown as new (
          url: string,
          protocols: string[],
          options: { headers: Record<string, string> },
        ) => WebSocket
        return new Socket(
          endpoint.toString(),
          ['v12.stomp', `socia-ticket.${ticket}`],
          {
            headers: {
              Origin:
                process.env.EXPO_PUBLIC_FRONTEND_ORIGIN ??
                'http://localhost:5173',
            },
          },
        )
      },
    })
    const expire = () => {
      if (!disposed) {
        store.expire()
        void client.deactivate()
      }
    }
    // A one-use ticket permits direct Render connections without cross-site cookies.
    client.beforeConnect = async () => {
      socketTicket = undefined
      if (disposed || store.getSnapshot().expired) {
        void client.deactivate()
        return
      }
      try {
        const session = await getSession()
        if (disposed || store.getSnapshot().expired) {
          void client.deactivate()
          return
        }
        const remaining = session.deadline - Date.now()
        if (remaining <= 0) {
          notifySessionExpired()
          return
        }
        clearTimeout(expiryTimer)
        expiryTimer = setTimeout(
          () => {
            if (!disposed) notifySessionExpired()
          },
          Math.min(remaining, 2_147_483_647),
        )
        socketTicket = await websocketTicket()
        if (disposed || store.getSnapshot().expired) {
          socketTicket = undefined
          void client.deactivate()
          return
        }
        store.connection('connecting')
      } catch (error) {
        if (disposed) return
        if (error instanceof ApiError && error.status === 401) expire()
        else {
          store.connection('offline')
          await client.deactivate()
          if (!disposed && !store.getSnapshot().expired)
            retryTimer = setTimeout(() => {
              if (!disposed && !store.getSnapshot().expired) client.activate()
            }, 3000)
        }
      }
    }
    client.onConnect = () => {
      if (disposed) return
      client.subscribe('/user/queue/messages', (frame) => {
        if (disposed) return
        try {
          const message = JSON.parse(frame.body) as ChatMessage
          if (
            message &&
            typeof message.id === 'string' &&
            typeof message.conversationId === 'string' &&
            typeof message.senderId === 'string' &&
            typeof message.content === 'string' &&
            typeof message.createdAt === 'string' &&
            Array.isArray(message.reads) &&
            message.reads.every(
              (read) =>
                read &&
                typeof read.readerId === 'string' &&
                typeof read.readAt === 'string',
            )
          )
            store.receive(message)
        } catch {
          /* Recover history through REST on reconnect/focus. */
        }
      })
      client.subscribe('/user/queue/read-receipts', (frame) => {
        if (disposed) return
        try {
          const batch = JSON.parse(frame.body) as ReadReceiptBatch
          if (
            batch &&
            typeof batch.conversationId === 'string' &&
            Array.isArray(batch.reads) &&
            batch.reads.every(
              (read) =>
                read &&
                typeof read.messageId === 'string' &&
                typeof read.readerId === 'string' &&
                typeof read.readAt === 'string',
            )
          )
            store.applyReadReceipts(batch)
        } catch {
          /* REST recovers missed receipts. */
        }
      })
      client.subscribe('/user/queue/presence', (frame) => {
        if (disposed) return
        try {
          const value = JSON.parse(frame.body) as Presence
          if (
            value &&
            typeof value.userId === 'string' &&
            typeof value.online === 'boolean' &&
            typeof value.epoch === 'string' &&
            Number.isSafeInteger(value.version) &&
            value.version >= 0 &&
            (value.lastSeenAt === null || typeof value.lastSeenAt === 'string')
          )
            store.applyPresence(value)
        } catch {
          /* REST recovers presence. */
        }
      })
      store.connection('connected')
    }
    client.onWebSocketClose = () => {
      if (!disposed) store.connection('offline')
    }
    client.onStompError = () => {
      if (!disposed) store.connection('offline')
    }
    const unsubscribe = store.subscribe(() => {
      if (store.getSnapshot().expired) void client.deactivate()
    })
    const recover = (next: string) => {
      if (next !== 'active' || store.getSnapshot().expired) return
      void getSession().catch(() => {})
      void store.refresh()
      const id = store.getSnapshot().activeId
      if (id) void store.loadHistory(id)
    }
    const removeExpiry = onExpiry(expire)
    const subscription = AppState.addEventListener('change', recover)
    client.activate()
    return () => {
      disposed = true
      clearTimeout(expiryTimer)
      clearTimeout(retryTimer)
      unsubscribe()
      removeExpiry()
      subscription.remove()
      store.stop()
      void client.deactivate()
    }
  }, [store])
  return { state, store }
}
