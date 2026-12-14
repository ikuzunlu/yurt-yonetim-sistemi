import { Ionicons } from '@expo/vector-icons';
import { router, Stack, usePathname } from 'expo-router';
import { createContext, useContext, useState, type ReactElement, type ReactNode } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { font, radius, spacing, useColors, type Colors, type IconName } from '@/core/theme';
import { useThemeMode } from '@/core/themeMode';

import { openedFromTabBar, TabBar } from './TabBar';

/**
 * Koyu ya da yeşil kartların içinde yazılar açık renkte çizilmeli.
 * Card bu bağlamı doldurur; AppText, Meta gibi bileşenler oradan okur.
 */
const OnSurface = createContext<{ text: string; muted: string } | null>(null);

function useTextColors() {
  const c = useColors();
  return useContext(OnSurface) ?? { text: c.text, muted: c.textMuted };
}

export function AppText({
  children,
  variant = 'body',
  muted,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  variant?: 'title' | 'subtitle' | 'body' | 'caption' | 'label';
  muted?: boolean;
  style?: TextStyle;
  numberOfLines?: number;
}) {
  const t = useTextColors();
  return (
    <Text numberOfLines={numberOfLines} style={[styles[variant], { color: muted ? t.muted : t.text }, style]}>
      {children}
    </Text>
  );
}

/** Modül simgesi: renkli kutu yok, marka renginde düz çizgi simge. */
export function IconBubble({ icon, color, size = 44 }: { icon: IconName; color?: string; size?: number }) {
  const c = useColors();
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={Math.round(size * 0.55)} color={color ?? c.primary} />
    </View>
  );
}

/** Sayfa başlığı: büyük yazı + altında kısa açıklama. */
/** Ana ekrandan açılan sekme sayfalarında başlığın üstündeki geri oku. */
function BackButton() {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Geri"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
      hitSlop={8}
      style={({ pressed }) => ({ width: 44, height: 44, marginLeft: -10, marginBottom: -8, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
      <Ionicons name="chevron-back" size={28} color={c.text} />
    </Pressable>
  );
}

function PageTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const c = useColors();
  return (
    <View style={styles.pageTitle}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: c.text }]}>{title}</Text>
        {subtitle ? <Text style={[styles.pageSubtitle, { color: c.textMuted }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/**
 * Sekme sayfası alt çubuktan açıldıysa geri oku olmaz.
 * Ana ekrandaki bir kutudan ya da bildirimden açıldıysa geri gidilecek yer vardır: geri oku çıkar.
 */
function useTabBackButton(tab?: boolean) {
  const pathname = usePathname();
  // Alt çubuktan açıldığı bilgisi sayfa ilk çizilirken alınır; sonra değişmez.
  const [fromTabBar] = useState(() => openedFromTabBar(pathname));
  return !!tab && !fromTabBar;
}

/** Alt sayfalarda yalnızca geri oku olan sade başlık çubuğu; sekme sayfalarında başlık çubuğu yok. */
function ScreenHeader({ tab }: { tab?: boolean }) {
  const c = useColors();
  if (tab) return <Stack.Screen options={{ headerShown: false }} />;
  return (
    <Stack.Screen
      options={{
        headerShown: true,
        title: '',
        headerBackTitle: 'Geri',
        headerBackButtonDisplayMode: 'minimal',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: c.background },
        headerTintColor: c.text,
      }}
    />
  );
}

/**
 * Sayfa iskeleti: başlık + kaydırılabilir içerik.
 * `tab` verilirse sayfa alt sekme çubuğunun bir sekmesidir: altta sekme çubuğu var; alt çubuktan
 * açıldıysa geri oku yok, ana ekrandan açıldıysa var.
 * `onRefresh` verilirse aşağı çekerek yenileme açılır.
 */
export function Screen({
  title,
  subtitle,
  right,
  tab,
  children,
  onRefresh,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  tab?: boolean;
  children: ReactNode;
  onRefresh?: () => void;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const showBack = useTabBackButton(tab);
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScreenHeader tab={tab} />
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingTop: tab ? insets.top + (showBack ? spacing.xs : spacing.lg) : spacing.xs,
          gap: spacing.md,
          paddingBottom: 48,
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={false} onRefresh={onRefresh} /> : undefined}>
        {showBack && <BackButton />}
        <PageTitle title={title} subtitle={subtitle} right={right} />
        {children}
      </ScrollView>
      {tab && <TabBar />}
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
  tab,
  header,
  data,
  keyExtractor,
  renderItem,
  empty,
  onRefresh,
}: {
  title: string;
  subtitle?: string;
  tab?: boolean;
  header?: ReactNode;
  data: readonly T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T) => ReactElement;
  empty?: ReactNode;
  onRefresh?: () => void;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const showBack = useTabBackButton(tab);
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScreenHeader tab={tab} />
      <FlatList
        data={data}
        keyExtractor={keyExtractor}
        renderItem={({ item }) => renderItem(item)}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
            {showBack && <BackButton />}
            <PageTitle title={title} subtitle={subtitle} />
            {header}
          </View>
        }
        ListEmptyComponent={empty ? <View>{empty}</View> : undefined}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingTop: tab ? insets.top + (showBack ? spacing.xs : spacing.lg) : spacing.xs,
          paddingBottom: 48,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={15}
        windowSize={7}
        refreshControl={onRefresh ? <RefreshControl refreshing={false} onRefresh={onRefresh} /> : undefined}
      />
      {tab && <TabBar />}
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
    <View style={[styles.inputWrap, { backgroundColor: c.surface, borderColor: c.surface }]}>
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

/** Seçili hap koyu, diğerleri beyaz. */
function chipColors(c: Colors, selected: boolean) {
  return {
    bg: selected ? c.ink : c.surface,
    fg: selected ? c.onInk : c.text,
  };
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
        const { bg, fg } = chipColors(c, selected);
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={[styles.chip, { backgroundColor: bg }]}>
            <Text style={[styles.chipText, { color: fg }]}>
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
      style={({ pressed }) => [styles.listRow, { backgroundColor: c.surface, opacity: dimmed ? 0.6 : pressed ? 0.85 : 1 }]}>
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={[styles.rowTitle, { color: c.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={[styles.caption, { color: c.textMuted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {onPress ? <Ionicons name="chevron-forward" size={18} color={c.textMuted} /> : null}
    </Pressable>
  );
}

/** Ad baş harfleri dairesi. `strong` ise yeşil dolgu, değilse açık yeşil. */
export function Avatar({ name, size = 40, strong, dimmed }: { name: string; size?: number; strong?: boolean; dimmed?: boolean }) {
  const c = useColors();
  const letters = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toLocaleUpperCase('tr-TR'))
    .join('');
  const bg = dimmed ? c.surfaceAlt : strong ? c.primary : c.primarySoft;
  const fg = dimmed ? c.textMuted : strong ? c.primaryText : c.onPrimarySoft;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={[font('semibold'), { color: fg, fontSize: size * 0.36 }]}>{letters}</Text>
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

export type ButtonVariant = 'primary' | 'outline' | 'danger' | 'success' | 'soft' | 'ink' | 'light';

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  small,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: ButtonVariant;
  small?: boolean;
  icon?: IconName;
  style?: ViewStyle;
}) {
  const c = useColors();
  const colors: Record<ButtonVariant, { bg: string; fg: string }> = {
    primary: { bg: c.primary, fg: c.primaryText },
    success: { bg: c.primary, fg: c.primaryText },
    danger: { bg: c.danger, fg: '#FFFFFF' },
    outline: { bg: c.surface, fg: c.text },
    soft: { bg: c.primarySoft, fg: c.onPrimarySoft },
    ink: { bg: c.ink, fg: c.onInk },
    light: { bg: c.inkAccent, fg: '#123A22' },
  };
  const { bg, fg } = colors[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, opacity: off ? 0.5 : pressed ? 0.85 : 1 },
        variant === 'outline' && { borderWidth: 1.5, borderColor: c.border },
        style,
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
  const borderColor = error ? c.danger : focused ? c.primary : c.surfaceAlt;
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.label, { color: c.textMuted }]}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          { backgroundColor: c.surfaceAlt, borderColor },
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
      {error ? <Text style={[styles.caption, { color: c.danger }]}>{error}</Text> : null}
    </View>
  );
}

export type CardVariant = 'plain' | 'ink' | 'brand' | 'soft';

/**
 * Kutu. `plain` beyaz, `ink` koyu (öne çıkan tek bilgi), `brand` yeşil, `soft` açık yeşil.
 * Gölge ve kenar çizgisi yok; köşeler yuvarlak.
 */
export function Card({
  children,
  style,
  onPress,
  variant = 'plain',
}: {
  children: ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  variant?: CardVariant;
}) {
  const c = useColors();
  const look: Record<CardVariant, { bg: string; text: string; muted: string }> = {
    plain: { bg: c.surface, text: c.text, muted: c.textMuted },
    ink: { bg: c.ink, text: c.onInk, muted: c.onInkMuted },
    brand: { bg: c.primary, text: c.primaryText, muted: c.primaryText },
    soft: { bg: c.primarySoft, text: c.text, muted: c.onPrimarySoft },
  };
  const l = look[variant];
  const base: ViewStyle[] = [styles.card, { backgroundColor: l.bg }, style ?? {}];
  const content = <OnSurface.Provider value={{ text: l.text, muted: l.muted }}>{children}</OnSurface.Provider>;
  if (!onPress) return <View style={base}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [...base, { opacity: pressed ? 0.85 : 1 }]}>
      {content}
    </Pressable>
  );
}

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

export function useToneColor(tone: Tone): string {
  const c = useColors();
  return { neutral: c.textMuted, primary: c.primary, success: c.success, warning: c.warning, danger: c.danger }[tone];
}

/** Durum rozeti: açık zemin, koyu yazı. */
export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const c = useColors();
  const dark = useThemeMode().scheme === 'dark';
  const map: Record<Tone, { bg: string; fg: string }> = dark
    ? {
        neutral: { bg: c.surfaceAlt, fg: c.textMuted },
        primary: { bg: c.primarySoft, fg: c.onPrimarySoft },
        success: { bg: c.primarySoft, fg: c.onPrimarySoft },
        warning: { bg: '#3A2A12', fg: '#F5C27A' },
        danger: { bg: '#3D1C1C', fg: '#FF9C9C' },
      }
    : {
        neutral: { bg: c.surfaceAlt, fg: c.textMuted },
        primary: { bg: c.primarySoft, fg: c.onPrimarySoft },
        success: { bg: c.primarySoft, fg: c.onPrimarySoft },
        warning: { bg: '#FFF1D6', fg: '#8A4600' },
        danger: { bg: '#FDE3E3', fg: '#A61E1E' },
      };
  const { bg, fg } = map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={fg} /> : null}
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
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
  const t = useTextColors();
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={[styles.label, { color: t.muted }]}>{label}</Text> : null}
      <View style={styles.choiceRow}>
        {options.map((o) => {
          const selected = o.value === value;
          const bg = selected ? c.ink : c.surfaceAlt;
          const fg = selected ? c.onInk : c.text;
          return (
            <Pressable
              key={String(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(o.value)}
              style={[styles.chip, { backgroundColor: bg }]}>
              {o.icon ? <Ionicons name={o.icon} size={15} color={selected ? fg : c.textMuted} /> : null}
              <Text style={[styles.chipText, { color: fg }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Bölümlü seçici (ör. Beklemede / İşlemde / Çözüldü); her bölümde isteğe bağlı sayı. */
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
    <View style={[styles.tabs, { backgroundColor: c.border }]}>
      {tabs.map((t) => {
        const selected = t.value === value;
        return (
          <Pressable
            key={t.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(t.value)}
            style={[styles.tab, selected && { backgroundColor: c.surface }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text numberOfLines={1} style={[selected ? font('semibold') : font('regular'), { color: selected ? c.text : c.textMuted, fontSize: 14 }]}>
                {t.label}
              </Text>
              {t.count !== undefined && (
                <Text style={[font('semibold'), { color: selected ? c.primary : c.textMuted, fontSize: 13 }]}>{t.count}</Text>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function EmptyState({ text, icon = 'file-tray-outline' }: { text: string; icon?: IconName }) {
  const c = useColors();
  return (
    <View style={{ paddingVertical: 36, alignItems: 'center', gap: spacing.md }}>
      <Ionicons name={icon} size={34} color={c.textMuted} />
      <AppText muted style={{ textAlign: 'center', maxWidth: 260 }}>
        {text}
      </AppText>
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm }}>
      <AppText variant="subtitle">{children}</AppText>
      {right}
    </View>
  );
}

function Notice({ children, kind }: { children: ReactNode; kind: 'error' | 'success' }) {
  const c = useColors();
  if (!children) return null;
  const color = kind === 'error' ? c.danger : c.success;
  return (
    <View style={[styles.notice, { backgroundColor: c.surface }]}>
      <Ionicons name={kind === 'error' ? 'alert-circle' : 'checkmark-circle'} size={18} color={color} />
      <Text style={[font('medium'), { color, flex: 1, fontSize: 14 }]}>{children}</Text>
    </View>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <Notice kind="error">{children}</Notice>;
}

export function SuccessText({ children }: { children: ReactNode }) {
  return <Notice kind="success">{children}</Notice>;
}

/** Simge + metin satırı (tarih, adres, oda gibi küçük bilgiler için). */
export function Meta({ icon, children }: { icon: IconName; children: ReactNode }) {
  const t = useTextColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Ionicons name={icon} size={14} color={t.muted} />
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
  title: { fontSize: 30, letterSpacing: -0.4, ...font('semibold') },
  subtitle: { fontSize: 17, ...font('semibold') },
  body: { fontSize: 15, lineHeight: 21, ...font('regular') },
  caption: { fontSize: 13, ...font('regular') },
  label: { fontSize: 13, ...font('medium') },
  rowTitle: { fontSize: 16, ...font('semibold') },
  pageTitle: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, paddingBottom: spacing.xs },
  pageSubtitle: { fontSize: 15, marginTop: 2, ...font('regular') },
  button: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonSmall: { minHeight: 40, paddingHorizontal: 14, borderRadius: 12 },
  buttonText: { fontSize: 16, ...font('semibold') },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  // outline*: tarayıcıdaki odak çerçevesini kapatır (telefonda etkisiz)
  input: { flex: 1, minHeight: 50, fontSize: 16, ...font('regular'), outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle,
  card: { borderRadius: radius.xl, padding: spacing.lg, gap: 6 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
  },
  badgeText: { fontSize: 12, ...font('semibold') },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  chipText: { fontSize: 15, ...font('medium') },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: 14, gap: 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40, borderRadius: 11 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  notice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: 14 },
});
