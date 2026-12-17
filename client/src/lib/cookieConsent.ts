export type ConsentChoice = 'granted' | 'denied';

const STORAGE_KEY = 'cmc_cookie_consent';
const CHANGE_EVENT = 'cmc-cookie-consent-change';
const OPEN_EVENT = 'cmc-cookie-consent-open';

export function getConsent(): ConsentChoice | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export function setConsent(choice: ConsentChoice) {
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage unavailable; the choice only applies to this page load
  }
  window.gtag?.('consent', 'update', { analytics_storage: choice });
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function onConsentChange(handler: () => void) {
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenCookieSettings(handler: () => void) {
  window.addEventListener(OPEN_EVENT, handler);
  return () => window.removeEventListener(OPEN_EVENT, handler);
}
