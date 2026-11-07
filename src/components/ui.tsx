import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { useState, type ReactElement, type ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { ACCENTS, cardShadow, radius, spacing, tint, useColors, type AccentKey, type IconName } from '@/core/theme';

export function AppText({
  children,
  variant = 'body',
  muted,
  style,
}: {
  children: ReactNode;
  variant?: 'title' | 'subtitle' | 'body' | 'caption';
  muted?: boolean;
  style?: TextStyle;
}) {
  const c = useColors();
  return (
    <Text style={[styles[variant], { color: muted ? c.textMuted : c.text }, style]}>{children}</Text>
  );
}

/** Renkli yuvarlak içinde simge (modül kartları, başlıklar, boş durumlar). */
export function IconBubble({ icon, color, size = 44 }: { icon: IconName; color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: tint(color, 0.16),
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Ionicons name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

/**
 * Alt sayfalar için ortak iskelet: başlık çubuğu + kaydırılabilir içerik.
 * `accent` verilirse sayfanın üstünde modül rengiyle bir başlık alanı çıkar.
 * `onRefresh` verilirse aşağı çekerek yenileme açılır.
 */
export function Screen({
  title,
  subtitle,
  accent,
  children,
  onRefresh,
}: {
  title: string;
  subtitle?: string;
  accent?: AccentKey;
  children: ReactNode;
  onRefresh?: () => void;
}) {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScreenHeader title={title} accent={accent} />
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingTop: accent ? 0 : spacing.lg, gap: spacing.md, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={false} onRefresh={onRefresh} /> : undefined}>
        <Hero title={title} subtitle={subtitle} accent={accent} />
        {children}
      </ScrollView>
    </View>
  );
}

function ScreenHeader({ title, accent }: { title: string; accent?: AccentKey }) {
  const c = useColors();
  return (
    <Stack.Screen
      options={{
        headerShown: true,
        title: accent ? '' : title,
        headerBackTitle: 'Geri',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: c.background },
        headerTintColor: c.text,
        headerTitleStyle: { fontWeight: '700' },
      }}
    />
  );
}

function Hero({ title, subtitle, accent }: { title: string; subtitle?: string; accent?: AccentKey }) {
  if (!accent) return null;
  const a = ACCENTS[accent];
  return (
    <View style={styles.hero}>
      <IconBubble icon={a.icon} color={a.color} size={52} />
      <View style={{ flex: 1 }}>
        <AppText variant="title" style={{ fontSize: 24 }}>
          {title}
        </AppText>
        {subtitle ? <AppText muted>{subtitle}</AppText> : null}
      </View>
    </View>
  );
}

/**
 * Uzun listeler için Screen: FlatList yalnızca ekranda görünen satırları çizer,
 * böylece yüzlerce kayıtta da kaydırma akıcı kalır. `header` arama/filtre alanıdır.
 */
export function ListScreen<T>({
  title,
  subtitle,
  accent,
  header,
  data,
  keyExtractor,
  renderItem,
  empty,
  onRefresh,
}: {
  title: string;
  subtitle?: string;
  accent?: AccentKey;
  header?: ReactNode;
  data: readonly T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T) => ReactElement;
  empty?: ReactNode;
  onRefresh?: () => void;
}) {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScreenHeader title={title} accent={accent} />
      <FlatList
        data={data}
        keyExtractor={keyExtractor}
        renderItem={({ item }) => renderItem(item)}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
            <Hero title={title} subtitle={subtitle} accent={accent} />
            {header}
          </View>
        }
        ListEmptyComponent={empty ? <>{empty}</> : undefined}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        contentContainerStyle={{ padding: spacing.lg, paddingTop: accent ? 0 : spacing.lg, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={15}
        windowSize={7}
        refreshControl={onRefresh ? <RefreshControl refreshing={false} onRefresh={onRefresh} /> : undefined}
      />
    </View>
  );
}

/** Arama kutusu; yazdıkça süzer, sağdaki ✕ ile temizlenir. */
export function SearchBar({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const c = useColors();
  return (
    <View style={[styles.inputWrap, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Ionicons name="search" size={18} color={c.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, { color: c.text }]}
      />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Aramayı temizle" onPress={() => onChange('')} hitSlop={10}>
          <Ionicons name="close-circle" size={18} color={c.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Yatay kaydırılabilir filtre düğmeleri (sayılarıyla). */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const c = useColors();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={[
              styles.chip,
              { borderColor: selected ? c.primary : c.border, backgroundColor: selected ? c.primary : c.surface },
            ]}>
            <Text style={{ color: selected ? c.primaryText : c.text, fontWeight: selected ? '700' : '500' }}>
              {o.label}
              {o.count !== undefined ? ` (${o.count})` : ''}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Uzun listelerde kullanılan tek satırlık kompakt kayıt. */
export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  onPress,
  dimmed,
}: {
  leading: ReactNode;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  dimmed?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.listRow,
        { backgroundColor: c.surface, borderColor: c.border, opacity: dimmed ? 0.6 : pressed ? 0.85 : 1 },
      ]}>
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={{ color: c.textMuted, fontSize: 13 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {onPress ? <Ionicons name="chevron-forward" size={18} color={c.textMuted} /> : null}
    </Pressable>
  );
}

/** Ad baş harfleri dairesi. */
export function Avatar({ name, color, size = 40 }: { name: string; color: string; size?: number }) {
  const letters = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toLocaleUpperCase('tr-TR'))
    .join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.35,
        backgroundColor: tint(color, 0.16),
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ color, fontWeight: '800', fontSize: size * 0.36 }}>{letters}</Text>
    </View>
  );
}

/** Türkçe karakterlere duyarsız arama için metni sadeleştirir ("Barış" -> "baris"). */
export function normalizeSearch(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .trim();
}

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  small,
  icon,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline' | 'danger' | 'success' | 'soft';
  small?: boolean;
  icon?: IconName;
}) {
  const c = useColors();
  const bg = {
    primary: c.primary,
    danger: c.danger,
    success: c.success,
    outline: c.surface,
    soft: tint(c.primary, 0.14),
  }[variant];
  const fg = variant === 'outline' ? c.text : variant === 'soft' ? c.primary : c.primaryText;
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg },
        variant === 'outline' && { borderWidth: 1, borderColor: c.border },
        variant === 'primary' && !small && { boxShadow: `0px 6px 16px ${tint(c.primary, 0.35)}` },
        { opacity: off ? 0.55 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {icon ? <Ionicons name={icon} size={small ? 16 : 19} color={fg} /> : null}
          <Text style={[styles.buttonText, small && { fontSize: 14 }, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function TextField({
  label,
  error,
  icon,
  ...props
}: TextInputProps & { label: string; error?: string | null; icon?: IconName }) {
  const c = useColors();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? c.danger : focused ? c.primary : c.border;
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="caption" muted style={{ fontWeight: '600' }}>
        {label}
      </AppText>
      <View
        style={[
          styles.inputWrap,
          { backgroundColor: c.surface, borderColor },
          focused && { boxShadow: `0px 0px 0px 3px ${tint(c.primary, 0.18)}` },
          props.multiline && { alignItems: 'flex-start' },
        ]}>
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={focused ? c.primary : c.textMuted}
            style={props.multiline ? { marginTop: 14 } : undefined}
          />
        ) : null}
        <TextInput
          placeholderTextColor={c.textMuted}
          {...props}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[
            styles.input,
            props.multiline && { minHeight: 96, paddingTop: spacing.md, textAlignVertical: 'top' },
            { color: c.text },
            props.style,
          ]}
        />
      </View>
      {error ? (
        <AppText variant="caption" style={{ color: c.danger }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

/** Gölgeli kart. `stripe` verilirse sol kenarda renkli şerit çıkar (durum rengi vb.). */
export function Card({
  children,
  style,
  onPress,
  stripe,
}: {
  children: ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  stripe?: string;
}) {
  const c = useColors();
  const base: ViewStyle[] = [
    styles.card,
    { backgroundColor: c.surface, borderColor: c.border },
    cardShadow(c),
    stripe ? { borderLeftWidth: 4, borderLeftColor: stripe } : {},
    style ?? {},
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [...base, { transform: [{ scale: pressed ? 0.98 : 1 }], opacity: pressed ? 0.9 : 1 }]}>
      {children}
    </Pressable>
  );
}

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

export function useToneColor(tone: Tone): string {
  const c = useColors();
  return { neutral: c.textMuted, primary: c.primary, success: c.success, warning: c.warning, danger: c.danger }[tone];
}

export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const color = useToneColor(tone);
  return (
    <View style={[styles.badge, { backgroundColor: tint(color, 0.15) }]}>
      {icon ? <Ionicons name={icon} size={12} color={color} /> : null}
      <Text style={{ color, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

/** Birden çok seçenekten birini seçtiren düğme grubu (kategori, hedef kat vb.). */
export function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: { value: T; label: string; icon?: IconName }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <AppText variant="caption" muted style={{ fontWeight: '600' }}>
          {label}
        </AppText>
      ) : null}
      <View style={styles.choiceRow}>
        {options.map((o) => {
          const selected = o.value === value;
          const fg = selected ? c.primaryText : c.text;
          return (
            <Pressable
              key={String(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(o.value)}
              style={[
                styles.chip,
                {
                  borderColor: selected ? c.primary : c.border,
                  backgroundColor: selected ? c.primary : c.surface,
                },
              ]}>
              {o.icon ? <Ionicons name={o.icon} size={15} color={selected ? fg : c.textMuted} /> : null}
              <Text style={{ color: fg, fontWeight: selected ? '700' : '500' }}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Sekme düğmeleri (ör. Beklemede / İşlemde / Çözüldü); her sekmede isteğe bağlı sayı rozeti. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: T; label: string; icon?: IconName; count?: number; color?: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const c = useColors();
  return (
    <View style={[styles.tabs, { backgroundColor: c.surfaceAlt }]}>
      {tabs.map((t) => {
        const selected = t.value === value;
        const color = t.color ?? c.primary;
        return (
          <Pressable
            key={t.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(t.value)}
            style={[styles.tab, selected && { backgroundColor: c.surface, boxShadow: c.shadow }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              {t.icon ? <Ionicons name={t.icon} size={15} color={selected ? color : c.textMuted} /> : null}
              <Text
                numberOfLines={1}
                style={{ color: selected ? c.text : c.textMuted, fontWeight: selected ? '700' : '600', fontSize: 13 }}>
                {t.label}
              </Text>
            </View>
            {t.count !== undefined && (
              <View style={[styles.tabCount, { backgroundColor: selected ? color : tint(c.textMuted, 0.2) }]}>
                <Text style={{ color: selected ? '#FFFFFF' : c.textMuted, fontSize: 11, fontWeight: '800' }}>
                  {t.count}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export function EmptyState({ text, icon = 'file-tray-outline' }: { text: string; icon?: IconName }) {
  const c = useColors();
  return (
    <View style={{ paddingVertical: 40, alignItems: 'center', gap: spacing.md }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: c.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Ionicons name={icon} size={34} color={c.textMuted} />
      </View>
      <AppText muted style={{ textAlign: 'center', maxWidth: 260 }}>
        {text}
      </AppText>
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md }}>
      <AppText variant="subtitle">{children}</AppText>
      {right}
    </View>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  const c = useColors();
  if (!children) return null;
  return (
    <View style={[styles.notice, { backgroundColor: tint(c.danger, 0.12) }]}>
      <Ionicons name="alert-circle" size={18} color={c.danger} />
      <AppText variant="caption" style={{ color: c.danger, flex: 1, fontWeight: '600' }}>
        {children}
      </AppText>
    </View>
  );
}

export function SuccessText({ children }: { children: ReactNode }) {
  const c = useColors();
  if (!children) return null;
  return (
    <View style={[styles.notice, { backgroundColor: tint(c.success, 0.12) }]}>
      <Ionicons name="checkmark-circle" size={18} color={c.success} />
      <AppText variant="caption" style={{ color: c.success, flex: 1, fontWeight: '600' }}>
        {children}
      </AppText>
    </View>
  );
}

/** Simge + metin satırı (tarih, adres, oda gibi küçük bilgiler için). */
export function Meta({ icon, children }: { icon: IconName; children: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Ionicons name={icon} size={14} color={c.textMuted} />
      <AppText muted variant="caption" style={{ flexShrink: 1 }}>
        {children}
      </AppText>
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 21 },
  caption: { fontSize: 13 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingBottom: spacing.sm },
  button: {
    minHeight: 52,
    borderRadius: radius.md + 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonSmall: { minHeight: 38, paddingHorizontal: spacing.md, borderRadius: radius.md },
  buttonText: { fontSize: 16, fontWeight: '700' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1.5,
    borderRadius: radius.md + 2,
    paddingHorizontal: spacing.md,
  },
  // outline*: tarayıcıdaki turuncu odak çerçevesini kapatır (telefonda etkisiz)
  input: { flex: 1, minHeight: 50, fontSize: 16, outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle,
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, padding: spacing.lg, gap: 6 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.md + 2, gap: 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8, borderRadius: radius.md },
  tabCount: { minWidth: 22, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  notice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
});
