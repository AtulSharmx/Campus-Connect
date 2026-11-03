import { Platform } from 'react-native';

// Dev only: open the web build once with ?phone=1 to use the student app in a browser (no phone
// needed). It is remembered for that browser tab. Release builds and the admin website ignore it.
function phonePreview(): boolean {
  if (!__DEV__ || Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try {
    if (window.location.search.includes('phone=1')) window.sessionStorage.setItem('cc.phonePreview', '1');
    if (window.location.search.includes('phone=0')) window.sessionStorage.removeItem('cc.phonePreview');
    return window.sessionStorage.getItem('cc.phonePreview') === '1';
  } catch {
    return window.location.search.includes('phone=1');
  }
}

/** True on the admin website; false in the phone app and in the dev phone preview. */
export const IS_ADMIN_WEB = Platform.OS === 'web' && !phonePreview();
