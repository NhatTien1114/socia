import { useEffect, useRef, useState } from 'react'
import { AppState, FlatList, Image, Text, View } from 'react-native'
import type { ChatMessage, ChatRoom } from '@/features/chat/types/chatApi.types'
import { ChatStore, type ChatState } from '@/features/chat/state/chatStore'
import { API_BASE_URL } from '../services/api'
import { nameOf, report } from './Directory'
import { chooseImage, uploadPart } from '../services/media'
import {
  Avatar,
  Busy,
  Button,
  useColors,
  Field,
  IconButton,
  Label,
  s,
} from '../components/ui'

export const roomName = (room: ChatRoom) =>
  room.conversationType === 'GROUP' ? room.name : nameOf(room.friend)
export const roomAvatar = (room: ChatRoom) =>
  room.conversationType === 'GROUP' ? room.avatar : room.friend.avatar
export function Thread({
  room,
  store,
  state,
  info,
}: {
  room: ChatRoom
  store: ChatStore
  state: ChatState
  info: () => void
}) {
  const c = useColors(),
    history = state.histories[room.id]
  const [draft, setDraft] = useState(''),
    [image, setImage] = useState<Awaited<ReturnType<typeof chooseImage>>>(null),
    [sending, setSending] = useState(false)
  const [visible, setVisible] = useState<string[]>([]),
    [active, setActive] = useState(AppState.currentState === 'active')
  const pending = useRef(new Set<string>())
  const viewConfig = useRef({
    itemVisiblePercentThreshold: 60,
    minimumViewTime: 350,
  }).current
  const onVisible = useRef(
    ({ viewableItems }: { viewableItems: { item: ChatMessage }[] }) =>
      setVisible(viewableItems.map((v) => (v.item as ChatMessage).id)),
  ).current
  useEffect(() => {
    const sub = AppState.addEventListener('change', (v) =>
      setActive(v === 'active'),
    )
    return () => sub.remove()
  }, [])
  useEffect(() => {
    if (!active || !state.me) return
    const ids = (history?.items ?? [])
      .filter(
        (m) =>
          visible.includes(m.id) &&
          m.senderId !== state.me?.id &&
          !m.reads.some((r) => r.readerId === state.me?.id) &&
          !pending.current.has(m.id),
      )
      .map((m) => m.id)
    if (!ids.length) return
    ids.forEach((id) => pending.current.add(id))
    void store
      .markRead(room.id, ids)
      .catch(() => { })
      .finally(() => ids.forEach((id) => pending.current.delete(id)))
  }, [visible, active, history?.items, state.me, store, room.id])
  async function send() {
    if (sending) return
    setSending(true)
    try {
      await store.send(room.id, draft, image ? uploadPart(image) : undefined)
      setDraft('')
      setImage(null)
    } catch (e) {
      report(e)
    } finally {
      setSending(false)
    }
  }
  const group = room.conversationType === 'GROUP',
    title = roomName(room)
  const status =
    state.connection === 'offline'
      ? 'Đang kết nối lại…'
      : group
        ? room.participants.length + ' thành viên'
        : state.presenceByUserId[room.friend.id]?.online
          ? 'Đang hoạt động'
          : 'Tin nhắn trực tiếp'
  return (
    <View style={s.fill}>
      <View
        style={[s.header, { borderColor: c.line, backgroundColor: c.surface }]}
      >
        <IconButton
          icon="chevron-left"
          label="Quay lại"
          onPress={() => store.select(null)}
        />
        <Avatar name={title} uri={roomAvatar(room)} />
        <View style={s.fill}>
          <Text
            numberOfLines={1}
            style={{ color: c.ink, fontWeight: '700', fontSize: 17 }}
          >
            {title}
          </Text>
          <Label small>{status}</Label>
        </View>
        <IconButton icon="info" label="Thông tin hội thoại" onPress={info} />
      </View>
      {history?.loading && <Busy />}
      {!!history?.error && (
        <Button
          label={history.error + ' · Thử lại'}
          onPress={() => store.loadHistory(room.id)}
        />
      )}
      <FlatList
        inverted
        style={s.fill}
        contentContainerStyle={{ padding: 14, gap: 8 }}
        data={[...(history?.items ?? [])].reverse()}
        keyExtractor={(m) => m.id}
        viewabilityConfig={viewConfig}
        onViewableItemsChanged={onVisible}
        ListFooterComponent={
          history?.nextBefore ? (
            <Button
              label="Xem tin nhắn trước"
              disabled={history.loadingOlder}
              onPress={() => store.loadOlder(room.id)}
            />
          ) : undefined
        }
        renderItem={({ item: m }) => {
          const mine = m.senderId === state.me?.id
          const member = group
            ? room.participants.find((u) => u.id === m.senderId)
            : room.friend
          return (
            <View
              style={{
                alignSelf: mine ? 'flex-end' : 'flex-start',
                maxWidth: '84%',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              }}
            >
              {!mine && (
                <Avatar name={member ? nameOf(member) : '?'} uri={member?.avatar} />
              )}
              <View style={{ flexShrink: 1, gap: 3, alignItems: mine ? 'flex-end' : 'flex-start' }}>
                {!mine && member && <Label small>{nameOf(member)}</Label>}
                {m.messageType === 'IMAGE' && (
                  <Image
                    accessibilityLabel="Ảnh trong tin nhắn"
                    resizeMode="contain"
                    source={{
                      uri:
                        API_BASE_URL +
                        '/conversations/' +
                        room.id +
                        '/messages/' +
                        m.id +
                        '/image',
                    }}
                    style={{ width: 190, maxWidth: '100%', height: 160 }}
                  />
                )}
                {!!m.content && (
                  <Text
                    selectable
                    style={{
                      padding: 12,
                      borderRadius: 16,
                      borderTopRightRadius: mine ? 5 : 16,
                      borderTopLeftRadius: mine ? 16 : 5,
                      backgroundColor: mine ? '#6962A5' : c.surface,
                      overflow: 'hidden',
                      color: mine ? 'white' : c.ink,
                      fontSize: 16,
                    }}
                  >
                    {m.content}
                  </Text>
                )}
                <Text style={{ fontSize: 11, color: c.muted }}>
                  {m.createdAt.slice(11, 16)}
                  {mine && m.reads.some((r) => r.readerId !== m.senderId)
                    ? ' · Đã xem'
                    : ''}
                </Text>
              </View>
            </View>
          )
        }}
      />
      {image && (
        <View style={s.line}>
          <Image
            source={{ uri: image.uri }}
            style={{ width: 66, height: 66 }}
          />
          <Button
            label="Bỏ ảnh"
            disabled={sending}
            onPress={() => setImage(null)}
          />
        </View>
      )}
      <View
        style={[
          s.header,
          {
            backgroundColor: c.surface,
            borderColor: c.line,
            paddingHorizontal: 12,
          },
        ]}
      >
        <IconButton
          icon="image"
          label="Đính kèm ảnh"
          disabled={sending}
          onPress={() =>
            chooseImage()
              .then((v) => {
                if (v) setImage(v)
              })
              .catch(report)
          }
        />
        <Field
          multiline
          editable={!sending}
          maxLength={2000}
          style={{ flex: 1, maxHeight: 112 }}
          placeholder="Nhập tin nhắn…"
          value={draft}
          onChangeText={setDraft}
        />
        <IconButton
          label="Gửi tin nhắn"
          icon="send"
          disabled={sending || (!draft.trim() && !image)}
          onPress={send}
        />
      </View>
    </View>
  )
}
