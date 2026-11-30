import { useEffect, useState } from 'react'
import { Alert, ScrollView, View } from 'react-native'
import {
  getPendingRequests,
  getSentRequests,
  respondFriendRequest,
  cancelFriendRequest,
  searchUsers,
  sendFriendRequest,
} from '@/features/friends/services/friendApi'
import type {
  FriendRequest,
  UserSearchResult,
} from '@/features/friends/types/friend.types'
import type { ChatUser } from '@/features/chat/types/chatApi.types'
import { Busy, Button, Field, Label, Row, s } from '../components/ui'

export const nameOf = (user: ChatUser) =>
  user.nickname || user.displayName || user.username
export const report = (e: unknown) =>
  Alert.alert('Socia', e instanceof Error ? e.message : 'Vui lòng thử lại.')
export function Directory({
  friends,
  open,
  refresh,
}: {
  friends: ChatUser[]
  open: (id: string) => void
  refresh: () => void
}) {
  const [mode, setMode] = useState('Bạn bè'),
    [query, setQuery] = useState(''),
    [users, setUsers] = useState<UserSearchResult[]>([])
  const [requests, setRequests] = useState<FriendRequest[]>([]),
    [version, setVersion] = useState(0),
    [loading, setLoading] = useState(false),
    [busy, setBusy] = useState(false)
  useEffect(() => {
    let alive = true
    setRequests([])
    setUsers([])
    const term = query.trim()
    const task =
      mode === 'Đã nhận'
        ? getPendingRequests
        : mode === 'Đã gửi'
          ? getSentRequests
          : mode === 'Tìm bạn' && term
            ? () => searchUsers(term)
            : null
    setLoading(!!task)
    const timer = setTimeout(
      async () => {
        if (!task) return
        try {
          const result = await task()
          if (alive) {
            if (mode === 'Tìm bạn') setUsers(result as UserSearchResult[])
            else setRequests(result as FriendRequest[])
          }
        } catch (e) {
          if (alive) report(e)
        } finally {
          if (alive) setLoading(false)
        }
      },
      mode === 'Tìm bạn' ? 300 : 0,
    )
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [mode, query, version])
  async function act(fn: () => Promise<unknown>) {
    if (busy) return
    setBusy(true)
    try {
      await fn()
      refresh()
      setVersion((v) => v + 1)
    } catch (e) {
      report(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View style={s.stack}>
        <View style={[s.line, { flexWrap: 'wrap' }]}>
          {['Bạn bè', 'Tìm bạn', 'Đã nhận', 'Đã gửi'].map((m) => (
            <Button
              key={m}
              label={m}
              filled={m === mode}
              onPress={() => {
                setMode(m)
                setQuery('')
              }}
            />
          ))}
        </View>
        {(mode === 'Bạn bè' || mode === 'Tìm bạn') && (
          <Field
            placeholder={
              mode === 'Bạn bè'
                ? 'Tìm trong danh bạ'
                : 'Tên đăng nhập hoặc số điện thoại'
            }
            value={query}
            onChangeText={setQuery}
          />
        )}
        {loading && <Busy />}
        {mode === 'Bạn bè' && !friends.length && (
          <Label small>Danh bạ trống. Chọn Tìm bạn để gửi lời mời.</Label>
        )}
        {mode === 'Tìm bạn' && query.trim() && !loading && !users.length ? (
          <Label small>Không tìm thấy người dùng.</Label>
        ) : null}
        {(mode === 'Đã nhận' || mode === 'Đã gửi') &&
          !loading &&
          !requests.length && <Label small>Chưa có lời mời.</Label>}
      </View>
      {mode === 'Bạn bè' &&
        friends
          .filter((u) =>
            nameOf(u).toLowerCase().includes(query.trim().toLowerCase()),
          )
          .map((u) => (
            <Row
              key={u.id}
              name={nameOf(u)}
              avatar={u.avatar}
              detail={'@' + u.username}
              onPress={() => open(u.id)}
            />
          ))}
      {mode === 'Tìm bạn' &&
        users.map((u) => (
          <Row
            key={u.id}
            name={u.username}
            avatar={u.avatar}
            tail="Kết bạn"
            onPress={() =>
              act(async () => {
                await sendFriendRequest({ recieverName: u.username })
                Alert.alert('Đã gửi lời mời', u.username)
              })
            }
          />
        ))}
      {requests.map((r) => (
        <View key={r.id} style={s.stack}>
          <Label bold>{mode === 'Đã nhận' ? r.sender : r.receiver}</Label>
          <View style={s.line}>
            {mode === 'Đã nhận' ? (
              <>
                <Button
                  label="Chấp nhận"
                  filled
                  disabled={busy}
                  onPress={() => act(() => respondFriendRequest(r.id, true))}
                />
                <Button
                  label="Từ chối"
                  disabled={busy}
                  onPress={() => act(() => respondFriendRequest(r.id, false))}
                />
              </>
            ) : (
              <Button
                label="Thu hồi"
                disabled={busy}
                onPress={() => act(() => cancelFriendRequest(r.id))}
              />
            )}
          </View>
        </View>
      ))}
    </ScrollView>
  )
}
