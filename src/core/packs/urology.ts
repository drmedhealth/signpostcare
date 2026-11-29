/**
 * Urology intake (bladder, kidneys, prostate and male reproductive organs).
 * Sudden testicle pain, a painful erection lasting over 4 hours, being
 * unable to pee, and fever with severe side pain stop the flow for the ER,
 * because each can cause permanent harm within hours. Visible blood clots
 * and fever with urinary symptoms are same-day. Visible blood in the urine
 * goes to urology within days (AUA microhematuria / gross hematuria work-up).
 */
import type { Pack, RedFlag } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

const feverYes = { q: "uro-fever", is: "yes" } as const;

// Same-day signs. One list so the routing rule that sends these cases to a
// same-day visit can never drift from the flags themselves.
const urgentFlags: RedFlag[] = [
  {
    id: "uro-fever-infection",
    when: {
      allOf: [
        feverYes,
        {
          q: "uro-reason",
          any: ["burning", "frequent", "side-pain", "blood-urine", "weak-stream", "testicle-lump"],
        },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Fever or chills along with pee, prostate or testicle symptoms, or side pain, should be checked today. Go to the emergency room if you start vomiting, feel very weak or confused, or the pain gets severe.",
    clinicalLabel: "Fever with urinary symptoms or flank pain",
  },
  {
    id: "uro-clots",
    when: { q: "blood-detail", is: "clots" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Blood clots in your pee should be checked today. Go to the emergency room if you can't pee at all or your belly feels full and painful.",
    clinicalLabel: "Gross hematuria with clots",
  },
  {
    id: "uro-stone-severe",
    when: { q: "side-detail", is: "severe-waves" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Severe side or back pain that comes in waves should be checked today. Go to the emergency room if a fever starts, you keep vomiting, or the pain can't be controlled.",
    clinicalLabel: "Severe colicky flank pain",
  },
  {
    id: "uro-poor-flow-today",
    when: { q: "flow-detail", is: "little-full" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Passing only a little pee while your belly feels full should be checked today. Go to the emergency room if you can't pee at all.",
    clinicalLabel: "Possible incomplete urinary retention",
  },
  {
    id: "uro-high-risk-history",
    when: {
      allOf: [
        { q: "uro-history", any: ["one-kidney", "catheter", "recent-procedure", "weak-immune"] },
        {
          anyOf: [
            feverYes,
            { q: "uro-reason", any: ["side-pain", "blood-urine"] },
            { q: "side-detail", is: "moderate" },
          ],
        },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "With only one kidney, a catheter, a recent urology procedure or a weak immune system, these symptoms should be checked today. Call your urology team first if you can.",
    clinicalLabel: "Fever, flank pain or hematuria in high-risk patient",
  },
  {
    id: "uro-pregnant",
    when: {
      allOf: [
        { q: "uro-history", is: "pregnant" },
        { q: "uro-reason", any: ["burning", "frequent", "side-pain", "blood-urine"] },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Pee symptoms or side pain during pregnancy should be checked today. Call your pregnancy care team or go to urgent care.",
    clinicalLabel: "Urinary symptoms or flank pain in pregnancy",
  },
];

export const urologyPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "urology",
  version: "1.0.0",
  title: "Bladder, kidney & prostate",
  specialty: "urology",
  tagline:
    "Burning, blood in the pee, side pain, leaking, prostate or testicle concerns: find the right care and how soon.",
  audience: "adult",
  icon: SPECIALTIES.urology.icon,
  accent: SPECIALTIES.urology.color,
  demographics: ["age", "sex"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title:
          "AUA/SUFU Guideline: Microhematuria (2020) and Urology Care Foundation patient information on blood in the urine",
      },
      {
        title: "AUA/SMSNA Guideline: Diagnosis and Management of Acute Ischemic Priapism (2022)",
      },
      {
        title:
          "AUA Guideline: Management of Lower Urinary Tract Symptoms Attributed to Benign Prostatic Hyperplasia (2021)",
      },
      {
        title:
          "Urology Care Foundation (AUA): patient information on testicular torsion, priapism and kidney stones",
      },
      {
        title:
          "NICE NG109: Urinary tract infection (lower) and NICE NG111: Pyelonephritis (acute), referral and safety-netting advice",
      },
      { title: "NIDDK: Urologic Diseases patient information (kidney stones, bladder control)" },
    ],
  },
  questions: [
    {
      id: "uro-now",
      prompt: "Right now, are any of these happening?",
      help: "Choose all that apply.",
      kind: "multi",
      options: [
        {
          id: "testicle-sudden",
          label: "Sudden, severe pain or swelling in a testicle or the scrotum",
        },
        {
          id: "erection-4h",
          label: "An erection that is painful or has lasted more than 4 hours",
        },
        {
          id: "cant-pee",
          label: "I can't pee at all, and my lower belly feels full or painful",
        },
        {
          id: "fever-side",
          label: "Severe pain in my side or back, with a fever or shaking chills",
        },
        {
          id: "numb-groin",
          label: "New numbness between my legs, or new leg weakness, with bladder changes",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "uro-reason",
      prompt: "What is the main reason for your visit?",
      help: "Pick the one that bothers you most.",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "burning",
          label: "Burning or pain when I pee",
          score: { "uro-primary": 3 },
        },
        {
          id: "frequent",
          label: "Needing to pee often or in a hurry",
          score: { "uro-primary": 2, "uro-routine": 1 },
        },
        {
          id: "blood-urine",
          label: "Blood in my pee (pink, red or cola-colored)",
          score: { "uro-soon": 4 },
        },
        {
          id: "side-pain",
          label: "Pain in my side or back that may come in waves",
          score: { "uro-soon": 3 },
        },
        {
          id: "weak-stream",
          label: "Weak stream, trouble starting, or getting up at night to pee",
          score: { "uro-routine": 3 },
        },
        { id: "leaking", label: "Leaking pee", score: { "uro-routine": 3 } },
        {
          id: "testicle-lump",
          label: "A lump, ache or swelling in a testicle that came on slowly",
          score: { "uro-soon": 3 },
        },
        {
          id: "erection",
          label: "Trouble getting or keeping an erection",
          score: { "uro-routine": 3 },
        },
        {
          id: "fertility",
          label: "Trouble having a baby, or a vasectomy question",
          score: { "uro-routine": 3 },
        },
        {
          id: "test-result",
          label: "An abnormal PSA, urine or kidney test, or a referral",
          score: { "uro-soon": 2, "uro-routine": 1 },
        },
        {
          id: "follow-up",
          label: "Follow-up for a known kidney stone, prostate or bladder condition",
          score: { "uro-routine": 3 },
        },
      ],
    },
    {
      id: "uro-duration",
      prompt: "When did this start?",
      kind: "single",
      showIf: { not: { q: "uro-reason", any: ["test-result", "follow-up", "fertility"] } },
      options: [
        { id: "under-2-days", label: "In the last 2 days" },
        { id: "2-14-days", label: "2 days to 2 weeks ago" },
        { id: "2-8-weeks", label: "2 to 8 weeks ago" },
        { id: "over-2-months", label: "More than 2 months ago" },
      ],
    },
    {
      id: "uro-fever",
      prompt: "Do you have a fever of 100.4°F (38°C) or higher, or chills?",
      kind: "single",
      showIf: {
        q: "uro-reason",
        any: ["burning", "frequent", "blood-urine", "side-pain", "weak-stream", "testicle-lump"],
      },
      options: [
        { id: "yes", label: "Yes" },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "burning-detail",
      prompt: "Do any of these go with it?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uro-reason", any: ["burning", "frequent"] },
      options: [
        { id: "side-pain", label: "Pain in my side or back" },
        { id: "vomiting", label: "Vomiting, or I can't keep fluids down" },
        {
          id: "discharge",
          label: "Discharge from the penis or vagina, or sores in the genital area",
          score: { "uro-primary": 2 },
        },
        {
          id: "repeat",
          label: "This keeps coming back (3 or more times a year)",
          score: { "uro-routine": 4 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "blood-detail",
      prompt: "Tell us more about the blood.",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uro-reason", is: "blood-urine" },
      options: [
        { id: "clots", label: "I see blood clots" },
        { id: "painless", label: "It doesn't hurt" },
        { id: "smoker", label: "I smoke now or used to smoke" },
        { id: "thinner", label: "I take a blood thinner" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "side-detail",
      prompt: "How bad is the side or back pain?",
      kind: "single",
      showIf: {
        anyOf: [
          { q: "uro-reason", is: "side-pain" },
          { q: "burning-detail", is: "side-pain" },
        ],
      },
      options: [
        { id: "severe-waves", label: "Severe, comes in waves, and I can't get comfortable" },
        { id: "moderate", label: "Moderate, I can do most things" },
        { id: "mild", label: "Mild or a dull ache" },
      ],
    },
    {
      id: "flow-detail",
      prompt: "Which of these happen?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uro-reason", any: ["weak-stream", "frequent"] },
      options: [
        {
          id: "little-full",
          label: "Only a little comes out, and my belly still feels full",
        },
        { id: "night-2", label: "I get up 2 or more times a night to pee" },
        { id: "straining", label: "I have to push or strain to pee" },
        { id: "not-empty", label: "My bladder doesn't feel empty after I go" },
        {
          id: "numb-new",
          label: "New numbness between my legs, or new leg weakness",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "leak-detail",
      prompt: "When does the leaking happen?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uro-reason", is: "leaking" },
      options: [
        { id: "cough-sneeze", label: "When I cough, sneeze, laugh or lift" },
        { id: "urge", label: "With a sudden urge, before I reach the toilet" },
        { id: "constant", label: "All the time, or dribbling without warning" },
        {
          id: "numb-new",
          label: "It started suddenly with new numbness between my legs or leg weakness",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "testicle-detail",
      prompt: "What do you notice?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uro-reason", is: "testicle-lump" },
      options: [
        { id: "hard-lump", label: "A hard lump or firm area on the testicle itself" },
        { id: "heavy-ache", label: "A dull ache or heavy feeling" },
        { id: "red-warm", label: "The scrotum is red, warm or getting more swollen" },
        { id: "soft-swelling", label: "Soft swelling that changes with standing or lying down" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "uro-history",
      prompt: "Do any of these apply to you?",
      help: "Choose all that apply.",
      kind: "multi",
      options: [
        { id: "one-kidney", label: "Only one working kidney, or a kidney transplant" },
        { id: "catheter", label: "I use a urine catheter or have a urine drain tube" },
        {
          id: "recent-procedure",
          label: "A urology surgery or procedure in the last 2 weeks",
        },
        { id: "weak-immune", label: "A weak immune system (for example chemo or transplant)" },
        { id: "diabetes", label: "Diabetes" },
        { id: "pregnant", label: "I am or could be pregnant" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "uro-cauda-equina",
      when: {
        anyOf: [
          { q: "uro-now", is: "numb-groin" },
          { q: "flow-detail", is: "numb-new" },
          { q: "leak-detail", is: "numb-new" },
        ],
      },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "New numbness between the legs or leg weakness with bladder changes needs emergency care now to protect the nerves. Call 911 or have someone take you to the emergency room.",
      clinicalLabel: "Saddle anesthesia or leg weakness with bladder dysfunction",
    },
    {
      id: "uro-testicle-sudden",
      when: { q: "uro-now", is: "testicle-sudden" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Sudden, severe testicle pain or swelling needs care within hours to protect the testicle. Go to the nearest emergency room now. Do not wait to see if it gets better. Do not eat or drink until you are checked.",
      clinicalLabel: "Acute scrotum (possible testicular torsion)",
    },
    {
      id: "uro-priapism",
      when: { q: "uro-now", is: "erection-4h" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "An erection that is painful or lasts more than 4 hours needs emergency care to prevent lasting damage. Go to the nearest emergency room now.",
      clinicalLabel: "Priapism (>4 hours or painful)",
    },
    {
      id: "uro-retention",
      when: { q: "uro-now", is: "cant-pee" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Not being able to pee with a full, painful bladder needs care now. Go to the nearest emergency room. If a catheter is blocked, the emergency room can help with that too.",
      clinicalLabel: "Acute urinary retention",
    },
    {
      id: "uro-fever-side-severe",
      when: {
        anyOf: [
          { q: "uro-now", is: "fever-side" },
          { allOf: [feverYes, { q: "side-detail", is: "severe-waves" }] },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Severe side or back pain with a fever or chills needs to be checked in an emergency room now. Have someone else drive you.",
      clinicalLabel: "Fever with severe flank pain (possible obstructed infected kidney)",
    },
    {
      id: "uro-fever-vomiting",
      when: { allOf: [feverYes, { q: "burning-detail", is: "vomiting" }] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Fever with pee symptoms and vomiting needs to be checked in an emergency room now. Have someone else drive you.",
      clinicalLabel: "Febrile UTI with vomiting / unable to take fluids",
    },
    {
      id: "uro-scrotum-infection",
      when: { allOf: [feverYes, { q: "testicle-detail", is: "red-warm" }] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A red, warm, swelling scrotum with a fever needs to be checked in an emergency room now.",
      clinicalLabel: "Febrile scrotal erythema and swelling",
    },
    ...urgentFlags,
  ],
  outcomes: [
    {
      id: "uro-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today",
      explanation:
        "Your answers suggest this should be checked today. Call your urology or primary care office for a same-day visit, or go to urgent care. If things get worse, go to the emergency room.",
      prepare: [
        "Bring a list of your medicines, including blood thinners.",
        "Note when symptoms started and your highest temperature.",
        "You may be asked for a urine sample, so try not to pee right before you arrive.",
      ],
    },
    {
      id: "uro-soon",
      specialty: "urology",
      urgency: "within-days",
      title: "See a urology clinician within a few days",
      explanation:
        "Your answers suggest a urology team should check this soon. If you can't get a urology visit within a few days, start with primary care so tests can begin.",
      prepare: [
        "Note when you saw blood or felt pain, and what color your pee was.",
        "Bring a list of your medicines and any recent urine, blood or scan results.",
        "Note whether you smoke now or used to.",
      ],
    },
    {
      id: "uro-routine",
      specialty: "urology",
      urgency: "routine",
      title: "Book a urology visit",
      explanation:
        "Your answers fit a regular urology appointment. Some clinics ask for a referral from primary care first.",
      prepare: [
        "Keep a 3-day bladder diary: what you drink, when you pee and any leaks.",
        "Bring a list of your medicines and past test results.",
        "For erection concerns, also mention any chest pain, breathlessness or diabetes.",
      ],
    },
    {
      id: "uro-primary",
      specialty: "primary-care",
      urgency: "within-days",
      title: "See primary care within a day or two",
      explanation:
        "Primary care or urgent care is a good first stop for new burning or frequent peeing. They can check a urine sample and refer you to urology if it keeps coming back. Book sooner if a fever, side pain or vomiting starts.",
      prepare: [
        "Note when the burning started and whether this has happened before.",
        "Bring a list of your medicines and any allergies to medicines.",
      ],
    },
  ],
  routing: [
    {
      when: { anyOf: urgentFlags.map((f) => f.when) },
      outcome: "uro-today",
      urgencyAtLeast: "same-day",
      reason: "Same-day warning sign reported.",
    },
    {
      when: { q: "uro-reason", is: "blood-urine" },
      outcome: "uro-soon",
      urgencyAtLeast: "within-days",
      reason: "Visible blood in the urine needs a urology evaluation.",
    },
    {
      when: { q: "testicle-detail", any: ["hard-lump", "red-warm"] },
      outcome: "uro-soon",
      urgencyAtLeast: "within-days",
      reason: "Firm testicular lump or scrotal inflammation.",
    },
    {
      when: { q: "flow-detail", any: ["straining", "not-empty"] },
      urgencyAtLeast: "within-days",
      reason: "Voiding symptoms suggesting incomplete emptying.",
    },
    {
      when: {
        allOf: [
          { q: "uro-reason", any: ["burning", "frequent"] },
          { anyOf: [{ sex: "male" }, { q: "uro-history", is: "diabetes" }] },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Urinary symptoms in a male or a person with diabetes.",
    },
    {
      when: { q: "burning-detail", is: "repeat" },
      outcome: "uro-routine",
      reason: "Recurrent urinary infections.",
    },
  ],
  fallbackOutcome: "uro-soon",
});
