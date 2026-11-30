import { createContext, useContext, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { API_BASE_URL } from '../services/api'

export const light = {
  bg: '#F9F9FB',
  surface: '#FFFFFF',
  ink: '#242331',
  muted: '#646277',
  line: '#E2E0EB',
  tint: '#F0EEF9',
  primary: '#635D9F',
  nav: '#2E2A5E',
}
export const dark = {
  bg: '#0F0F1A',
  surface: '#1A1929',
  ink: '#F8F8FF',
  muted: '#BDBACD',
  line: '#38364C',
  tint: '#302D48',
  primary: '#AAA5FF',
  nav: '#0B0B14',
}
export const Theme = createContext(light)
export const useColors = () => useContext(Theme)
export type Glyph = React.ComponentProps<typeof Feather>['name']
export function Label({
  children,
  small,
  title,
  bold,
}: {
  children: ReactNode
  small?: boolean
  title?: boolean
  bold?: boolean
}) {
  const c = useColors()
  return (
    <Text
      style={{
        color: small ? c.muted : c.ink,
        fontSize: title ? 26 : small ? 13 : 16,
        fontWeight: title || bold ? '700' : '400',
      }}
    >
      {children}
    </Text>
  )
}
export function Button({
  label,
  onPress,
  icon,
  filled,
  disabled,
}: {
  label: string
  onPress: () => void
  icon?: Glyph
  filled?: boolean
  disabled?: boolean
}) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor: filled ? '#6962A5' : c.tint,
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
        },
      ]}
    >
      {icon && (
        <Feather name={icon} size={19} color={filled ? 'white' : c.primary} />
      )}
      <Text style={{ color: filled ? 'white' : c.primary, fontWeight: '700' }}>
        {label}
      </Text>
    </Pressable>
  )
}
export function IconButton({
  label,
  icon,
  onPress,
  disabled,
}: {
  label: string
  icon: Glyph
  onPress: () => void
  disabled?: boolean
}) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={[s.icon, { opacity: disabled ? 0.4 : 1, backgroundColor: c.tint }]}
    >
      <Feather name={icon} size={20} color={c.primary} />
    </Pressable>
  )
}
export function Field(props: TextInputProps) {
  const c = useColors()
  return (
    <TextInput
      accessibilityLabel={props.placeholder}
      autoCapitalize="none"
      placeholderTextColor={c.muted}
      {...props}
      style={[
        s.field,
        { backgroundColor: c.surface, color: c.ink, borderColor: c.line },
        props.style,
      ]}
    />
  )
}
export function Avatar({ name, uri }: { name: string; uri?: string | null }) {
  const c = useColors()
  if (uri)
    return (
      <Image
        source={{ uri: new URL(uri, API_BASE_URL).href }}
        style={s.avatar}
      />
    )
  return (
    <View
      style={[
        s.avatar,
        {
          backgroundColor: c.tint,
          alignItems: 'center',
          justifyContent: 'center',
        },
      ]}
    >
      <Text style={{ color: c.primary, fontSize: 20, fontWeight: '700' }}>
        {Array.from(name)[0]?.toUpperCase()}
      </Text>
    </View>
  )
}
export function Row({
  name,
  detail,
  avatar,
  onPress,
  tail,
}: {
  name: string
  detail?: string
  avatar?: string | null
  onPress: () => void
  tail?: string
}) {
  const c = useColors()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.row,
        { borderColor: c.line, backgroundColor: pressed ? c.tint : c.surface },
      ]}
    >
      <Avatar name={name} uri={avatar} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text
          numberOfLines={1}
          style={{ color: c.ink, fontSize: 16, fontWeight: '600' }}
        >
          {name}
        </Text>
        {!!detail && (
          <Text numberOfLines={1} style={{ color: c.muted }}>
            {detail}
          </Text>
        )}
      </View>
      {tail ? (
        <Text style={{ color: c.primary, fontWeight: '700' }}>{tail}</Text>
      ) : (
        <Feather name="chevron-right" color={c.muted} size={16} />
      )}
    </Pressable>
  )
}
export function Busy() {
  return (
    <ActivityIndicator
      accessibilityLabel="Đang tải"
      color={useColors().primary}
      style={{ margin: 20 }}
    />
  )
}
export const s = StyleSheet.create({
  fill: { flex: 1 },
  stack: { padding: 18, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  header: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    minHeight: 72,
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  icon: {
    width: 44,
    minHeight: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  field: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
})
