/**
 * Human messages for every backend state — warm Roman Urdu/English.
 * Error codes stay in the data layer for logic; the UI shows these
 * messages and never invents its own or leaks a raw code.
 * Every state gives a useful next step so nobody hits a dead end.
 */
import type { Mehfil, Role, SilsilaError, SilsilaErrorCode } from "./types.ts";

export interface HumanMessage {
  title: string;
  message: string;
  nextStep: string;
}

export const ERROR_MESSAGES: Record<SilsilaErrorCode, HumanMessage> = {
  VALIDATION: {
    title: "Kuch theek nahi laga",
    message: "Aapki recording ya tafseel mein kuch adhoora hai.",
    nextStep: "Naam, ilaqa aur taal check karke dobara koshish karein.",
  },
  NOT_FOUND: {
    title: "Mehfil nahi mili",
    message: "Ye link shayad purana hai, ya mehfil khatam kar di gayi hai.",
    nextStep: "Apni mehfil shuru karein, ya misaal wali mehfil sun lein.",
  },
  LAYER_TAKEN: {
    title: "Ye hissa jud gaya hai",
    message: "Kisi aur ne ye wala hissa pehle hi jod diya hai — mehfil aage badh gayi hai.",
    nextStep: "Nayi surat dekhein: jo hissa baaki hai wo jodein, ya poori mehfil sunein.",
  },
  VERSION_CONFLICT: {
    title: "Mehfil badal gayi hai",
    message: "Aapke dekhte dekhte kisi ne naya hissa jod diya.",
    nextStep: "Taza surat load karke baaki hisse mein apna rang jodein.",
  },
  SAME_PLAYER: {
    title: "Ab kisi aur ki baari",
    message: "Aap ne pichla hissa joda tha — silsila aage badhne dein.",
    nextStep: "Link dost ko bhejein, taake wo agla hissa jode.",
  },
  TRY_LATER: {
    title: "Thodi der baad koshish karein",
    message: "Abhi bohat si mehfilein ban rahi hain, is liye thoda intezaar hai.",
    nextStep: "Kuch minute baad dobara koshish karein — aapki recording mehfooz hai.",
  },
  NETWORK: {
    title: "Rabta nahi ho pa raha",
    message: "Internet ka rabta ruk gaya lagta hai.",
    nextStep: "Connection check karke dobara koshish karein — recording yahin mehfooz hai.",
  },
};

const ROLE_LABEL: Record<Role, string> = {
  dholak: "Dholak",
  harmonium: "Harmonium",
  taali: "Taali",
};

/** Human message for an error result. Never returns a raw code. */
export function humanError(error: SilsilaError): HumanMessage {
  return ERROR_MESSAGES[error.error] ?? ERROR_MESSAGES.NETWORK;
}

/**
 * Warm next step for every mehfil state the UI can receive, so a visitor
 * is never stranded: collecting (which roles are missing), complete,
 * example, or deleted.
 */
export function mehfilNextStep(mehfil: Mehfil): HumanMessage {
  if (mehfil.status === "deleted") {
    return ERROR_MESSAGES.NOT_FOUND;
  }
  if (mehfil.isExample) {
    return {
      title: "Ye misaal wali mehfil hai",
      message:
        "Saddar se Lyari, phir North Nazimabad — teen hisse mil kar poori taal banate hain.",
      nextStep: "Poori mehfil sunein, phir apni mehfil shuru karein.",
    };
  }
  if (mehfil.status === "complete" || mehfil.missingRoles.length === 0) {
    return {
      title: "Mehfil mukammal ho gayi",
      message: "Teenon hisse jud gaye — ab tihai aur poora safar sunne ka waqt hai.",
      nextStep: "Playback sunein aur Memory Capsule doston ko bhejein.",
    };
  }
  const missing = mehfil.missingRoles.map((r) => ROLE_LABEL[r]).join(" aur ");
  return {
    title: "Mehfil aapka intezaar kar rahi hai",
    message: `Abhi ${missing} ka hissa baaki hai.`,
    nextStep: `Guided practice se ${missing} jodein — aik minute se bhi kam lagega.`,
  };
}

/** Attach human message fields to any result before it reaches the UI. */
export function withHumanMessage<T extends Mehfil | SilsilaError>(
  result: T,
): T & HumanMessage {
  const human = result.ok ? mehfilNextStep(result) : humanError(result);
  return { ...result, ...human };
}
