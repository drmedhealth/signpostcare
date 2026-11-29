/**
 * "ER or urgent care?" decision helper, modelled loosely on the Emergency
 * Severity Index (ESI v4) decision points: does the person need help now
 * (looks very sick, new confusion), is this a high-risk situation (danger-zone
 * vital signs, severe sudden pain, infants under 3 months with fever, older
 * adults or people on blood thinners who hit their head, pregnancy warning
 * signs), and otherwise how many resources is the visit likely to need.
 * Everything ESI would call level 1 or 2 is an emergency red flag here; the
 * rest scores toward urgent care today, primary care soon, or routine.
 */
import type { Condition, Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

const severePain: Condition = { q: "pain-score", is: "severe" };

/** Same-day (ESI 3-like) features. Shared by the urgent flag and routing. */
const SEE_TODAY: Condition = {
  anyOf: [
    severePain,
    { q: "how-sick", is: "sick" },
    { q: "vitals", any: ["fever-104", "bp-high"] },
    { allOf: [{ q: "vitals", is: "hr-fast" }, { age: { lt: 12 } }] },
    { allOf: [{ q: "vitals", is: "fever" }, { age: { lt: 1 } }] },
    { allOf: [{ q: "vitals", is: "fever" }, { age: { gte: 65 } }] },
    {
      allOf: [
        { q: "vitals", any: ["fever", "fever-104"] },
        { q: "risk-factors", is: "weak-immune" },
      ],
    },
    { q: "pregnancy-signs", is: "less-movement" },
    { q: "surgery-signs", any: ["wound", "fever", "calf", "no-fluids"] },
    { q: "fall-head", is: "head-hit" },
    { q: "function", is: "cannot" },
    { q: "trend", is: "worse-fast" },
    {
      allOf: [
        { q: "pain-score", is: "moderate" },
        { q: "onset", is: "today" },
      ],
    },
    {
      allOf: [
        { q: "fall-head", is: "fall" },
        { q: "pain-score", is: "moderate" },
      ],
    },
  ],
};

export const emergencyCheckPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "er-or-urgent-care",
  version: "1.0.0",
  title: "ER or urgent care?",
  specialty: "emergency",
  tagline: "A quick check: emergency room now, urgent care today, or your own clinic soon.",
  audience: "any",
  icon: SPECIALTIES.emergency.icon,
  accent: SPECIALTIES.emergency.color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      { title: "AHRQ: Emergency Severity Index (ESI) Implementation Handbook, Version 4" },
      { title: "ACEP: When to go to the emergency department (EmergencyPhysicians.org)" },
      {
        title:
          "ACEP Clinical Policy: Neuroimaging and decisionmaking in adult mild traumatic brain injury in the acute setting",
      },
      {
        title: "NICE NG143: Fever in under 5s: assessment and initial management",
        url: "https://www.nice.org.uk/guidance/ng143",
      },
      { title: "ACOG: Urgent maternal warning signs (AIM/CDC Hear Her)" },
    ],
  },
  questions: [
    {
      id: "infant-age",
      prompt: "How old is the baby?",
      kind: "single",
      showIf: { age: { lt: 1 } },
      options: [
        { id: "under-3-months", label: "Under 3 months old" },
        { id: "3-12-months", label: "3 to 12 months old" },
      ],
    },
    {
      id: "how-sick",
      prompt: "How sick do you (or the person you're helping) look and feel right now?",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "very-sick",
          label: "Very sick: pale or gray, sweaty, limp, or can barely stand",
          icon: "Siren",
        },
        {
          id: "sick",
          label: "Clearly sick or hurting, but can walk and talk normally",
          icon: "Frown",
        },
        {
          id: "mild",
          label: "Mostly okay, just uncomfortable or worried",
          icon: "Meh",
          score: { "primary-routine": 2 },
        },
      ],
    },
    {
      id: "mental-status",
      prompt: "Is there any new confusion, unusual sleepiness, or acting not like themselves?",
      kind: "single",
      options: [
        { id: "yes", label: "Yes, this is new" },
        { id: "no", label: "No, thinking clearly as usual" },
      ],
    },
    {
      id: "vitals",
      prompt: "Do you know any of these readings from today?",
      help: "Only choose ones you have measured. If you haven't measured, choose “None of these”.",
      kind: "multi",
      options: [
        { id: "low-oxygen", label: "Oxygen level (finger pulse oximeter) below 92%" },
        { id: "bp-low", label: "Top blood pressure number below 90, with feeling dizzy or weak" },
        {
          id: "hr-fast",
          label: "Heart rate over 120 beats a minute while resting",
          hint: "Babies and young children normally have faster heart rates",
        },
        { id: "hr-slow", label: "Heart rate under 50 with feeling dizzy, faint or weak" },
        { id: "fever-104", label: "Temperature 104°F (40°C) or higher" },
        { id: "fever", label: "Temperature 100.4°F (38°C) to 103.9°F" },
        { id: "bp-high", label: "Blood pressure 180/120 or higher" },
        { id: "none", label: "None of these, or I haven't measured", exclusive: true },
      ],
    },
    {
      id: "pain-score",
      prompt: "How bad is the worst pain right now, from 0 (none) to 10 (worst possible)?",
      kind: "single",
      display: "scale",
      options: [
        { id: "none", label: "0: no pain", score: { "primary-routine": 1 } },
        { id: "mild", label: "1 to 3", score: { "primary-soon": 1, "primary-routine": 1 } },
        { id: "moderate", label: "4 to 7", score: { "primary-soon": 3 } },
        { id: "severe", label: "8 to 10" },
      ],
    },
    {
      id: "pain-onset",
      prompt: "How did the pain start?",
      kind: "single",
      showIf: severePain,
      options: [
        { id: "sudden", label: "Suddenly, over seconds to minutes" },
        { id: "recent", label: "Over the last few hours or days" },
        { id: "usual", label: "It's my usual long-term pain, about the same as always" },
      ],
    },
    {
      id: "pain-where",
      prompt: "Where is the pain worst?",
      kind: "single",
      showIf: severePain,
      options: [
        { id: "head", label: "Head" },
        { id: "belly", label: "Belly" },
        { id: "testicle", label: "Testicle or scrotum" },
        { id: "back", label: "Back or side" },
        { id: "limb", label: "An arm or leg" },
        { id: "other", label: "Somewhere else" },
      ],
    },
    {
      id: "risk-factors",
      prompt: "Do any of these apply?",
      help: "Choose all that apply.",
      kind: "multi",
      options: [
        { id: "pregnant", label: "Pregnant, or could be" },
        { id: "recent-surgery", label: "Surgery or a hospital stay in the last 4 weeks" },
        { id: "blood-thinner", label: "Takes a blood thinner" },
        {
          id: "weak-immune",
          label:
            "Weak immune system (for example cancer treatment, a transplant, or steroid pills)",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "pregnancy-signs",
      prompt: "During this pregnancy, are any of these happening?",
      kind: "multi",
      showIf: { q: "risk-factors", is: "pregnant" },
      options: [
        {
          id: "heavy-bleeding",
          label: "Heavy bleeding from the vagina (soaking a pad in an hour)",
        },
        { id: "severe-pain", label: "Severe belly pain, or pain in the tip of the shoulder" },
        { id: "headache-vision", label: "Severe headache, blurry vision, or sudden swelling" },
        { id: "fluid", label: "Fluid gushing or leaking from the vagina" },
        { id: "less-movement", label: "Baby moving less than usual (later in pregnancy)" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "surgery-signs",
      prompt: "Since the surgery or hospital stay, are any of these happening?",
      kind: "multi",
      showIf: { q: "risk-factors", is: "recent-surgery" },
      options: [
        { id: "wound", label: "The wound is red, hot, swollen, or leaking pus" },
        { id: "fever", label: "A fever or chills" },
        { id: "calf", label: "One leg is swollen, warm or painful" },
        { id: "no-fluids", label: "Can't keep fluids down" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "fall-head",
      prompt: "In the last 2 days, did you (or they) fall or hit their head?",
      kind: "single",
      options: [
        { id: "head-hit", label: "Yes, and hit the head" },
        { id: "fall", label: "Yes, fell, but didn't hit the head", score: { "primary-soon": 1 } },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "head-signs",
      prompt: "Since hitting the head, has any of this happened?",
      kind: "multi",
      showIf: { q: "fall-head", is: "head-hit" },
      options: [
        { id: "passed-out", label: "Passed out, even briefly, or can't remember what happened" },
        { id: "vomit", label: "Threw up" },
        { id: "worse-headache", label: "A headache that keeps getting worse" },
        { id: "fluid", label: "Clear fluid or blood from the nose or ears" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "function",
      prompt: "Can you (or they) do normal things, like walk, eat and drink?",
      kind: "single",
      options: [
        { id: "normal", label: "Yes, mostly as usual", score: { "primary-routine": 1 } },
        {
          id: "harder",
          label: "It's harder than usual, but managing",
          score: { "primary-soon": 2 },
        },
        {
          id: "cannot",
          label: "No: can't walk, or can't keep fluids down",
        },
      ],
    },
    {
      id: "onset",
      prompt: "When did this start?",
      kind: "single",
      options: [
        { id: "today", label: "In the last 24 hours", score: { "primary-soon": 1 } },
        { id: "days", label: "1 to 7 days ago", score: { "primary-soon": 2 } },
        { id: "weeks", label: "More than a week ago", score: { "primary-routine": 3 } },
      ],
    },
    {
      id: "trend",
      prompt: "Is it changing?",
      kind: "single",
      options: [
        { id: "worse-fast", label: "Getting worse quickly, over hours" },
        { id: "worse-slow", label: "Slowly getting worse", score: { "primary-soon": 2 } },
        { id: "same", label: "About the same", score: { "primary-soon": 1 } },
        { id: "better", label: "Getting better", score: { "primary-routine": 2 } },
      ],
    },
  ],
  redFlags: [
    {
      id: "er-very-sick",
      when: { q: "how-sick", is: "very-sick" },
      level: "emergency",
      action: "call-911",
      title: "This needs emergency care now",
      message:
        "Someone who looks very sick, gray, sweaty or limp needs emergency care now. Call 911 or have someone take you to the nearest emergency room. Do not drive yourself.",
      clinicalLabel: "Appears critically ill (ESI 1-2)",
    },
    {
      id: "er-confusion",
      when: { q: "mental-status", is: "yes" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "New confusion or unusual sleepiness needs emergency care now. Call 911. Stay with the person and note when it started.",
      clinicalLabel: "New altered mental status",
    },
    {
      id: "er-infant",
      when: {
        allOf: [
          { q: "infant-age", is: "under-3-months" },
          {
            anyOf: [
              { q: "vitals", any: ["fever", "fever-104"] },
              { q: "how-sick", is: "sick" },
            ],
          },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A baby under 3 months with a temperature of 100.4°F (38°C) or higher, or who seems sick, needs to be checked in an emergency room now, even if the baby seems to settle.",
      clinicalLabel: "Febrile or ill-appearing infant under 3 months",
    },
    {
      id: "er-danger-vitals",
      when: {
        anyOf: [
          { q: "vitals", any: ["low-oxygen", "bp-low", "hr-slow"] },
          { allOf: [{ q: "vitals", is: "hr-fast" }, { age: { gte: 12 } }] },
          {
            allOf: [
              { q: "vitals", is: "fever-104" },
              {
                anyOf: [{ age: { lt: 1 } }, { age: { gte: 65 } }, { q: "how-sick", is: "sick" }],
              },
            ],
          },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "These readings are in a range that needs emergency care. Go to the nearest emergency room now. Call 911 if breathing is hard, or if the person feels faint or looks gray.",
      clinicalLabel:
        "Danger-zone vital signs (SpO2 <92%, SBP <90, HR >120 or <50 symptomatic, T ≥40°C high-risk)",
    },
    {
      id: "er-severe-sudden-pain",
      when: {
        allOf: [
          severePain,
          {
            anyOf: [
              { q: "pain-onset", is: "sudden" },
              { q: "pain-where", is: "testicle" },
              {
                allOf: [
                  { q: "pain-where", any: ["belly", "head", "back"] },
                  { q: "pain-onset", is: "recent" },
                  { age: { gte: 65 } },
                ],
              },
            ],
          },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Severe pain that started suddenly, sudden testicle pain, or new severe belly, head or back pain at 65 or older needs emergency care now. Go to the nearest emergency room. Call 911 if you feel faint.",
      clinicalLabel: "Severe pain: sudden onset, testicular, or new in age ≥65",
    },
    {
      id: "er-pregnancy",
      when: {
        q: "pregnancy-signs",
        any: ["heavy-bleeding", "severe-pain", "headache-vision", "fluid"],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "These signs during pregnancy need care right away. Go to the emergency room or your hospital's labor unit now. If bleeding is very heavy or you feel faint, call 911.",
      clinicalLabel: "Pregnancy warning signs (bleeding, pain, headache/vision, ROM)",
    },
    {
      id: "er-head-injury",
      when: {
        allOf: [
          { q: "fall-head", is: "head-hit" },
          {
            anyOf: [
              { q: "head-signs", any: ["passed-out", "vomit", "worse-headache", "fluid"] },
              { q: "risk-factors", is: "blood-thinner" },
              { age: { gte: 65 } },
            ],
          },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A hit to the head needs an emergency check when it comes with these signs, in someone 65 or older, or in someone taking a blood thinner. Bleeding inside the head can show up hours later. Don't drive yourself.",
      clinicalLabel: "Head injury with high-risk features, age ≥65 or anticoagulation",
    },
    {
      id: "er-see-today",
      when: SEE_TODAY,
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "Your answers suggest this should be checked today, at urgent care or a same-day visit with your own clinic. If any emergency signs start, go to the ER or call 911.",
      clinicalLabel: "Same-day features (ESI 3-like)",
    },
  ],
  outcomes: [
    {
      id: "uc-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Go to urgent care today",
      explanation:
        "Your answers don't show emergency warning signs, but this should be checked today. Urgent care, or a same-day visit with your own clinic, is the right place. Go to the ER or call 911 if things get much worse, or if any of the safety-check signs start.",
      prepare: [
        "Bring a list of the medicines you take and any allergies.",
        "Bring any readings you took, like temperature or blood pressure.",
        "Note when this started and how it has changed.",
      ],
      continueWith: "urgent-care",
    },
    {
      id: "primary-soon",
      specialty: "primary-care",
      urgency: "within-days",
      title: "See your primary care clinician in the next few days",
      explanation:
        "This doesn't look like an emergency, and it may not need urgent care today. Book a visit with your primary care clinic in the next few days. If it gets worse or new symptoms start, go to urgent care.",
      prepare: ["Note when it started and whether it is getting better or worse."],
      continueWith: "general",
    },
    {
      id: "primary-routine",
      specialty: "primary-care",
      urgency: "routine",
      title: "Book a routine visit with primary care",
      explanation:
        "Your answers don't show signs that need the ER or urgent care. A routine visit with your primary care clinic is a good next step. If it gets worse or new symptoms start, check again.",
      continueWith: "general",
    },
  ],
  routing: [
    {
      when: SEE_TODAY,
      outcome: "uc-today",
      urgencyAtLeast: "same-day",
      reason: "Same-day features reported.",
    },
    {
      // Scores only choose between primary-soon and primary-routine (urgent
      // care is reached through SEE_TODAY above), so forcing primary-soon here
      // can only make the result more urgent, never less.
      when: {
        anyOf: [
          { age: { gte: 65 } },
          { age: { lt: 1 } },
          { q: "risk-factors", any: ["pregnant", "recent-surgery", "weak-immune"] },
          { q: "vitals", is: "fever" },
          { q: "fall-head", is: "fall" },
        ],
      },
      outcome: "primary-soon",
      urgencyAtLeast: "within-days",
      reason: "Age 65+ or under 1, pregnancy, recent surgery, weak immune system, fever or a fall.",
    },
  ],
  fallbackOutcome: "primary-routine",
});
