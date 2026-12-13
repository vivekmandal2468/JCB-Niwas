"use client";

import { useEffect } from "react";
import { SOUND_STORAGE_KEY, syncSoundEngine, unlockSound } from "@/lib/sound";

/**
 * Initializes Cuelume audio preferences globally and unlocks Web Audio
 * cleanly on the user's first interaction when sound is enabled.
 */
export function SoundProvider() {
  useEffect(() => {
    syncSoundEngine();

    let unlocked = false;
    function handleFirstGesture() {
      if (unlocked) return;
      unlocked = true;
      void unlockSound();
      window.removeEventListener("pointerdown", handleFirstGesture);
      window.removeEventListener("keydown", handleFirstGesture);
    }

    function handleStorage(e) {
      if (e.key === SOUND_STORAGE_KEY) {
        syncSoundEngine();
      }
    }

    window.addEventListener("pointerdown", handleFirstGesture, {
      once: true,
      passive: true,
    });
    window.addEventListener("keydown", handleFirstGesture, {
      once: true,
      passive: true,
    });
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("pointerdown", handleFirstGesture);
      window.removeEventListener("keydown", handleFirstGesture);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return null;
}
