import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AppState, Linking, Platform } from 'react-native';

import { supabase } from '@/lib/supabase';
import { secureStorage } from '@/lib/secureStorage';

const TOKEN_KEY = 'cc.push.token';
let activeUser: string | null = null;
let registration = Promise.resolve();
// Expo Go removed remote push; addPushTokenListener throws synchronously on Android there.
export const canUsePhonePush = Platform.OS !== 'web' && !isRunningInExpoGo();

if (canUsePhonePush) Notifications.setNotificationHandler({
  handleNotification: async n => {
    const show = !!activeUser && n.request.content.data?.userId === activeUser;
    return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
  },
});

export function setPushUser(userId: string | null) { activeUser = userId; }

/** Request only notification permission, only after authentication/profile setup. */
export async function enablePhonePush(userId: string, askPermission: boolean): Promise<'enabled' | 'denied' | 'unavailable'> {
  if (!canUsePhonePush || activeUser !== userId) return 'unavailable';
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('campus-updates', {
      name: 'Campus updates',
      // SDK 58 exports this enum through export *; eslint's namespace resolver misses it.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default', vibrationPattern: [0, 200],
    });
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain && askPermission) permission = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: true, allowSound: true } });
    if (!permission.granted) return 'denied';
    const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId) return 'unavailable';
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    if (activeUser !== userId) return 'unavailable';
    let registered = false;
    registration = registration.catch(() => undefined).then(async () => {
      if (activeUser !== userId) return;
      const { error } = await supabase.rpc('register_push_device', { p_token: token, p_platform: Platform.OS === 'ios' ? 'ios' : 'android' });
      if (!error && activeUser === userId) { await secureStorage.setItem(TOKEN_KEY, token); registered = true; }
    });
    await registration;
    return registered ? 'enabled' : 'unavailable';
  } catch { return 'unavailable'; }
}

export async function disablePhonePush(): Promise<void> {
  if (!canUsePhonePush) return;
  activeUser = null;
  await registration.catch(() => undefined);
  const token = await secureStorage.getItem(TOKEN_KEY);
  if (token) await supabase.rpc('unregister_push_device', { p_token: token });
  await Notifications.dismissAllNotificationsAsync().catch(() => undefined);
}

export async function phonePushSettings(userId: string): Promise<string> {
  const status = await enablePhonePush(userId, true);
  if (status === 'denied') { await Linking.openSettings(); return 'Allow notifications in your phone settings.'; }
  return status === 'enabled' ? 'Phone notifications enabled.' : 'Phone notifications need the configured, latest app build. Please try again later.';
}

/** Only known, authenticated destinations. Never navigate to arbitrary remote URLs. */
export function pushDestination(data: Record<string, unknown>, userId: string | null): string | null {
  if (!userId || data.userId !== userId || typeof data.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(data.id)) return null;
  return data.kind === 'notice' ? `/notice/${data.id}` : data.kind === 'teammates' ? `/teammates/${data.id}` : null;
}

export function watchPhonePush(userId: string, onOpen: (data: Record<string, unknown>) => void) {
  if (!canUsePhonePush) return () => undefined;
  const listener = Notifications.addNotificationResponseReceivedListener(response => onOpen(response.notification.request.content.data ?? {}));
  const tokenListener = Notifications.addPushTokenListener(() => { void enablePhonePush(userId, false); });
  const appListener = AppState.addEventListener('change', state => { if (state === 'active') void enablePhonePush(userId, false); });
  void Notifications.getLastNotificationResponseAsync().then(response => {
    if (activeUser === userId && response) {
      onOpen(response.notification.request.content.data ?? {});
      void Notifications.clearLastNotificationResponseAsync();
    }
  }).catch(() => undefined);
  return () => { listener.remove(); tokenListener.remove(); appListener.remove(); };
}
