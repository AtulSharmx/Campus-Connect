// Web (admin site): the browser's localStorage, which is what Supabase uses on the web by default.
// Wrapped in try/catch because some private-browsing modes block storage.
export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Storage blocked: the session lasts until the tab closes.
    }
  },
  async removeItem(key: string): Promise<void> {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Nothing stored.
    }
  },
};
