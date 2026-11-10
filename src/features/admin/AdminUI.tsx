// Building blocks for the admin website (laptop browser). One look for every admin page:
// dark sidebar, page header with breadcrumbs and actions, panels, tables, badges.
import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router, usePathname, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from 'react';
import {
  ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, useWindowDimensions, View,
  type DimensionValue,
} from 'react-native';

import { AppText } from '@/components/AppText';
import { Skeleton } from '@/components/Skeleton';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLoader } from '@/lib/useLoader';
import { loadAdminHome } from '@/services/adminService';
import { signOut } from '@/services/authService';
import { colors, fonts, radius, space, type as typeScale } from '@/theme';

type IconName = ComponentProps<typeof Feather>['name'];
// React Native Web also reports keyboard focus to Pressable styles; native types leave it out.
type PressState = { hovered?: boolean; pressed?: boolean; focused?: boolean };
const WIDE = 960; // below this the sidebar becomes a top bar

// Show focus rings only when the keyboard moved focus: RN Web's Pressable reports a mouse click as focus too.
let keyboardFocus = false;
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', () => { keyboardFocus = true; }, true);
  document.addEventListener('pointerdown', () => { keyboardFocus = false; }, true);
}
const ring = (focused?: boolean) => !!focused && keyboardFocus;

/* ---------------------------------------------------------------- shell */

type NavItem = { label: string; href: string; icon: IconName; badge?: 'pending' | 'inbox' | 'reportedPolls' | 'newFeedback' | 'reportedLostFound'; exact?: boolean };
const NAV: { title: string; items: NavItem[] }[] = [
  { title: 'Overview', items: [{ label: 'Dashboard', href: '/admin', icon: 'grid', exact: true }] },
  {
    title: 'Review',
    items: [
      { label: 'Approvals', href: '/admin/queue', icon: 'check-square', badge: 'pending' },
      { label: 'Inbox', href: '/admin/inbox', icon: 'inbox', badge: 'inbox' },
      { label: 'Campus Voice', href: '/admin/voice', icon: 'message-square', badge: 'newFeedback' },
      { label: 'Polls', href: '/admin/polls', icon: 'bar-chart-2', badge: 'reportedPolls' },
      { label: 'Lost & Found', href: '/admin/lost-found', icon: 'search', badge: 'reportedLostFound' },
      { label: 'Find teammates', href: '/admin/teammates', icon: 'user-plus' },
    ],
  },
  {
    title: 'Content',
    items: [
      { label: 'Notices', href: '/admin/notices', icon: 'bell' },
      { label: 'Clubs', href: '/admin/clubs', icon: 'users' },
      { label: 'Places', href: '/admin/places', icon: 'map-pin' },
      { label: 'Ask Me answers', href: '/admin/faqs', icon: 'message-circle' },
    ],
  },
  { title: 'People', items: [{ label: 'Users', href: '/admin/users', icon: 'user' }] },
];

const isActive = (path: string, item: NavItem) =>
  item.exact ? path === item.href : path === item.href || path.startsWith(`${item.href}/`) || path.startsWith(item.href.replace(/s$/, '/'));

export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { width } = useWindowDimensions();
  const { profile } = useAuth();
  const { data: counts, reload } = useLoader(loadAdminHome);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const activeNav = useRef<ComponentRef<typeof Pressable>>(null);
  const wide = width >= WIDE;

  // On a short window (or the phone top bar) the menu scrolls: keep the current page's item in view, after each
  // navigation and once the menu's counts arrive. On web the ref is the DOM node.
  // Block body: an effect must never return a value (React would treat it as a cleanup function).
  const showActiveNav = () => {
    (activeNav.current as unknown as { scrollIntoView?: (o: object) => void } | null)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  };
  // `!!counts`: re-run once when the badges first appear (they push items along), not on every silent refresh,
  // which would yank back a top bar the admin has just scrolled.
  const hasCounts = !!counts;
  useEffect(() => { showActiveNav(); }, [path, wide, hasCounts]);

  // Counts refresh whenever the admin moves to another page (e.g. after approving something).
  useEffect(() => {
    reload();
  }, [path, reload]);

  const nav = NAV.map((group) => (
    <View key={group.title} style={wide ? styles.navGroup : styles.navGroupRow}>
      {wide && <AppText style={styles.navTitle}>{group.title.toUpperCase()}</AppText>}
      {group.items.map((item) => {
        const active = isActive(path, item);
        const badge = item.badge ? counts?.[item.badge] : 0;
        return (
          <Pressable
            key={item.href}
            onPress={() => router.navigate(item.href as Href)}
            accessibilityRole="link"
            accessibilityState={{ selected: active }}
            ref={active ? activeNav : undefined}
            // RN Web only renders aria-* props; RN's types do not list aria-current yet.
            {...({ 'aria-current': active ? 'page' : undefined } as object)}
            accessibilityLabel={`${item.label}${badge ? `, ${badge} waiting` : ''}`}
            style={({ hovered, focused }: PressState) => [styles.navItem, !wide && styles.navItemRow, hovered && !active && styles.navItemHover, active && styles.navItemOn, ring(focused) && styles.focusOnDark]}>
            {active && wide && <View style={styles.navAccent} />}
            <Feather name={item.icon} size={18} color={active ? colors.onPrimary : colors.adminSidebarText} />
            <AppText style={[styles.navLabel, active && styles.navLabelOn]} numberOfLines={1}>{item.label}</AppText>
            {!!badge && <View style={styles.navBadge}><AppText style={styles.navBadgeText}>{badge}</AppText></View>}
          </Pressable>
        );
      })}
    </View>
  ));

  return (
    <View style={[styles.shell, !wide && styles.shellStacked]}>
      <View style={wide ? styles.sidebar : styles.topbar}>
        <View style={[styles.brand, !wide && styles.brandRow]}>
          {/* The mark's navy strokes vanish on the dark sidebar, so it sits on a white tile like the app icon. */}
          <View style={styles.logoTile}>
            <Image source={require('../../../assets/images/logo-mark.png')} style={styles.logo} contentFit="contain" accessible={false} />
          </View>
          <View>
            <AppText style={styles.brandName}>Campus Connect</AppText>
            <AppText style={styles.brandSub}>Admin</AppText>
          </View>
        </View>
        {wide ? (
          <ScrollView style={[styles.navScroll, styles.darkScrollbar]} contentContainerStyle={styles.navList}>{nav}</ScrollView>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.navRow}>{nav}</ScrollView>
        )}
        <View style={wide ? styles.account : styles.accountRow}>
          {wide && (
            <View style={styles.accountWho}>
              <View style={styles.avatar}><AppText style={styles.avatarText}>{(profile?.full_name ?? 'T').trim()[0]?.toUpperCase()}</AppText></View>
              <View style={styles.flex}>
                <AppText style={styles.accountName} numberOfLines={1}>{profile?.full_name ?? 'Campus Connect team'}</AppText>
                <AppText style={styles.brandSub}>Signed in</AppText>
              </View>
            </View>
          )}
          <Pressable
            onPress={() => setConfirmLogout(true)}
            accessibilityRole="button"
            accessibilityLabel="Log out"
            style={({ hovered, focused }: PressState) => [styles.logout, hovered && styles.navItemHover, ring(focused) && styles.focusOnDark]}>
            <Feather name="log-out" size={16} color={colors.adminSidebarText} />
            {wide && <AppText style={styles.navLabel}>Log out</AppText>}
          </Pressable>
        </View>
      </View>
      <View style={styles.main}>{children}</View>
      <AdminConfirmDialog
        visible={confirmLogout}
        title="Log out?"
        message="You will need the team username and password to log in again."
        confirmLabel="Log out"
        destructive
        onCancel={() => setConfirmLogout(false)}
        onConfirm={signOut}
      />
    </View>
  );
}

/* ---------------------------------------------------------------- page */

type Crumb = { label: string; href: string };

export function AdminPage({
  title, description, crumbs, actions, children, refreshing, onRefresh, narrow,
}: {
  title: string;
  description?: string;
  /** Path back up, e.g. [{ label: 'Clubs', href: '/admin/clubs' }]. */
  crumbs?: Crumb[];
  actions?: ReactNode;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Forms read better at a narrower width. */
  narrow?: boolean;
}) {
  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.pageBody, narrow && styles.pageNarrow]}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.navy} colors={[colors.navy]} /> : undefined}>
      {crumbs?.length ? (
        <View style={styles.crumbs}>
          {crumbs.map((c) => (
            <View key={c.href} style={styles.crumbItem}>
              <Pressable onPress={() => router.navigate(c.href as Href)} accessibilityRole="link" style={({ hovered }) => hovered && styles.crumbHover}>
                <AppText variant="smallMedium" color={colors.blueText}>{c.label}</AppText>
              </Pressable>
              <Feather name="chevron-right" size={14} color={colors.textFaint} />
            </View>
          ))}
          <AppText variant="small" color={colors.textMuted} numberOfLines={1}>{title}</AppText>
        </View>
      ) : null}
      <View style={styles.pageHead}>
        <View style={styles.pageText}>
          <AppText style={styles.pageTitle} accessibilityRole="header">{title}</AppText>
          {!!description && <AppText style={styles.pageDesc}>{description}</AppText>}
        </View>
        {actions && <View style={styles.pageActions}>{actions}</View>}
      </View>
      {children}
    </ScrollView>
  );
}

/* ---------------------------------------------------------------- panels and stats */

export function Panel({
  title, description, actions, children, flush,
}: { title?: string; description?: string; actions?: ReactNode; children: ReactNode; flush?: boolean }) {
  return (
    <View style={styles.panel}>
      {(title || actions) && (
        <View style={styles.panelHead}>
          <View style={styles.flex}>
            {!!title && <AppText style={styles.panelTitle}>{title}</AppText>}
            {!!description && <AppText style={styles.muted}>{description}</AppText>}
          </View>
          {actions}
        </View>
      )}
      <View style={flush ? undefined : styles.panelBody}>{children}</View>
    </View>
  );
}

export function StatCard({
  label, value, hint, icon, tone = 'neutral', onPress,
}: { label: string; value: number | string | undefined; hint?: string; icon: IconName; tone?: Tone; onPress?: () => void }) {
  const t = TONES[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'link' : undefined}
      accessibilityLabel={`${label}: ${value ?? 'loading'}`}
      style={({ hovered, focused }: PressState) => [styles.stat, hovered && onPress && styles.statHover, ring(focused) && styles.focus]}>
      <View style={styles.statTop}>
        <AppText style={styles.statLabel}>{label}</AppText>
        <View style={[styles.statIcon, { backgroundColor: t.bg }]}><Feather name={icon} size={16} color={t.fg} /></View>
      </View>
      {value === undefined ? <Skeleton width={60} height={30} /> : <AppText style={styles.statValue}>{value}</AppText>}
      {!!hint && <AppText style={styles.muted}>{hint}</AppText>}
    </Pressable>
  );
}

/** Lays out StatCards (or any children) in equal columns that wrap on smaller screens. */
export function Grid({ children, min = 220 }: { children: ReactNode; min?: number }) {
  const items = (Array.isArray(children) ? children : [children]).filter(Boolean);
  const [width, setWidth] = useState(0);
  // Columns that divide the items evenly (4 cards: 4, 2 x 2 or 1), so no card is left alone on a row.
  const fit = Math.max(1, Math.floor((width + GRID_GAP) / (min + GRID_GAP)));
  let cols = Math.min(fit, items.length);
  while (cols > 1 && items.length % cols) cols--;
  const basis = width ? Math.floor((width - GRID_GAP * (cols - 1)) / cols) : min; // floor: sub-pixel widths would wrap
  return (
    <View style={styles.grid} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {items.map((c, i) => <View key={i} style={{ width: width ? basis : undefined, flexGrow: width ? 0 : 1, flexBasis: width ? undefined : min }}>{c}</View>)}
    </View>
  );
}
const GRID_GAP = space.md - 2;

/* ---------------------------------------------------------------- table */

export type Column = { label: string; flex?: number; width?: DimensionValue; align?: 'left' | 'right' | 'center' };

export function Table({ columns, children, empty }: { columns: Column[]; children: ReactNode; empty?: ReactNode }) {
  const rows = (Array.isArray(children) ? children : [children]).filter(Boolean);
  const head = (
    <View style={styles.thead}>
      {columns.map((c, i) => (
        <View key={i} style={cellStyle(c)}>
          <AppText style={styles.th} numberOfLines={1}>{c.label.toUpperCase()}</AppText>
        </View>
      ))}
    </View>
  );
  // On a narrow window the table keeps a readable width and scrolls sideways instead of squeezing its columns.
  return (
    <View>
      <ScrollView horizontal contentContainerStyle={styles.tableScroll}>
        <View style={styles.tableInner}>{head}{rows}</View>
      </ScrollView>
      {!rows.length && <View style={styles.tableEmpty}>{empty}</View>}
    </View>
  );
}

export function Row({ children, onPress, accessibilityLabel }: { children: ReactNode; onPress?: () => void; accessibilityLabel?: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={({ hovered, focused }: PressState) => [styles.tr, hovered && styles.trHover, ring(focused) && styles.focusInset]}>
      {children}
    </Pressable>
  );
}

/** One table cell. Pass the same flex/width/align as its column. */
export function Cell({ children, ...c }: Column & { children?: ReactNode; label?: string }) {
  return <View style={cellStyle(c)}>{typeof children === 'string' ? <AppText variant="small">{children}</AppText> : children}</View>;
}

const cellStyle = (c: Omit<Column, 'label'>) => [
  styles.cell,
  c.width !== undefined ? { width: c.width } : { flex: c.flex ?? 1 },
  c.align === 'right' && styles.right,
  c.align === 'center' && styles.center,
];

/* ---------------------------------------------------------------- small parts */

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
const TONES: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: colors.surfaceMuted, fg: colors.textMuted },
  info: { bg: colors.blueTint, fg: colors.blueText },
  success: { bg: colors.successTint, fg: colors.successText },
  warning: { bg: colors.warningTint, fg: colors.warningText },
  danger: { bg: colors.dangerTint, fg: colors.danger },
};

export function Badge({ label, tone = 'neutral', dot }: { label: string; tone?: Tone; dot?: boolean }) {
  const t = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      {dot && <View style={[styles.badgeDot, { backgroundColor: t.fg }]} />}
      <AppText style={[styles.badgeText, { color: t.fg }]} numberOfLines={1}>{label}</AppText>
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'dangerSolid' | 'ghost';
const BTN: Record<ButtonVariant, { bg: string; hover: string; fg: string; border?: string }> = {
  primary: { bg: colors.navy, hover: colors.navyPressed, fg: colors.onPrimary },
  secondary: { bg: colors.surface, hover: colors.surfaceMuted, fg: colors.text, border: colors.borderStrong },
  danger: { bg: colors.surface, hover: colors.dangerTint, fg: colors.danger, border: colors.borderStrong },
  dangerSolid: { bg: colors.danger, hover: colors.dangerPressed, fg: colors.onPrimary },
  ghost: { bg: 'transparent', hover: colors.surfaceMuted, fg: colors.textMuted },
};

/** Compact button sized for a laptop (36 px tall), unlike the phone app's 48 px buttons. */
export function AdminButton({
  label, icon, onPress, variant = 'secondary', loading, disabled, iconOnly,
}: { label: string; icon?: IconName; onPress: () => void; variant?: ButtonVariant; loading?: boolean; disabled?: boolean; iconOnly?: boolean }) {
  const v = BTN[variant];
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={({ hovered, pressed, focused }: PressState) => [
        styles.btn,
        iconOnly && styles.btnIcon,
        { backgroundColor: hovered || pressed ? v.hover : v.bg, borderColor: v.border ?? 'transparent' },
        ring(focused) && styles.focus,
        off && styles.off,
      ]}>
      {loading ? <ActivityIndicator size="small" color={v.fg} /> : icon ? <Feather name={icon} size={15} color={v.fg} /> : null}
      {!iconOnly && <AppText style={[styles.btnText, { color: v.fg }]}>{label}</AppText>}
    </Pressable>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.search, focused && styles.searchFocused]}>
      <Feather name="search" size={15} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        accessibilityLabel={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.searchInput}
      />
      {!!value && (
        <Pressable onPress={() => onChange('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8}>
          <Feather name="x" size={15} color={colors.textMuted} />
        </Pressable>
      )}
    </View>
  );
}

export function Tabs<K extends string>({
  items, value, onChange, wrap,
}: { items: { key: K; label: string; count?: number }[]; value: K; onChange: (k: K) => void; /** Many tabs: wrap onto more lines instead of running off the edge. */ wrap?: boolean }) {
  return (
    <View style={[styles.tabs, wrap && styles.tabsWrap]} accessibilityRole="tablist">
      {items.map((t) => {
        const on = t.key === value;
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            style={({ hovered, focused }: PressState) => [styles.tab, on && styles.tabOn, hovered && !on && styles.tabHover, ring(focused) && styles.focus]}>
            <AppText style={[styles.tabText, on && styles.tabTextOn]}>{t.label}</AppText>
            {t.count !== undefined && <AppText style={[styles.tabCount, on && styles.tabTextOn]}>{t.count}</AppText>}
          </Pressable>
        );
      })}
    </View>
  );
}

/** A row above a table: search on the left, filters or buttons on the right. */
export function Toolbar({ children }: { children: ReactNode }) {
  return <View style={styles.toolbar}>{children}</View>;
}

export function EmptyState({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Feather name={icon} size={20} color={colors.navy} /></View>
      <AppText style={styles.emptyTitle}>{title}</AppText>
      {!!text && <AppText style={[styles.muted, styles.emptyText]}>{text}</AppText>}
      {action}
    </View>
  );
}

export function LoadingRows({ count = 4 }: { count?: number }) {
  return (
    <View style={styles.loading}>
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} height={18} width={`${90 - i * 12}%`} />)}
    </View>
  );
}

type ConfirmProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** Optional text box, e.g. a short reason when rejecting. */
  input?: { placeholder: string; value: string; onChange: (v: string) => void };
};

/** The admin's confirmation dialog: same props as the app's ConfirmDialog, laid out for a laptop
 *  (compact buttons side by side, confirm on the right). The phone app keeps its own dialog. */
export function AdminConfirmDialog({ visible, title, message, confirmLabel, cancelLabel = 'Cancel', destructive, busy, onConfirm, onCancel, input }: ConfirmProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.dialogScrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel={cancelLabel} focusable={false} />
        <View style={styles.dialog} accessibilityViewIsModal>
          <AppText style={styles.dialogTitle} accessibilityRole="header">{title}</AppText>
          <AppText style={styles.dialogText}>{message}</AppText>
          {input && (
            <TextInput
              value={input.value}
              onChangeText={input.onChange}
              placeholder={input.placeholder}
              placeholderTextColor={colors.textFaint}
              accessibilityLabel={input.placeholder}
              multiline
              maxLength={300}
              style={styles.dialogInput}
            />
          )}
          <View style={styles.dialogActions}>
            <AdminButton label={cancelLabel} onPress={onCancel} disabled={busy} />
            <AdminButton variant={destructive ? 'dangerSolid' : 'primary'} label={confirmLabel} onPress={onConfirm} loading={busy} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Form layout for detail pages: section title and help on the left, fields on the right (stacks when narrow). */
export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const { width } = useWindowDimensions();
  const side = width >= 1100;
  return (
    <View style={[styles.formSection, side && styles.formSectionSide]}>
      <View style={side ? styles.formAside : undefined}>
        <AppText style={styles.panelTitle}>{title}</AppText>
        {!!description && <AppText style={styles.muted}>{description}</AppText>}
      </View>
      <View style={[styles.formFields, side && styles.flex]}>{children}</View>
    </View>
  );
}

/** Sticky-feeling bar at the end of a form with its main actions. */
export function FormActions({ children }: { children: ReactNode }) {
  return <View style={styles.formActions}>{children}</View>;
}

/* ---------------------------------------------------------------- styles */

const styles = StyleSheet.create({
  flex: { flex: 1 },
  right: { alignItems: 'flex-end' },
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  off: { opacity: 0.5 },
  // Supporting text: General Sans Regular is too light at small sizes, so it uses Medium (as the website does).
  muted: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.textMuted },
  focus: { outlineWidth: 2, outlineStyle: 'solid', outlineColor: colors.blueText, outlineOffset: 2 } as object,
  focusInset: { outlineWidth: 2, outlineStyle: 'solid', outlineColor: colors.blueText, outlineOffset: -2 } as object,
  focusOnDark: { outlineWidth: 2, outlineStyle: 'solid', outlineColor: colors.blue, outlineOffset: -2 } as object,

  shell: { flex: 1, flexDirection: 'row', backgroundColor: colors.adminCanvas },
  shellStacked: { flexDirection: 'column' },
  sidebar: { width: 256, backgroundColor: colors.adminSidebar, paddingTop: space.lg, paddingBottom: space.md - 4 },
  topbar: { backgroundColor: colors.adminSidebar, paddingTop: space.sm + 2, gap: space.xs },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 4, paddingHorizontal: space.md + 2, paddingBottom: space.lg - 2 },
  brandRow: { paddingBottom: space.xs + 2 },
  logoTile: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  logo: { width: 25, height: 30 },
  brandName: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20, letterSpacing: -0.2, color: colors.onPrimary },
  brandSub: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: '#9FB2C6' },
  navScroll: { flex: 1 },
  // A thin, dark scrollbar instead of the browser's light one when the menu is taller than the window.
  darkScrollbar: { scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.18) transparent' } as object,
  navList: { paddingHorizontal: space.sm + 2, paddingBottom: space.sm, gap: space.lg - 4 },
  navRow: { paddingHorizontal: space.sm + 2, paddingBottom: space.sm, gap: space.xs },
  navGroup: { gap: 2 },
  navGroupRow: { flexDirection: 'row', gap: 2 },
  navTitle: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 0.9, color: '#8195AA', paddingHorizontal: space.sm + 4, marginBottom: 6 },
  navItem: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 4, minHeight: 40, paddingHorizontal: space.sm + 4, borderRadius: radius.sm, overflow: 'hidden' },
  navItemRow: { minHeight: 36 },
  navItemOn: { backgroundColor: 'rgba(255,255,255,0.10)' },
  navItemHover: { backgroundColor: 'rgba(255,255,255,0.05)' },
  navAccent: { position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, borderRadius: 2, backgroundColor: colors.blue },
  navLabel: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 18, color: colors.adminSidebarText },
  navLabelOn: { color: colors.onPrimary },
  navBadge: { marginLeft: 'auto', minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blue },
  navBadgeText: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: colors.onPrimary },
  account: { gap: space.xs + 2, paddingTop: space.md - 4, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', marginHorizontal: space.sm + 2 },
  accountRow: { position: 'absolute', top: space.sm + 2, right: space.sm + 2 },
  accountWho: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, paddingHorizontal: space.sm - 2, paddingVertical: space.xs },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.adminSidebarActive },
  avatarText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onPrimary },
  accountName: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: colors.onPrimary },
  logout: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 4, minHeight: 38, paddingHorizontal: space.sm + 4, borderRadius: radius.sm },
  main: { flex: 1, minWidth: 0 },

  page: { flex: 1 },
  pageBody: { width: '100%', maxWidth: 1160, alignSelf: 'center', paddingHorizontal: space.lg + 8, paddingTop: space.lg + 4, paddingBottom: space.xxl, gap: space.lg - 4 },
  pageNarrow: { maxWidth: 1000 },
  crumbs: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: -space.sm },
  crumbItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  crumbHover: { opacity: 0.75 },
  pageHead: { flexDirection: 'row', alignItems: 'flex-end', gap: space.md, flexWrap: 'wrap' },
  // A real basis (not flex: 1) so on a phone the actions wrap below instead of squeezing the title.
  pageText: { flexGrow: 1, flexShrink: 1, flexBasis: 260 },
  pageTitle: { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 32, letterSpacing: -0.6, color: colors.text },
  pageDesc: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.textMuted, marginTop: 2 },
  pageActions: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },

  panel: { borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg - 4, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  panelTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.text },
  panelBody: { padding: space.lg - 4, gap: space.md - 2 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md - 2 },
  stat: { gap: space.xs + 2, paddingHorizontal: space.lg - 4, paddingVertical: space.md + 2, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  statHover: { borderColor: colors.borderStrong, backgroundColor: colors.rowHover },
  statTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statLabel: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.text },
  statIcon: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 36, letterSpacing: -0.8, color: colors.text, marginTop: 2 },

  thead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg - 4, minHeight: 38, backgroundColor: colors.rowHover, borderBottomWidth: 1, borderBottomColor: colors.border },
  th: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6, color: colors.textMuted },
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg - 4, minHeight: 56, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  trHover: { backgroundColor: colors.rowHover },
  cell: { paddingRight: space.md - 4, justifyContent: 'center', minWidth: 0 },
  tableEmpty: { padding: space.lg },
  // width 100%: without it the scroll content grows to the text's one-line width and nothing wraps or truncates.
  tableScroll: { flexGrow: 1, width: '100%', minWidth: 720 },
  tableInner: { flex: 1, minWidth: 0 }, // shrink to the container (RN Web views default to flexShrink 0)

  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },

  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 36, paddingHorizontal: space.md - 2, borderRadius: radius.sm, borderWidth: 1 },
  btnIcon: { width: 36, paddingHorizontal: 0 },
  btnText: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 18 },

  search: { flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 36, minWidth: 240, flexGrow: 1, flexShrink: 1, maxWidth: 420, paddingHorizontal: space.sm + 4, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  searchFocused: { borderColor: colors.blue, outlineWidth: 2, outlineStyle: 'solid', outlineColor: 'rgba(0,150,255,0.18)', outlineOffset: 0 } as object,
  searchInput: { flex: 1, ...typeScale.small, color: colors.text, paddingVertical: 0, outlineStyle: 'none' } as object,
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, flexWrap: 'wrap' },
  tabs: { flexDirection: 'row', gap: 2, padding: 3, borderRadius: radius.sm + 2, backgroundColor: colors.surfaceMuted, alignSelf: 'flex-start' },
  tabsWrap: { flexWrap: 'wrap', flexShrink: 1 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: space.sm + 4, borderRadius: radius.sm },
  tabOn: { backgroundColor: colors.surface, shadowColor: colors.text, shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  tabHover: { backgroundColor: colors.border },
  tabText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: colors.textMuted },
  tabTextOn: { color: colors.text },
  tabCount: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: colors.textFaint },

  empty: { alignItems: 'center', gap: space.xs + 2, paddingVertical: space.xxl - 4, paddingHorizontal: space.lg },
  emptyIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueTint, marginBottom: space.sm },
  emptyTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.text },
  emptyText: { textAlign: 'center', maxWidth: 380 },
  loading: { gap: space.md, padding: space.lg - 4 },

  formSection: { gap: space.md, paddingVertical: space.lg - 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  formSectionSide: { flexDirection: 'row', gap: space.xl },
  formAside: { width: 260, gap: 4 },
  formFields: { gap: space.md },
  formActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm, paddingTop: space.md },

  dialogScrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.md, backgroundColor: colors.scrim },
  dialog: { width: '100%', maxWidth: 420, gap: space.sm, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, shadowColor: '#0B1F33', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
  dialogTitle: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.3, color: colors.text },
  dialogText: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 21, color: colors.textMuted },
  dialogInput: { ...typeScale.small, color: colors.text, minHeight: 84, textAlignVertical: 'top', marginTop: space.xs, padding: space.sm + 4, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm, marginTop: space.md - 4 },
});
