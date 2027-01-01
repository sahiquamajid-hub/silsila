// Silsila — failure-recovery state data (Worker 2, src/audio)
// Every failure lands softly: bilingual, respectful, no blame, recorded
// layer and elder line never lost, one next action, Tap path where
// relevant. Data hooks only; Worker 1 renders.

export type RecoveryStateId =
  | "playing"
  | "camera-denied"
  | "camera-busy"
  | "camera-missing"
  | "low-light"
  | "hand-lost"
  | "audio-interrupted"
  | "elder-invalid"
  | "link-complete"
  | "same-player-twice"
  | "tihai-missed";

export interface RecoveryState {
  id: RecoveryStateId;
  whatHappened: { en: string; romanUrdu: string };
  /** What is preserved — a recorded layer/elder line is never lost. */
  preserved: { recordedLayer: boolean; elderLine: boolean; note: { en: string; romanUrdu: string } };
  /** The one next action offered first. */
  nextAction: { id: string; en: string; romanUrdu: string };
  /** Alternative path (Tap etc.), or null when not relevant. */
  alternative: { id: string; en: string; romanUrdu: string } | null;
  /** Max times this prompt may repeat before settling on alternative. */
  maxPrompts: number;
  /** States reachable from here (escapability graph). */
  transitionsTo: RecoveryStateId[];
}

const PRESERVED_ALL = {
  recordedLayer: true,
  elderLine: true,
  note: {
    en: "Everything you recorded is safe",
    romanUrdu: "Aap ki recording mehfooz hai",
  },
} as const;

export const RECOVERY_STATES: Readonly<Record<RecoveryStateId, RecoveryState>> = {
  playing: {
    id: "playing",
    whatHappened: { en: "The mehfil is playing", romanUrdu: "Mehfil chal rahi hai" },
    preserved: PRESERVED_ALL,
    nextAction: { id: "keep-playing", en: "Keep playing", romanUrdu: "Bajatay rahen" },
    alternative: null,
    maxPrompts: 0,
    transitionsTo: [
      "camera-denied", "camera-busy", "camera-missing", "low-light",
      "hand-lost", "audio-interrupted", "elder-invalid", "link-complete",
      "same-player-twice", "tihai-missed",
    ],
  },
  "camera-denied": {
    id: "camera-denied",
    whatHappened: {
      en: "The camera is off, so hand gestures cannot be seen",
      romanUrdu: "Camera band hai, is liye haath ke isharay nazar nahi aa saktay",
    },
    preserved: PRESERVED_ALL,
    nextAction: {
      id: "play-with-tap",
      en: "Play by tapping — the same mehfil, the same taal",
      romanUrdu: "Tap karke bajayen — wahi mehfil, wahi taal",
    },
    alternative: {
      id: "allow-camera",
      en: "Or allow the camera in your browser settings",
      romanUrdu: "Ya browser ki settings mein camera ki ijazat dein",
    },
    maxPrompts: 1,
    transitionsTo: ["playing"],
  },
  "camera-busy": {
    id: "camera-busy",
    whatHappened: {
      en: "Another app is using the camera right now",
      romanUrdu: "Is waqt camera koi aur app istemal kar rahi hai",
    },
    preserved: PRESERVED_ALL,
    nextAction: {
      id: "play-with-tap",
      en: "Play by tapping while the camera is busy",
      romanUrdu: "Jab tak camera masroof hai, tap karke bajayen",
    },
    alternative: {
      id: "retry-camera",
      en: "Try the camera again",
      romanUrdu: "Camera dobara aazmayen",
    },
    maxPrompts: 2,
    transitionsTo: ["playing", "camera-denied"],
  },
  "camera-missing": {
    id: "camera-missing",
    whatHappened: {
      en: "No camera was found on this device",
      romanUrdu: "Is device par camera nahi mila",
    },
    preserved: PRESERVED_ALL,
    nextAction: {
      id: "play-with-tap",
      en: "Play by tapping — nothing is missing from the mehfil",
      romanUrdu: "Tap karke bajayen — mehfil mein kuch kam nahi hoga",
    },
    alternative: null,
    maxPrompts: 1,
    transitionsTo: ["playing"],
  },
  "low-light": {
    id: "low-light",
    whatHappened: {
      en: "The light is low, so hands are hard to see",
      romanUrdu: "Roshni kam hai, is liye haath saaf nazar nahi aa rahay",
    },
    preserved: PRESERVED_ALL,
    nextAction: {
      id: "add-light",
      en: "A little more light will help your hands be seen",
      romanUrdu: "Thodi si roshni aur ho to haath saaf nazar aayenge",
    },
    alternative: {
      id: "play-with-tap",
      en: "Or keep playing by tapping",
      romanUrdu: "Ya tap karke bajatay rahen",
    },
    maxPrompts: 2,
    transitionsTo: ["playing", "hand-lost"],
  },
  "hand-lost": {
    id: "hand-lost",
    whatHappened: {
      en: "Your hand moved out of view for a moment",
      romanUrdu: "Aap ka haath kuch dair ke liye nazar se bahar ho gaya",
    },
    preserved: PRESERVED_ALL,
    nextAction: {
      id: "show-hand",
      en: "Bring your hand back into view — the taal kept your place",
      romanUrdu: "Haath wapas nazar mein layen — taal ne aap ki jagah sambhal rakhi hai",
    },
    alternative: {
      id: "play-with-tap",
      en: "Or continue by tapping",
      romanUrdu: "Ya tap karke jaari rakhen",
    },
    maxPrompts: 3,
    transitionsTo: ["playing", "low-light"],
  },
  "audio-interrupted": {
    id: "audio-interrupted",
    whatHappened: {
      en: "The sound paused while the app was in the background",
      romanUrdu: "App peeche janay par awaaz kuch dair ruki rahi",
    },
    preserved: PRESERVED_ALL,
    nextAction: {
      id: "resume",
      en: "Tap to continue — the mehfil picks up on the next sam",
      romanUrdu: "Jaari rakhnay ke liye tap karen — mehfil aglay sam se shuru hogi",
    },
    alternative: null,
    maxPrompts: 1,
    transitionsTo: ["playing"],
  },
  "elder-invalid": {
    id: "elder-invalid",
    whatHappened: {
      en: "That recording could not be kept — it may be too long or silent",
      romanUrdu: "Yeh recording mehfooz nahi ho saki — shayad zyada lambi ya khamosh thi",
    },
    preserved: PRESERVED_ALL,
    nextAction: {
      id: "record-again",
      en: "Record the line again, up to 15 seconds",
      romanUrdu: "Line dobara record karen, 15 second tak",
    },
    alternative: {
      id: "continue-without-elder",
      en: "Or continue without the voice line — the chain still holds",
      romanUrdu: "Ya awaaz ke baghair aagay barhen — silsila phir bhi qaim hai",
    },
    maxPrompts: 2,
    transitionsTo: ["playing"],
  },
  "link-complete": {
    id: "link-complete",
    whatHappened: {
      en: "This mehfil already has all three layers",
      romanUrdu: "Is mehfil ki teeno tehain mukammal hain",
    },
    preserved: PRESERVED_ALL,
    nextAction: {
      id: "listen-capsule",
      en: "Listen to the finished mehfil",
      romanUrdu: "Mukammal mehfil sunen",
    },
    alternative: {
      id: "start-new-chain",
      en: "Start a new chain for your mohalla",
      romanUrdu: "Apnay mohallay ke liye naya silsila shuru karen",
    },
    maxPrompts: 1,
    transitionsTo: ["playing"],
  },
  "same-player-twice": {
    id: "same-player-twice",
    whatHappened: {
      en: "The chain waits for another pair of hands now",
      romanUrdu: "Silsila ab kisi aur ke haathon ka intezaar kar raha hai",
    },
    preserved: PRESERVED_ALL,
    nextAction: {
      id: "share-link",
      en: "Send the link to family or a friend",
      romanUrdu: "Link ghar walon ya kisi dost ko bhejen",
    },
    alternative: {
      id: "listen-so-far",
      en: "Listen to the chain so far",
      romanUrdu: "Ab tak ka silsila sunen",
    },
    maxPrompts: 1,
    transitionsTo: ["playing", "link-complete"],
  },
  "tihai-missed": {
    id: "tihai-missed",
    whatHappened: {
      en: "The tihai did not land on sam this time",
      romanUrdu: "Is martaba tihai sam par nahi aayi",
    },
    preserved: PRESERVED_ALL,
    nextAction: {
      id: "try-tihai-again",
      en: "Try the tihai again — your layer is safe either way",
      romanUrdu: "Tihai dobara aazmayen — aap ki teh har surat mehfooz hai",
    },
    alternative: {
      id: "finish-without-tihai",
      en: "Or finish here and share the chain",
      romanUrdu: "Ya yahin mukammal karke silsila share karen",
    },
    maxPrompts: 3,
    transitionsTo: ["playing"],
  },
};

/** Bounded prompt tracker: after maxPrompts, settle on the alternative. */
export class RecoveryPromptBudget {
  private counts = new Map<RecoveryStateId, number>();

  /** True if the prompt may show again; false = settle on alternative. */
  mayPrompt(id: RecoveryStateId): boolean {
    const state = RECOVERY_STATES[id];
    const used = this.counts.get(id) ?? 0;
    if (used >= state.maxPrompts) return false;
    this.counts.set(id, used + 1);
    return true;
  }

  reset(id?: RecoveryStateId): void {
    if (id) this.counts.delete(id);
    else this.counts.clear();
  }
}

/** Words that must never appear in recovery copy (no arcade, no blame). */
export const BANNED_COPY_WORDS: readonly string[] = [
  "fail", "failed", "failure", "error", "wrong", "invalid", "denied",
  "game over", "score", "points", "level", "win", "lose", "lost",
  "stupid", "bad", "oops",
];
