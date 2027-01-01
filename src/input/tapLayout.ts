// Silsila — one-handed Tap layout data (Worker 2, src/input)
// Data for Worker 1 to render; order consistent with KEY_TO_SOUND and
// TAP_PADS. Single-thumb play: most-used pad nearest the thumb rest,
// harmonium low->high away from the thumb so pitch direction is felt.

import type { Role, Sound } from "./types.ts";
import { KEY_TO_SOUND } from "./tapInput.ts";

export interface TapPadLayout {
  sound: Sound;
  role: Role;
  /** 0 = nearest thumb rest / easiest reach. */
  reachOrder: number;
  /** Keyboard equivalent, consistent with KEY_TO_SOUND. */
  key: string;
  label: { en: string; romanUrdu: string };
}

const LABELS: Record<Sound, { en: string; romanUrdu: string }> = {
  Dha: { en: "Dha — deep stroke", romanUrdu: "Dha — gehri thaap" },
  Ge: { en: "Ge — bass bend", romanUrdu: "Ge — baayein ki goonj" },
  Na: { en: "Na — bright edge", romanUrdu: "Na — kinare ki awaaz" },
  Sa: { en: "Sa — home note", romanUrdu: "Sa — bunyadi sur" },
  Re: { en: "Re", romanUrdu: "Re" },
  Ga: { en: "Ga", romanUrdu: "Ga" },
  Pa: { en: "Pa — open fifth", romanUrdu: "Pa — khula sur" },
  taali: { en: "Taali — clap", romanUrdu: "Taali — haath ki thaap" },
};

const ROLE_OF: Record<Sound, Role> = {
  Dha: "dholak", Ge: "dholak", Na: "dholak",
  Sa: "harmonium", Re: "harmonium", Ga: "harmonium", Pa: "harmonium",
  taali: "taali",
};

function keyFor(sound: Sound): string {
  for (const [key, mapped] of Object.entries(KEY_TO_SOUND))
    if (mapped === sound) return key === " " ? "space" : key;
  return "";
}

function layout(order: Sound[]): TapPadLayout[] {
  return order.map((sound, reachOrder) => ({
    sound,
    role: ROLE_OF[sound],
    reachOrder,
    key: keyFor(sound),
    label: LABELS[sound],
  }));
}

/**
 * Right-thumb layout: Dha (most-used) at thumb rest, Ge/Na either side,
 * harmonium Sa->Pa rising away, taali largest target at the edge.
 * Left-thumb is the mirror: same reach order, Worker 1 mirrors columns.
 */
export const ONE_HANDED_TAP_LAYOUT: Readonly<
  Record<"right-thumb" | "left-thumb", TapPadLayout[]>
> = {
  "right-thumb": layout(["Dha", "Na", "Ge", "Sa", "Re", "Ga", "Pa", "taali"]),
  "left-thumb": layout(["Dha", "Ge", "Na", "Sa", "Re", "Ga", "Pa", "taali"]),
};
