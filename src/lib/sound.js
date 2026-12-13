import { play, setEnabled, setTheme, setVolume, unlock } from "cuelume";

export const SOUND_STORAGE_KEY = "jcb-sound";
export const SOUND_EVENT = "jcb-sound-change";
const DEFAULT_VOLUME = 0.55;

/**
 * Sound is ON by default unless explicitly saved as "off" in localStorage.
 */
export function isSoundEnabled() {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export const SOUND_THEME = "bubble";

export function syncSoundEngine() {
  if (typeof window === "undefined") return;
  const enabled = isSoundEnabled();
  setTheme(SOUND_THEME);
  setVolume(DEFAULT_VOLUME);
  setEnabled(enabled);
}

export async function unlockSound() {
  if (typeof window === "undefined" || !isSoundEnabled()) return false;
  syncSoundEngine();
  try {
    return await unlock();
  } catch {
    return false;
  }
}

/**
 * Persists user preference ("on" | "off") and updates Cuelume immediately.
 * When turning sound ON inside a user gesture, unlocks Web Audio & plays a crisp confirmation.
 */
export async function setSoundPreference(nextEnabled) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, nextEnabled ? "on" : "off");
  } catch {
    // Ignore storage quota / private-browsing blocks
  }

  setTheme(SOUND_THEME);
  setVolume(DEFAULT_VOLUME);
  setEnabled(nextEnabled);
  window.dispatchEvent(
    new CustomEvent(SOUND_EVENT, { detail: { enabled: nextEnabled } }),
  );

  if (nextEnabled) {
    try {
      const ready = await unlock();
      if (ready) {
        play("toggle", { direction: "forward", emphasis: "subtle" });
      }
    } catch {
      // Ignore Web Audio autoplay blocks
    }
  }
}

/**
 * Plays a curated Cuelume interaction cue only when sound is enabled.
 */
export function playCue(name, options) {
  if (typeof window === "undefined" || !isSoundEnabled()) return;
  try {
    play(name, options);
  } catch {
    // Never let audio playback throw in UI handlers
  }
}
