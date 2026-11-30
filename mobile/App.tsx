import { useEffect, useState } from 'react'
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  View,
  useColorScheme,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { getSession, login, register } from '@/features/auth/services/authApi'
import { ApiError, onExpiry } from './src/services/api'
import { Home } from './src/screens/Home'
import {
  Busy,
  Button,
  useColors,
  dark,
  Field,
  Label,
  light,
  s,
  Theme,
} from './src/components/ui'

function Auth({ onLogin, initial }: { onLogin: () => void; initial: string }) {
  const c = useColors()
  const [signup, setSignup] = useState(false),
    [username, setUsername] = useState(''),
    [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState(''),
    [phone, setPhone] = useState(''),
    [sex, setSex] = useState<'MALE' | 'FEMALE'>('MALE')
  const [notice, setNotice] = useState(initial),
    [busy, setBusy] = useState(false)
  async function submit() {
    setBusy(true)
    setNotice('')
    try {
      if (signup) {
        if (password !== confirm) throw Error('Mật khẩu xác nhận chưa khớp.')
        await register({
          username: username.trim(),
          password,
          phone: phone.trim() || undefined,
          sex,
        })
        setSignup(false)
        setPassword('')
        setConfirm('')
        setNotice('Đã tạo tài khoản. Bạn có thể đăng nhập.')
      } else {
        await login({ username: username.trim(), password })
        onLogin()
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        padding: 18,
      }}
    >
      <View
        style={[
          s.stack,
          {
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.line,
            borderRadius: 22,
            padding: 24,
          },
        ]}
      >
        <View style={s.line}>
          <Image
            source={require('./src/assets/logo.png')}
            style={{ width: 42, height: 42 }}
          />
          <Label bold>Socia</Label>
        </View>
        <Label title>
          {signup ? 'Tạo tài khoản mới' : 'Chào mừng trở lại!'}
        </Label>
        <Label small>
          {signup
            ? 'Tham gia Socia để kết nối với những người bạn mới.'
            : 'Đăng nhập để tiếp tục kết nối và chia sẻ cùng cộng đồng Socia.'}
        </Label>
        <Label bold>Tên đăng nhập</Label>
        <Field
          placeholder="Nhập tên đăng nhập"
          autoComplete="username"
          value={username}
          onChangeText={setUsername}
        />
        {signup && (
          <>
            <Field
              keyboardType="phone-pad"
              placeholder="Số điện thoại (tùy chọn)"
              value={phone}
              onChangeText={setPhone}
            />
            <View style={s.line}>
              {(['MALE', 'FEMALE'] as const).map((v) => (
                <Button
                  key={v}
                  label={v === 'MALE' ? 'Nam' : 'Nữ'}
                  filled={sex === v}
                  onPress={() => setSex(v)}
                />
              ))}
            </View>
          </>
        )}
        <Label bold>Mật khẩu</Label>
        <Field
          placeholder="Nhập mật khẩu"
          secureTextEntry
          autoComplete={signup ? 'new-password' : 'current-password'}
          value={password}
          onChangeText={setPassword}
        />
        {signup && (
          <Field
            placeholder="Xác nhận mật khẩu"
            secureTextEntry
            value={confirm}
            onChangeText={setConfirm}
          />
        )}
        {!!notice && (
          <Text accessibilityRole="alert" style={{ color: c.ink }}>
            {notice}
          </Text>
        )}
        <Button
          label={busy ? 'Đang xử lý…' : signup ? 'Đăng ký' : 'Đăng nhập'}
          filled
          disabled={busy || !username.trim() || !password}
          onPress={submit}
        />
        <Button
          label={signup ? 'Quay lại đăng nhập' : 'Tạo tài khoản mới'}
          disabled={busy}
          onPress={() => {
            setSignup(!signup)
            setNotice('')
            setPassword('')
            setConfirm('')
          }}
        />
      </View>
    </ScrollView>
  )
}
export default function App() {
  const systemDark = useColorScheme() === 'dark'
  const [override, setOverride] = useState<boolean | null>(null)
  const night = override ?? systemDark,
    theme = night ? dark : light
  const [stage, setStage] = useState<'loading' | 'home' | 'auth'>('loading'),
    [notice, setNotice] = useState('')
  useEffect(() => {
    let active = true
    getSession()
      .then(() => {
        if (active) setStage('home')
      })
      .catch((e) => {
        if (active) {
          setNotice(e instanceof ApiError && e.status === 401 ? '' : e.message)
          setStage('auth')
        }
      })
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    if (stage !== 'home') return
    return onExpiry(() => {
      setNotice('Phiên đăng nhập đã hết hạn.')
      setStage('auth')
    })
  }, [stage])
  return (
    <SafeAreaProvider>
      <Theme.Provider value={theme}>
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
          <StatusBar barStyle={night ? 'light-content' : 'dark-content'} />
          <KeyboardAvoidingView
            style={s.fill}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {stage === 'loading' ? (
              <Busy />
            ) : stage === 'auth' ? (
              <Auth initial={notice} onLogin={() => setStage('home')} />
            ) : (
              <Home
                night={night}
                toggle={() => setOverride(!night)}
                signedOut={() => {
                  setNotice('')
                  setStage('auth')
                }}
              />
            )}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Theme.Provider>
    </SafeAreaProvider>
  )
}
