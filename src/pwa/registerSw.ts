/**
 * Register the offline PWA service worker in production builds so surveyors
 * can continue calculating and printing onboard vessels without internet access.
 */
export function registerOfflineServiceWorker(): void {
  if (!import.meta.env.PROD || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  window.addEventListener('load', () => {
    const swUrl = `${import.meta.env.BASE_URL}sw.js`;
    navigator.serviceWorker.register(swUrl).catch(() => {
      // Ignore registration failure in restricted environments (e.g. file://)
    });
  });
}
