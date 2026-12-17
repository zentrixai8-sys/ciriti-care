/**
 * Resolves the backend API base URL from VITE_API_URL.
 * When accessed from another device on the LAN (e.g. mobile via 192.168.x.x),
 * rewrites a localhost/127.0.0.1 VITE_API_URL to use the current page's hostname
 * so mobile browsers can reach the local backend instead of their own loopback.
 */
export function getApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
  if (
    raw &&
    typeof window !== 'undefined' &&
    window.location.hostname &&
    !['localhost', '127.0.0.1'].includes(window.location.hostname)
  ) {
    return raw.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)(:\d+)?$/i, `$1${window.location.hostname}$3`);
  }
  return raw;
}
