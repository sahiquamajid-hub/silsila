// Silsila — haptic cue data (Worker 2, src/audio)
// Optional vibration patterns as data hooks; Worker 1 triggers them.
// Subtle, mehfil not arcade. Respects reduced-motion/no-haptics flag:
// when disabled, every pattern is empty.

export interface HapticSettings {
  enabled: boolean;
  reducedMotion: boolean;
}

/** Vibration pattern in ms (navigator.vibrate shape), or [] for none. */
export function hapticPattern(
  cue: "sam" | "khali" | "tihai-landing" | "layer-complete",
  settings: HapticSettings,
): number[] {
  if (!settings.enabled || settings.reducedMotion) return [];
  switch (cue) {
    case "sam":
      return [18];
    case "khali":
      return [8];
    case "tihai-landing":
      return [25, 60, 35];
    case "layer-complete":
      return [15, 50, 15];
  }
}
