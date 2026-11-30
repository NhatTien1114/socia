import { useEffect, useState } from 'react'
import { ScrollView, Switch, View } from 'react-native'
import {
  accountApi,
  type Profile,
} from '@/features/account/services/accountApi'
import { logout } from '@/features/auth/services/authApi'
import { chooseImage, uploadPart } from '../services/media'
import { report } from './Directory'
import { Avatar, Button, Field, Label, s } from '../components/ui'

export function Account({
  night,
  toggle,
  signedOut,
  refresh,
}: {
  night: boolean
  toggle: () => void
  signedOut: () => void
  refresh: () => void
}) {
  const [profile, setProfile] = useState<Profile | null>(null),
    [edit, setEdit] = useState(false),
    [password, setPassword] = useState(false),
    [busy, setBusy] = useState(false)
  const [old, setOld] = useState(''),
    [next, setNext] = useState(''),
    [avatar, setAvatar] =
      useState<Awaited<ReturnType<typeof chooseImage>>>(null)
  useEffect(() => {
    let active = true
    accountApi
      .get()
      .then((p) => {
        if (active) setProfile(p)
      })
      .catch(report)
    return () => {
      active = false
    }
  }, [])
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
  async function save() {
    if (!profile) return
    const { displayName, phone, birthDate, sex } = profile
    const saved = await accountApi.save(
      { displayName, phone: phone || null, birthDate: birthDate || null, sex },
      avatar ? uploadPart(avatar) : null,
    )
    setProfile(saved)
    setEdit(false)
    setAvatar(null)
    refresh()
  }
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.stack}
    >
      {profile && (
        <>
          <View style={s.line}>
            <Avatar
              name={profile.displayName || profile.username}
              uri={avatar?.uri || profile.avatar}
            />
            <View>
              <Label bold>{profile.displayName || profile.username}</Label>
              <Label small>@{profile.username}</Label>
            </View>
          </View>
          {edit ? (
            <>
              <Button
                label="Chọn ảnh đại diện"
                onPress={() => chooseImage().then(setAvatar).catch(report)}
              />
              <Field
                placeholder="Tên hiển thị"
                value={profile.displayName ?? ''}
                onChangeText={(displayName) =>
                  setProfile({ ...profile, displayName })
                }
              />
              <Field
                placeholder="Số điện thoại"
                keyboardType="phone-pad"
                value={profile.phone ?? ''}
                onChangeText={(phone) => setProfile({ ...profile, phone })}
              />
              <Field
                placeholder="Ngày sinh (YYYY-MM-DD)"
                value={profile.birthDate ?? ''}
                onChangeText={(birthDate) =>
                  setProfile({ ...profile, birthDate })
                }
              />
              <View style={s.line}>
                {(['MALE', 'FEMALE'] as const).map((sex) => (
                  <Button
                    key={sex}
                    label={sex === 'MALE' ? 'Nam' : 'Nữ'}
                    filled={sex === profile.sex}
                    onPress={() => setProfile({ ...profile, sex })}
                  />
                ))}
              </View>
              <Button
                label="Lưu hồ sơ"
                filled
                disabled={busy}
                onPress={() => run(save)}
              />
            </>
          ) : (
            <Button
              label="Chỉnh sửa hồ sơ"
              icon="user"
              onPress={() => setEdit(true)}
            />
          )}
        </>
      )}
      <View style={[s.line, { justifyContent: 'space-between' }]}>
        <Label bold>Giao diện tối</Label>
        <Switch
          accessibilityLabel="Giao diện tối"
          value={night}
          onValueChange={toggle}
        />
      </View>
      {password ? (
        <>
          <Field
            secureTextEntry
            placeholder="Mật khẩu hiện tại"
            value={old}
            onChangeText={setOld}
          />
          <Field
            secureTextEntry
            placeholder="Mật khẩu mới"
            value={next}
            onChangeText={setNext}
          />
          <Button
            label="Lưu mật khẩu"
            disabled={busy || !old || !next}
            onPress={() =>
              run(async () => {
                await accountApi.changePassword(old, next)
                setOld('')
                setNext('')
                setPassword(false)
              })
            }
          />
        </>
      ) : (
        <Button
          label="Đổi mật khẩu"
          icon="lock"
          onPress={() => setPassword(true)}
        />
      )}
      <Button
        label="Đăng xuất"
        icon="log-out"
        disabled={busy}
        onPress={() =>
          run(async () => {
            await logout()
            signedOut()
          })
        }
      />
    </ScrollView>
  )
}
