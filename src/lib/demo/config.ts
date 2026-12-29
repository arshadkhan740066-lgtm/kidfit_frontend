export const DEMO_MODE_ENV = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

export const DEMO_SESSION_KEY = 'kidfit_demo_session';
export const DEMO_STORE_KEY = 'kidfit_demo_store_v1';

/**
 * True when NEXT_PUBLIC_DEMO_MODE=true (e.g., Vercel client demo deployment)
 * OR when the user explicitly entered the demo session from the login screen.
 */
export function isDemoMode(): boolean {
  if (DEMO_MODE_ENV) return true;
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(DEMO_SESSION_KEY) === 'true';
}

export function setDemoSessionActive(active: boolean): void {
  if (typeof window === 'undefined') return;
  if (active) {
    localStorage.setItem(DEMO_SESSION_KEY, 'true');
  } else {
    localStorage.removeItem(DEMO_SESSION_KEY);
  }
}
