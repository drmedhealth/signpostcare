/**
 * Universal emergency screen. Every bundled pack starts with it so that no
 * specialty flow can be entered while someone has a time-critical problem.
 * Red flags are checked in order and the first emergency match stops the
 * flow, so the most time-critical actions (911) come first and poison
 * control comes last (a poisoning with breathing trouble should get 911).
 */
import type { Pack, Question, RedFlag } from "../schema";

export const EMERGENCY_SCREEN_ID = "emergency-now";

export const emergencyScreenQuestion: Question = {
  id: EMERGENCY_SCREEN_ID,
  prompt: "First, a safety check. Right now, are you having any of these?",
  help: "Choose all that apply. If none of these are happening, choose “None of these”.",
  kind: "multi",
  display: "cards",
  options: [
    {
      id: "chest-pain",
      label: "Chest pain, pressure or squeezing",
      hint: "Also pain spreading to the arm, jaw, neck or back",
      icon: "HeartCrack",
    },
    { id: "breathing", label: "Severe trouble breathing or can't catch your breath", icon: "Wind" },
    { id: "fainting", label: "Fainting or passing out", icon: "PersonStanding" },
    {
      id: "stroke-signs",
      label: "Face drooping, arm or leg weakness, or trouble speaking",
      hint: "Sudden signs on one side of the body",
      icon: "Brain",
    },
    { id: "bleeding", label: "Severe bleeding that won't stop", icon: "Droplet" },
    {
      id: "allergic-reaction",
      label: "Swelling of the lips, tongue or throat",
      hint: "Or a fast allergic reaction after a sting, food or medicine",
      icon: "TriangleAlert",
    },
    {
      id: "seizure-confusion",
      label: "A seizure, sudden confusion, or very hard to wake",
      icon: "Zap",
    },
    { id: "self-harm", label: "Thoughts of hurting or killing yourself", icon: "HeartHandshake" },
    { id: "harm-others", label: "Thoughts of hurting someone else", icon: "ShieldAlert" },
    { id: "poisoning", label: "Possible poisoning or overdose", icon: "FlaskConical" },
    { id: "none", label: "None of these", exclusive: true, icon: "Check" },
  ],
};

const flag911 = (id: string, option: string, clinicalLabel: string, title: string): RedFlag => ({
  id,
  when: { q: EMERGENCY_SCREEN_ID, is: option },
  level: "emergency",
  action: "call-911",
  title,
  message:
    "Call 911 now or have someone take you to the nearest emergency room. Do not drive yourself. Do not wait for an appointment.",
  clinicalLabel,
});

export const emergencyScreenFlags: RedFlag[] = [
  flag911(
    "now-chest-pain",
    "chest-pain",
    "Current chest pain or pressure",
    "This needs emergency care now",
  ),
  flag911(
    "now-breathing",
    "breathing",
    "Severe shortness of breath now",
    "This needs emergency care now",
  ),
  flag911(
    "now-stroke",
    "stroke-signs",
    "Possible stroke signs (face, arm, speech)",
    "Call 911 now",
  ),
  flag911(
    "now-allergic",
    "allergic-reaction",
    "Lip, tongue or throat swelling",
    "This needs emergency care now",
  ),
  flag911("now-bleeding", "bleeding", "Uncontrolled bleeding", "This needs emergency care now"),
  flag911(
    "now-seizure",
    "seizure-confusion",
    "Seizure, acute confusion or reduced alertness",
    "Call 911 now",
  ),
  flag911("now-fainting", "fainting", "Syncope (fainting) now", "This needs emergency care now"),
  {
    id: "now-harm-others",
    when: { q: EMERGENCY_SCREEN_ID, is: "harm-others" },
    level: "emergency",
    action: "call-911",
    title: "Please get help right now",
    message:
      "If you might hurt someone, call 911 now and move away from anything you could use to hurt someone. You can also call or text 988 to talk with someone right away.",
    clinicalLabel: "Thoughts of harming others",
  },
  {
    // Overdose together with self-harm thoughts is an emergency, not a phone call.
    id: "now-self-harm-overdose",
    when: { q: EMERGENCY_SCREEN_ID, all: ["self-harm", "poisoning"] },
    level: "emergency",
    action: "call-911",
    title: "Call 911 now",
    message:
      "Call 911 now. Stay with someone if you can. After you are safe, you can also call or text 988 any time to talk with someone.",
    clinicalLabel: "Possible overdose with thoughts of self-harm",
  },
  {
    id: "now-self-harm",
    when: { q: EMERGENCY_SCREEN_ID, is: "self-harm" },
    level: "emergency",
    action: "call-988",
    title: "You deserve support right now",
    message:
      "Call or text 988 to reach the Suicide & Crisis Lifeline, any time, day or night. If you are in danger right now or have already hurt yourself, call 911.",
    clinicalLabel: "Thoughts of self-harm or suicide",
  },
  {
    id: "now-poisoning",
    when: { q: EMERGENCY_SCREEN_ID, is: "poisoning" },
    level: "emergency",
    action: "poison-control",
    title: "Call Poison Control now",
    message:
      "Call Poison Control at 1-800-222-1222 now. If the person is hard to wake, has trouble breathing or has a seizure, call 911 instead.",
    clinicalLabel: "Possible poisoning or overdose",
  },
];

/** Prepends the universal emergency screen (question and flags) to a pack. */
export function withEmergencyScreen(pack: Pack): Pack {
  return {
    ...pack,
    questions: [emergencyScreenQuestion, ...pack.questions],
    redFlags: [...emergencyScreenFlags, ...pack.redFlags],
  };
}

/** Standard reference for the shared emergency screen. */
export const EMERGENCY_SCREEN_SOURCE = {
  title:
    "AHA/ASA: Stroke warning signs (F.A.S.T.) and NIH MedlinePlus: Recognizing medical emergencies",
  url: "https://medlineplus.gov/ency/article/001927.htm",
} as const;
