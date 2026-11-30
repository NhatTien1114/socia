import { useEffect, useState } from 'react'
import {
  BackHandler,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { chatApi } from '@/features/chat/services/chatApi'
import { useChat } from '../hooks/useChat'
import { Directory, nameOf, report } from './Directory'
import { roomAvatar, roomName, Thread } from './Thread'
import { Account } from './Account'
import { chooseImage, uploadPart } from '../services/media'
import {
  Avatar,
  Busy,
  Button,
  useColors,
  Field,
  IconButton,
  Label,
  Row,
  s,
  type Glyph,
} from '../components/ui'

const tabs = [
  ['Tin nhắn', 'message-circle'],
  ['Danh bạ', 'users'],
  ['Nhóm', 'grid'],
  ['Cài đặt', 'settings'],
] as const
type Tab = (typeof tabs)[number][0]
export function Home({
  night,
  toggle,
  signedOut,
}: {
  night: boolean
  toggle: () => void
  signedOut: () => void
}) {
  const { state, store } = useChat(),
    c = useColors()
  const [tab, setTab] = useState<Tab>('Tin nhắn'),
    [screen, setScreen] = useState<'create' | 'new' | 'info' | null>(null)
  const [query, setQuery] = useState(''),
    [name, setName] = useState(''),
    [selected, setSelected] = useState<string[]>([]),
    [busy, setBusy] = useState(false)
  const [member, setMember] = useState(''),
    [nickname, setNickname] = useState('')
  const room = state.rooms.find((r) => r.id === state.activeId)
  function back() {
    if (screen) {
      setScreen(null)
      setMember('')
      return true
    }
    if (room) {
      store.select(null)
      return true
    }
    return false
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', back)
    return () => sub.remove()
  }, [screen, room, store])
  function create() {
    setName('')
    setSelected([])
    setScreen('create')
  }
  async function run(fn: () => Promise<void>) {
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      report(e)
    } finally {
      setBusy(false)
    }
  }
  async function open(id: string) {
    if (await store.open(id)) {
      setScreen(null)
      setTab('Tin nhắn')
    }
  }
  if (screen) {
    return (
      <View style={s.fill}>
        <View style={[s.header, { borderColor: c.line }]}>
          <IconButton label="Quay lại" icon="chevron-left" onPress={back} />
          <Label bold>
            {screen === 'create'
              ? 'Tạo nhóm chat'
              : screen === 'new'
                ? 'Tin nhắn mới'
                : 'Thông tin hội thoại'}
          </Label>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.stack}
        >
          {!!state.error && <Label small>{state.error}</Label>}
          {screen === 'info' && room && (
            <>
              <Avatar name={roomName(room)} uri={roomAvatar(room)} />
              <Label title>{roomName(room)}</Label>
              {room.conversationType === 'GROUP' ? (
                <>
                  <Button
                    label="Đổi ảnh nhóm"
                    disabled={busy}
                    onPress={() =>
                      run(async () => {
                        const img = await chooseImage()
                        if (img) {
                          await chatApi.updateGroupAvatar(
                            room.id,
                            uploadPart(img),
                          )
                          await store.refresh()
                        }
                      })
                    }
                  />
                  <Label bold>Thành viên · {room.participants.length}</Label>
                  {room.participants.map((u) => (
                    <Row
                      key={u.id}
                      name={nameOf(u)}
                      avatar={u.avatar}
                      detail={'@' + u.username}
                      onPress={() => {
                        setMember(u.id)
                        setNickname(u.nickname || '')
                      }}
                    />
                  ))}
                  {!!member && (
                    <>
                      <Field
                        placeholder="Biệt danh"
                        value={nickname}
                        onChangeText={setNickname}
                      />
                      <Button
                        label="Lưu biệt danh"
                        disabled={busy}
                        onPress={() =>
                          run(async () => {
                            await store.updateNickname(
                              room.id,
                              member,
                              nickname.trim(),
                            )
                            setMember('')
                          })
                        }
                      />
                    </>
                  )}
                </>
              ) : (
                <Label small>@{room.friend.username}</Label>
              )}
            </>
          )}
          {screen === 'create' && (
            <>
              <Field
                placeholder="Tên nhóm"
                value={name}
                onChangeText={setName}
              />
              <Label small>
                Chọn ít nhất 2 người bạn · Đã chọn {selected.length}
              </Label>
            </>
          )}
          {screen !== 'info' && !state.friends.length && (
            <Label small>Hãy thêm bạn bè trong Danh bạ.</Label>
          )}
          {screen !== 'info' &&
            state.friends.map((u) => (
              <Row
                key={u.id}
                name={nameOf(u)}
                avatar={u.avatar}
                detail={'@' + u.username}
                tail={
                  screen === 'create'
                    ? selected.includes(u.id)
                      ? '✓'
                      : '＋'
                    : undefined
                }
                onPress={() =>
                  screen === 'new'
                    ? void open(u.id)
                    : setSelected((ids) =>
                        ids.includes(u.id)
                          ? ids.filter((i) => i !== u.id)
                          : [...ids, u.id],
                      )
                }
              />
            ))}
          {screen === 'create' && (
            <Button
              label="Tạo nhóm"
              filled
              disabled={busy || selected.length < 2 || !name.trim()}
              onPress={() =>
                run(async () => {
                  const group = await chatApi.createGroup({
                    name: name.trim(),
                    participantId: selected,
                  })
                  await store.refresh()
                  setScreen(null)
                  setTab('Nhóm')
                  store.select(group.id)
                })
              }
            />
          )}
        </ScrollView>
      </View>
    )
  }
  if (room)
    return (
      <Thread
        key={room.id}
        room={room}
        store={store}
        state={state}
        info={() => setScreen('info')}
      />
    )
  const rooms = state.rooms
    .filter(
      (r) =>
        (tab !== 'Nhóm' || r.conversationType === 'GROUP') &&
        roomName(r).toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      (state.latest[b.id]?.createdAt || '').localeCompare(
        state.latest[a.id]?.createdAt || '',
      ),
    )
  return (
    <View style={[s.fill, { backgroundColor: c.surface }]}>
      <View style={[s.header, { borderColor: c.line }]}>
        {tab === 'Tin nhắn' && (
          <Image
            source={require('../assets/logo.png')}
            style={{ width: 36, height: 36 }}
          />
        )}
        <View style={s.fill}>
          <Label title>{tab === 'Tin nhắn' ? 'Socia' : tab}</Label>
        </View>
        {tab === 'Tin nhắn' && (
          <IconButton
            label="Tin nhắn mới"
            icon="edit"
            onPress={() => setScreen('new')}
          />
        )}
      </View>
      {(state.error && (
        <Button
          label={state.error + ' · Thử lại'}
          onPress={() => store.refresh()}
        />
      )) ||
        null}
      {tab === 'Danh bạ' ? (
        <Directory
          friends={state.friends}
          open={open}
          refresh={store.refresh}
        />
      ) : tab === 'Cài đặt' ? (
        <Account {...{ night, toggle, signedOut }} refresh={store.refresh} />
      ) : (
        <>
          <View style={s.stack}>
            <View style={s.line}>
              <Field
                style={s.fill}
                placeholder={
                  tab === 'Nhóm' ? 'Tìm nhóm' : 'Tìm cuộc trò chuyện'
                }
                value={query}
                onChangeText={setQuery}
              />
              <IconButton
                icon="user-plus"
                label="Thêm bạn"
                onPress={() => setTab('Danh bạ')}
              />
            </View>
            <Button icon="plus" label="Tạo nhóm chat" onPress={create} />
          </View>
          <FlatList
            data={rooms}
            keyExtractor={(r) => r.id}
            refreshing={state.loading}
            onRefresh={store.refresh}
            ListEmptyComponent={
              state.loading ? (
                <Busy />
              ) : (
                <View style={s.stack}>
                  <Label small>
                    {query
                      ? 'Không tìm thấy kết quả.'
                      : tab === 'Nhóm'
                        ? 'Chưa có nhóm. Tạo nhóm để trò chuyện cùng bạn bè.'
                        : 'Chưa có cuộc trò chuyện. Chạm nút viết tin để bắt đầu.'}
                  </Label>
                </View>
              )
            }
            renderItem={({ item: r }) => {
              const message = state.latest[r.id]
              return (
                <Row
                  name={roomName(r)}
                  avatar={roomAvatar(r)}
                  detail={
                    message
                      ? message.messageType === 'IMAGE'
                        ? 'Ảnh'
                        : message.content
                      : 'Bắt đầu trò chuyện'
                  }
                  tail={
                    state.unread[r.id]
                      ? String(state.unread[r.id])
                      : message?.createdAt.slice(11, 16)
                  }
                  onPress={() => store.select(r.id)}
                />
              )
            }}
          />
        </>
      )}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: c.nav,
          padding: 5,
          marginTop: 'auto',
        }}
      >
        {tabs.map(([t, icon]) => (
          <Pressable
            key={t}
            accessibilityRole="tab"
            accessibilityState={{ selected: t === tab }}
            onPress={() => {
              setTab(t)
              setQuery('')
            }}
            style={{
              flex: 1,
              minHeight: 52,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              backgroundColor: tab === t ? '#6962A5' : 'transparent',
            }}
          >
            <Feather name={icon as Glyph} size={20} color="white" />
            <Text
              style={{
                color: 'white',
                fontSize: 11,
                fontWeight: t === tab ? '700' : '400',
              }}
            >
              {t}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}
