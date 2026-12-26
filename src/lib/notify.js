const TOAST_EVENT = "jcb:toast";
const REFRESH_ALERTS_EVENT = "jcb:refresh-alerts";

/**
 * Dispatches a global Motion Brew ToastStack notification from any client component.
 */
export function notifyToast(toast) {
  if (typeof window === "undefined" || !toast?.title) return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: toast }));
}

/**
 * Triggers the global alert & bell digest to refresh (after confirming, editing room, or posting announcements).
 */
export function refreshHostelAlerts() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(REFRESH_ALERTS_EVENT));
}

export { REFRESH_ALERTS_EVENT, TOAST_EVENT };
