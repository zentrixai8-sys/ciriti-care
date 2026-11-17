// Keep API and notification requests consistent when the saved login is no longer valid.
export const ERP_SESSION_EXPIRED = 'criticare:session-expired';
export function reportExpiredSession(status: number, token?: string) {
  if (status !== 401 || !token || typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ERP_SESSION_EXPIRED, { detail: { token } }));
}
