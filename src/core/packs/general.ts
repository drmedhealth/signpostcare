/**
 * Front-door router. It does not try to work out what is wrong: it finds the
 * body system or concern, checks a few high-risk patterns per concern, and
 * hands off to a specialty (and, where one exists, a more specific pack).
 */
import type { Outcome, Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

const route = (
  id: string,
  specialty: Outcome["specialty"],
  title: string,
  explanation: string,
  extra: Partial<Outcome> = {},
): Outcome => ({ id, specialty, urgency: "routine", title, explanation, ...extra });

export const generalPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "general",
  version: "1.0.0",
  title: "Where should I go?",
  specialty: "primary-care",
  tagline: "Answer a few taps to find the right kind of care and how soon to get it.",
  audience: "any",
  icon: "Compass",
  accent: SPECIALTIES["primary-care"].color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      { title: "AHRQ: Emergency Severity Index (ESI) Implementation Handbook, Version 4" },
      {
        title: "NICE NG143: Fever in under 5s: assessment and initial management",
        url: "https://www.nice.org.uk/guidance/ng143",
      },
      { title: "ACOG: Early pregnancy loss and ectopic pregnancy patient guidance" },
      { title: "988 Suicide & Crisis Lifeline", url: "https://988lifeline.org" },
    ],
  },
  questions: [
    {
      id: "main-concern",
      prompt: "What is the main reason for your visit today?",
      help: "Pick the one that fits best. You can mention other concerns at your visit.",
      kind: "single",
      display: "cards",
      options: [
        { id: "skin", label: "Skin, hair or nails", icon: "ScanFace", score: { dermatology: 5 } },
        {
          id: "weight",
          label: "Weight or help losing weight",
          icon: "Scale",
          score: { "weight-management": 5 },
        },
        {
          id: "bones",
          label: "Joint, bone, back or muscle pain or injury",
          icon: "Bone",
          score: { orthopedics: 5 },
        },
        {
          id: "heart",
          label: "Heart: racing heartbeat, blood pressure, swelling or a heart checkup",
          icon: "HeartPulse",
          score: { cardiology: 5 },
        },
        { id: "ent", label: "Ear, nose, sinus or throat", icon: "Ear", score: { ent: 5 } },
        { id: "eyes", label: "Eyes or vision", icon: "Eye", score: { ophthalmology: 5 } },
        {
          id: "sleep",
          label: "Sleep, snoring or feeling sleepy in the day",
          icon: "Moon",
          score: { "sleep-medicine": 5 },
        },
        {
          id: "stomach",
          label: "Stomach, bowels or digestion",
          icon: "Soup",
          score: { gastroenterology: 5 },
        },
        {
          id: "head-nerves",
          label: "Headache, dizziness, numbness or memory",
          icon: "Brain",
          score: { neurology: 5 },
        },
        {
          id: "mood",
          label: "Mood, stress, anxiety or worry",
          icon: "HeartHandshake",
          score: { "mental-health": 5 },
        },
        {
          id: "breathing",
          label: "Cough, cold or mild breathing trouble",
          icon: "Wind",
          score: { pulmonology: 3, "primary-care": 2 },
        },
        {
          id: "urinary",
          label: "Peeing, bladder or kidney concerns",
          icon: "Droplets",
          score: { urology: 5 },
        },
        {
          id: "womens",
          label: "Periods, pregnancy or women's health",
          icon: "Flower2",
          score: { obgyn: 5 },
        },
        {
          id: "checkup",
          label: "Something else: checkup, diabetes, allergies, teeth…",
          icon: "Stethoscope",
          score: { "primary-care": 5 },
        },
      ],
    },
    {
      // main-concern is capped at 14 options, so the remaining specialties live here.
      id: "other-concern",
      prompt: "Which of these fits best?",
      kind: "single",
      display: "cards",
      showIf: { q: "main-concern", is: "checkup" },
      options: [
        {
          id: "checkup",
          label: "A checkup, refill or something not listed",
          icon: "Stethoscope",
        },
        {
          id: "diabetes",
          label: "Diabetes, blood sugar, thyroid or hormones",
          icon: "Activity",
          score: { endocrinology: 8 },
        },
        {
          id: "allergy",
          label: "Allergies, hay fever or a past allergic reaction",
          icon: "Flower",
          score: { allergy: 8 },
        },
        { id: "teeth", label: "Teeth, gums or mouth", icon: "Smile", score: { dental: 8 } },
        {
          id: "not-sure-er",
          label: "I'm not sure if I need the ER or urgent care",
          icon: "Siren",
          score: { "er-check": 8 },
        },
      ],
    },
    {
      id: "head-sudden",
      prompt: "Did any of these start suddenly, within seconds or minutes?",
      kind: "single",
      showIf: { q: "main-concern", is: "head-nerves" },
      options: [
        { id: "thunderclap", label: "Yes: a sudden, severe headache, like the worst ever" },
        {
          id: "neuro-deficit",
          label: "Yes: sudden numbness, weakness, confusion or trouble seeing",
        },
        { id: "no", label: "No, it came on slowly or comes and goes" },
      ],
    },
    {
      id: "mood-safety",
      prompt:
        "In the past 2 weeks, have you had thoughts that you would be better off dead, or of hurting yourself?",
      help: "Your answers stay on this device. This helps us point you to the right support.",
      kind: "single",
      showIf: { q: "main-concern", is: "mood" },
      options: [
        { id: "yes-now", label: "Yes, and I am having those thoughts now" },
        { id: "yes-past", label: "Yes, but not right now" },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "stomach-signs",
      prompt: "Are you having any of these?",
      kind: "multi",
      showIf: { q: "main-concern", is: "stomach" },
      options: [
        { id: "blood", label: "Throwing up blood, or black or bloody poop" },
        { id: "severe-pain", label: "Severe belly pain that does not let up" },
        { id: "no-fluids", label: "Can't keep fluids down for 12 hours or more" },
        { id: "yellow", label: "Yellow skin or yellow whites of the eyes" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "heart-detail",
      prompt: "Which fits best?",
      kind: "single",
      showIf: { q: "main-concern", is: "heart" },
      options: [
        { id: "racing-now", label: "My heart is racing or skipping right now" },
        { id: "bp-very-high", label: "A blood pressure reading of 180/120 or higher" },
        { id: "swelling-breath", label: "Swollen legs, or short of breath when lying flat" },
        { id: "checkup", label: "A checkup, follow-up or test result" },
      ],
    },
    {
      id: "eye-sudden",
      prompt: "Is any of this happening with your eyes?",
      kind: "single",
      showIf: { q: "main-concern", is: "eyes" },
      options: [
        {
          id: "vision-loss",
          label: "Sudden vision loss, a dark curtain or shadow, or new flashes of light",
        },
        { id: "injury", label: "An eye injury or a chemical splash" },
        { id: "no", label: "No, none of this" },
      ],
    },
    {
      id: "urinary-signs",
      prompt: "Are you having any of these?",
      kind: "multi",
      showIf: { q: "main-concern", is: "urinary" },
      options: [
        { id: "fever-back", label: "Fever with pain in your back or side" },
        { id: "cant-pee", label: "Can't pee at all, or only a few drops" },
        { id: "blood", label: "Blood in your pee" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "breathing-detail",
      prompt: "Are you having any of these?",
      kind: "multi",
      showIf: { q: "main-concern", is: "breathing" },
      options: [
        { id: "blood", label: "Coughing up blood" },
        { id: "short-walking", label: "Short of breath walking across a room" },
        { id: "wheeze", label: "Wheezing (a whistling sound when breathing)" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "pregnancy",
      prompt: "Could you be pregnant?",
      kind: "single",
      showIf: { q: "main-concern", any: ["womens", "stomach", "urinary"] },
      options: [
        { id: "yes", label: "Yes, I am or might be pregnant" },
        { id: "not-sure", label: "I'm not sure" },
        { id: "no", label: "No" },
        { id: "not-applicable", label: "This does not apply to me" },
      ],
    },
    {
      id: "pregnancy-warning",
      prompt: "Are you having any of these?",
      kind: "multi",
      showIf: { q: "pregnancy", any: ["yes", "not-sure"] },
      options: [
        {
          id: "heavy-bleeding",
          label: "Heavy bleeding from the vagina (soaking a pad in an hour)",
        },
        { id: "severe-pain", label: "Severe belly pain or pain in the tip of the shoulder" },
        { id: "headache-vision", label: "Severe headache with blurry vision or sudden swelling" },
        { id: "less-movement", label: "Baby moving less than usual (later in pregnancy)" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "duration",
      prompt: "How long has this been going on?",
      kind: "single",
      options: [
        { id: "today", label: "Started today" },
        { id: "1-3-days", label: "1 to 3 days" },
        { id: "4-14-days", label: "4 days to 2 weeks" },
        { id: "2-6-weeks", label: "2 to 6 weeks" },
        { id: "over-6-weeks", label: "More than 6 weeks" },
      ],
    },
    {
      id: "severity",
      prompt: "How much is it bothering you right now?",
      kind: "single",
      display: "scale",
      options: [
        { id: "mild", label: "A little" },
        { id: "moderate", label: "Quite a bit" },
        { id: "severe", label: "A lot: hard to do normal things" },
        { id: "worst", label: "The worst I have ever felt" },
      ],
    },
    {
      id: "trend",
      prompt: "Is it changing?",
      kind: "single",
      options: [
        { id: "worse-fast", label: "Getting worse quickly (over hours)" },
        { id: "worse-slow", label: "Slowly getting worse" },
        { id: "same", label: "About the same" },
        { id: "better", label: "Getting better" },
      ],
    },
    {
      id: "fever",
      prompt: "Do you have a fever of 100.4°F (38°C) or higher?",
      kind: "single",
      options: [
        { id: "yes", label: "Yes" },
        { id: "no", label: "No" },
        { id: "unknown", label: "I haven't checked" },
      ],
    },
    {
      id: "health-risks",
      prompt: "Do any of these apply to you?",
      kind: "multi",
      options: [
        {
          id: "weak-immune",
          label: "Weak immune system (for example chemo, transplant, or steroid pills)",
        },
        { id: "diabetes", label: "Diabetes" },
        { id: "heart-lung", label: "Heart or lung disease" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "sudden-headache",
      when: { q: "head-sudden", is: "thunderclap" },
      level: "emergency",
      action: "call-911",
      title: "A sudden, severe headache needs emergency care",
      message:
        "Call 911 or have someone take you to the emergency room now. Do not drive yourself.",
      clinicalLabel: "Sudden-onset severe (thunderclap) headache",
    },
    {
      id: "sudden-neuro",
      when: { q: "head-sudden", is: "neuro-deficit" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Sudden numbness, weakness, confusion or trouble seeing can be a sign of a stroke. Call 911 now. Note the time it started.",
      clinicalLabel: "Sudden focal neurological symptoms",
    },
    {
      id: "suicidal-now",
      when: { q: "mood-safety", is: "yes-now" },
      level: "emergency",
      action: "call-988",
      title: "You deserve support right now",
      message:
        "Call or text 988 to reach the Suicide & Crisis Lifeline now, any time. If you are in danger or have hurt yourself, call 911.",
      clinicalLabel: "Current suicidal thoughts",
    },
    {
      id: "gi-bleed",
      when: { q: "stomach-signs", is: "blood" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Throwing up blood or having black or bloody poop needs care right away. Go to the nearest emergency room. If you feel faint, call 911.",
      clinicalLabel: "Hematemesis or melena/hematochezia",
    },
    {
      id: "very-high-bp",
      when: { q: "heart-detail", is: "bp-very-high" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A reading of 180/120 or higher should be checked today. If you also have chest pain, a bad headache, vision changes or weakness, call 911.",
      clinicalLabel: "BP ≥180/120 reported",
    },
    {
      id: "vision-loss",
      when: { q: "eye-sudden", any: ["vision-loss", "injury"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Sudden vision changes or an eye injury need care right away. For a chemical splash, rinse the eye with clean water for 15 minutes, then go. Call 911 if you can't get there safely.",
      clinicalLabel: "Sudden vision loss / eye injury",
    },
    {
      id: "pregnancy-emergency",
      when: { q: "pregnancy-warning", any: ["heavy-bleeding", "severe-pain", "headache-vision"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "These signs during a possible pregnancy need care right away. Go to the nearest emergency room. If you feel faint or the bleeding is very heavy, call 911.",
      clinicalLabel: "Pregnancy with bleeding, severe pain or headache/vision change",
    },
    {
      id: "suicidal-recent",
      when: { q: "mood-safety", is: "yes-past" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Please talk with someone today",
      message:
        "We suggest talking with a mental health professional today. You can call or text 988 any time, day or night.",
      clinicalLabel: "Recent suicidal thoughts (not current)",
    },
    {
      id: "gi-urgent",
      when: { q: "stomach-signs", any: ["severe-pain", "no-fluids"] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message: "Severe belly pain or not keeping fluids down should be checked today.",
      clinicalLabel: "Severe abdominal pain or unable to keep fluids down",
    },
    {
      id: "heart-urgent",
      when: { q: "heart-detail", any: ["racing-now", "swelling-breath"] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "This should be checked today. If you get chest pain, fainting or bad trouble breathing, call 911.",
      clinicalLabel: "Palpitations now, or edema/orthopnea",
    },
    {
      id: "urinary-urgent",
      when: { q: "urinary-signs", any: ["fever-back", "cant-pee"] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message: "Fever with back pain, or not being able to pee, should be checked today.",
      clinicalLabel: "Possible upper urinary infection or urinary retention",
    },
    {
      id: "breathing-urgent",
      when: { q: "breathing-detail", any: ["blood", "short-walking"] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message: "This should be checked today. If breathing becomes very hard, call 911.",
      clinicalLabel: "Hemoptysis or dyspnea on minimal exertion",
    },
    {
      id: "pregnancy-movement",
      when: { q: "pregnancy-warning", is: "less-movement" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Call your pregnancy care team now",
      message: "If your baby is moving less than usual, call your maternity unit or OB team today.",
      clinicalLabel: "Reduced fetal movements",
    },
    {
      id: "infant-fever",
      when: { allOf: [{ age: { lt: 1 } }, { q: "fever", is: "yes" }] },
      level: "urgent",
      action: "go-to-er",
      title: "A baby with a fever should be seen today",
      message:
        "A baby under 1 with a fever should be checked today. If the baby is under 3 months old, go to the emergency room now.",
      clinicalLabel: "Fever in an infant under 12 months",
    },
    {
      id: "fever-immune",
      when: {
        allOf: [
          { q: "fever", is: "yes" },
          { q: "health-risks", is: "weak-immune" },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message: "A fever with a weak immune system should be checked today. Call your care team.",
      clinicalLabel: "Fever with immunosuppression",
    },
  ],
  outcomes: [
    route(
      "dermatology",
      "dermatology",
      "See a dermatology (skin) clinician",
      "Your answers point to a skin, hair or nail concern. A dermatology team handles these. Answer a few skin questions next so the team can prepare.",
      { continueWith: "dermatology" },
    ),
    route(
      "weight-management",
      "weight-management",
      "See a weight-management clinician",
      "You asked about weight. A weight-management team can talk through options that are safe for you. A few more questions help them prepare.",
      { continueWith: "weight-management" },
    ),
    route(
      "orthopedics",
      "orthopedics",
      "See a bone and joint (orthopedics) clinician",
      "Your answers point to a bone, joint or muscle concern. An orthopedics or sports medicine team handles these.",
      { continueWith: "orthopedics" },
    ),
    route(
      "cardiology",
      "cardiology",
      "See a heart (cardiology) clinician",
      "Your answers point to a heart or blood pressure concern. A cardiology team, or your primary care team first, can check this.",
      { continueWith: "cardiology" },
    ),
    route(
      "ent",
      "ent",
      "See an ear, nose and throat clinician",
      "Your answers point to an ear, nose, sinus or throat concern. An ENT team handles these.",
      { continueWith: "ent" },
    ),
    route(
      "ophthalmology",
      "ophthalmology",
      "See an eye care clinician",
      "Your answers point to an eye or vision concern. An eye doctor (ophthalmologist or optometrist) can check this.",
      { continueWith: "ophthalmology" },
    ),
    route(
      "sleep-medicine",
      "sleep-medicine",
      "See a sleep medicine clinician",
      "Your answers point to a sleep concern. A sleep medicine team can look at snoring, sleepiness and trouble sleeping.",
      { continueWith: "sleep-medicine" },
    ),
    route(
      "gastroenterology",
      "gastroenterology",
      "See a digestive health clinician",
      "Your answers point to a stomach or bowel concern. Primary care or a gastroenterology team can check this.",
      { continueWith: "gastroenterology" },
    ),
    route(
      "neurology",
      "neurology",
      "See a brain and nerve (neurology) clinician",
      "Your answers point to a headache, dizziness, numbness or memory concern. Primary care or a neurology team can check this.",
      { continueWith: "neurology" },
    ),
    route(
      "mental-health",
      "mental-health",
      "Talk with a mental health professional",
      "Your answers point to mood, stress or worry. A mental health professional or your primary care team can help you find support.",
      {
        prepare: ["You can call or text 988 any time, day or night, if things get worse."],
        continueWith: "mental-health",
      },
    ),
    route(
      "pulmonology",
      "pulmonology",
      "See a clinician about your breathing",
      "Your answers point to a cough or breathing concern. Primary care can check this first and involve a lung team if needed.",
      { continueWith: "lungs" },
    ),
    route(
      "urology",
      "urology",
      "See a clinician about your bladder or kidneys",
      "Your answers point to a urinary concern. Primary care or a urology team can check this.",
      { continueWith: "urology" },
    ),
    route(
      "obgyn",
      "obgyn",
      "See a women's health (OB/GYN) clinician",
      "Your answers point to a women's health or pregnancy concern. An OB/GYN team handles these.",
      { continueWith: "womens-health" },
    ),
    route(
      "pediatrics",
      "pediatrics",
      "See a children's health (pediatrics) clinician",
      "This is for a child. A pediatric team is the best first stop for children's health concerns.",
      { continueWith: "pediatrics" },
    ),
    route(
      "urgent-care",
      "urgent-care",
      "Be seen today at urgent care",
      "Your answers suggest a problem that started recently and is bothering you a lot. Urgent care, or a same-day visit with your own clinic, is the right place today.",
      { urgency: "same-day", continueWith: "urgent-care" },
    ),
    route(
      "endocrinology",
      "endocrinology",
      "See a diabetes and hormone (endocrinology) clinician",
      "Your answers point to a blood sugar, thyroid or hormone concern. Primary care or an endocrinology team can check this.",
      { continueWith: "diabetes-hormones" },
    ),
    route(
      "allergy",
      "allergy",
      "See an allergy clinician",
      "Your answers point to an allergy concern. An allergy team, or primary care first, can help find what triggers it.",
      { continueWith: "allergy" },
    ),
    route(
      "dental",
      "dental",
      "See a dentist",
      "Your answers point to a teeth, gum or mouth concern. A dental team handles these.",
      { continueWith: "dental" },
    ),
    route(
      "er-check",
      "urgent-care",
      "Check whether you need the ER or urgent care",
      "A few quick questions can help you decide between the emergency room, urgent care today, or a visit with your own clinic.",
      { urgency: "same-day", continueWith: "er-or-urgent-care" },
    ),
    route(
      "primary-care",
      "primary-care",
      "See your primary care clinician",
      "Primary care is a good first stop. They can check this and refer you to a specialist if needed.",
    ),
  ],
  routing: [
    {
      when: {
        allOf: [
          { age: { lt: 18 } },
          { q: "main-concern", any: ["checkup", "breathing", "stomach"] },
          { not: { q: "other-concern", any: ["teeth", "not-sure-er"] } },
        ],
      },
      outcome: "pediatrics",
      reason: "Under 18: a pediatric team is the best first stop.",
    },
    {
      when: {
        allOf: [
          { q: "severity", any: ["severe", "worst"] },
          { q: "duration", any: ["today", "1-3-days"] },
        ],
      },
      outcome: "urgent-care",
      urgencyAtLeast: "same-day",
      reason: "Severe symptoms that started in the last few days are best seen today.",
    },
    {
      when: { q: "severity", is: "worst" },
      urgencyAtLeast: "same-day",
      reason: "Worst symptoms ever felt.",
    },
    {
      when: { q: "severity", is: "severe" },
      urgencyAtLeast: "within-days",
      reason: "Severe symptoms.",
    },
    {
      when: { q: "trend", is: "worse-fast" },
      urgencyAtLeast: "same-day",
      reason: "Getting worse quickly.",
    },
    {
      when: { allOf: [{ age: { gte: 65 } }, { q: "fever", is: "yes" }] },
      urgencyAtLeast: "same-day",
      reason: "Fever at age 65 or older.",
    },
    {
      when: {
        allOf: [{ age: { gte: 75 } }, { q: "severity", any: ["moderate", "severe", "worst"] }],
      },
      urgencyAtLeast: "within-days",
      reason: "Age 75 or older with moderate or worse symptoms.",
    },
    {
      when: {
        allOf: [
          { q: "pregnancy", any: ["yes", "not-sure"] },
          { q: "main-concern", any: ["stomach", "urinary"] },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Possible pregnancy with stomach or urinary symptoms.",
    },
    {
      when: {
        anyOf: [
          { q: "stomach-signs", is: "yellow" },
          { q: "urinary-signs", is: "blood" },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Yellowing of skin/eyes or blood in urine reported.",
    },
    {
      when: {
        allOf: [
          { q: "fever", is: "yes" },
          { q: "health-risks", any: ["diabetes", "heart-lung"] },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Fever with a chronic condition.",
    },
  ],
  fallbackOutcome: "primary-care",
});
