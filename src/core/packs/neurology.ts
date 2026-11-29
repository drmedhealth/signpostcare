/**
 * Neurology (brain & nerves) intake. Time-critical patterns come first: the
 * AHA/ASA stroke and TIA warning signs (a deficit that went away still gets
 * 911, because a TIA is a warning that a stroke may follow), the SNOOP
 * headache red flags (thunderclap, fever with stiff neck, head injury, new
 * pattern over 50, pregnancy, weakened immune system) and a first seizure.
 * Progressive weakness and rising numbness get the ER because spreading
 * weakness can reach the breathing muscles within hours to days.
 */
import type { Condition, Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

/** A headache that is new or has changed (not the person's usual pattern). */
const NEW_HEADACHE: Condition = { q: "headache-onset", any: ["new-days", "changed"] };

/**
 * Same-day patterns. Shared by the urgent red flags (which set the urgency
 * floor) and the routing rule that sends these people to a "be seen today"
 * outcome, so the outcome title never contradicts the urgency.
 */
const SAME_DAY: Condition = {
  anyOf: [
    { allOf: [{ age: { gte: 50 } }, NEW_HEADACHE] },
    { q: "headache-features", any: ["jaw-scalp-vision", "pregnant", "weak-immune"] },
    { allOf: [{ q: "neuro-history", is: "blood-thinner" }, NEW_HEADACHE] },
    { q: "onset", any: ["sudden-past", "days-worse"] },
    { q: "seizure-detail", is: "first-older" },
    { q: "memory-detail", is: "sudden-days" },
  ],
};

export const neurologyPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "neurology",
  version: "1.0.0",
  title: "Brain & nerves",
  specialty: "neurology",
  tagline:
    "Headaches, numbness, dizziness, memory or seizures: find the right brain and nerve care.",
  audience: "adult",
  icon: "Brain",
  accent: SPECIALTIES.neurology.color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title:
          "2021 AHA/ASA Guideline for the Prevention of Stroke in Patients With Stroke and Transient Ischemic Attack",
      },
      {
        title:
          "Do TP et al. Red and orange flags for secondary headaches in clinical practice: SNNOOP10 list. Neurology 2019",
      },
      {
        title:
          "International Headache Society: ICHD-3 International Classification of Headache Disorders",
      },
      {
        title:
          "AAN/AES Guideline: Management of an Unprovoked First Seizure in Adults (Krumholz et al., Neurology 2015)",
      },
      { title: "NICE NG127: Suspected neurological conditions: recognition and referral (2019)" },
    ],
  },
  questions: [
    {
      id: "neuro-now",
      prompt: "In the last day, have you had any of these?",
      help: "Choose all that apply. Count it even if it went away.",
      kind: "multi",
      display: "cards",
      options: [
        {
          id: "thunderclap",
          label: "A sudden, very bad headache that hit its worst within a minute",
          hint: "Like the worst headache of your life",
          icon: "Zap",
        },
        {
          id: "fever-stiff-neck",
          label: "Headache with fever and a stiff neck",
          hint: "Or a new rash with the headache",
          icon: "Thermometer",
        },
        {
          id: "deficit",
          label: "New weakness, numbness, vision loss or trouble speaking",
          hint: "Even if it lasted only a few minutes and went away",
          icon: "Brain",
        },
        {
          id: "head-injury",
          label: "A headache, throwing up or confusion after hitting your head",
          icon: "TriangleAlert",
        },
        {
          id: "first-seizure",
          label: "A first-ever seizure, even if it has stopped",
          icon: "Zap",
        },
        {
          id: "balance",
          label: "Sudden loss of balance, or suddenly can't walk straight",
          icon: "PersonStanding",
        },
        { id: "none", label: "None of these", exclusive: true, icon: "Check" },
      ],
    },
    {
      id: "neuro-reason",
      prompt: "What is the main reason for your visit?",
      kind: "single",
      display: "cards",
      options: [
        { id: "headache", label: "Headaches", icon: "Brain", score: { "neuro-headache": 2 } },
        {
          id: "numbness",
          label: "Numbness, tingling or pins and needles",
          icon: "Hand",
          score: { "neuro-soon": 2 },
        },
        {
          id: "weakness",
          label: "Weakness in an arm, leg or face",
          icon: "Accessibility",
          score: { "neuro-soon": 3 },
        },
        {
          id: "dizziness",
          label: "Dizziness or a spinning feeling",
          icon: "Repeat",
          score: { "neuro-soon": 1 },
        },
        {
          id: "seizures",
          label: "Seizures, spells or blackouts",
          icon: "Zap",
          score: { "neuro-soon": 2 },
        },
        {
          id: "memory",
          label: "Memory or thinking changes",
          icon: "CircleHelp",
          score: { "neuro-routine": 2 },
        },
        {
          id: "tremor",
          label: "Shaking, stiffness or slow movement",
          icon: "Waves",
          score: { "neuro-routine": 3 },
        },
        {
          id: "nerve-pain",
          label: "Pain shooting from the neck down an arm, or from the back down a leg",
          icon: "Bone",
          score: { orthopedics: 2, "neuro-routine": 1 },
        },
        {
          id: "follow-up",
          label: "Follow-up for a known brain or nerve condition",
          icon: "ClipboardList",
          score: { "neuro-routine": 3 },
        },
      ],
    },
    // --- headache --------------------------------------------------------
    {
      id: "headache-onset",
      prompt: "How long have you had headaches like this?",
      kind: "single",
      showIf: { q: "neuro-reason", is: "headache" },
      options: [
        {
          id: "new-days",
          label: "They are new, starting in the last few days or weeks",
          score: { "neuro-soon": 3 },
        },
        {
          id: "changed",
          label: "I've had headaches a long time, but they feel different or much worse now",
          score: { "neuro-soon": 3 },
        },
        {
          id: "long-stable",
          label: "The same kind of headaches for months or years",
          score: { "neuro-headache": 1 },
        },
      ],
    },
    {
      id: "headache-features",
      prompt: "Do any of these fit your headaches?",
      kind: "multi",
      showIf: { q: "neuro-reason", is: "headache" },
      options: [
        {
          id: "jaw-scalp-vision",
          label: "Jaw pain when chewing, a sore scalp, or blurry or double vision",
        },
        { id: "pregnant", label: "I'm pregnant or gave birth in the last 6 weeks" },
        {
          id: "weak-immune",
          label: "I have cancer, HIV, or another reason for a weak immune system",
        },
        {
          id: "wakes-me",
          label: "They wake me up, or are worst when I first get up",
          score: { "neuro-soon": 2 },
        },
        {
          id: "cough-strain",
          label: "They start when I cough, sneeze, strain or exercise",
          score: { "neuro-soon": 2 },
        },
        {
          id: "aura",
          label: "Flashing lights or zigzag lines before the headache that pass within an hour",
          score: { "neuro-headache": 1 },
        },
        {
          id: "light-sound-nausea",
          label: "Light or noise bother me, or I feel sick to my stomach",
          score: { "neuro-headache": 1 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "headache-days",
      prompt: "On how many days a month do you get a headache?",
      kind: "single",
      showIf: { q: "neuro-reason", is: "headache" },
      options: [
        { id: "under-4", label: "Fewer than 4 days", score: { "primary-care": 3 } },
        { id: "4-14", label: "4 to 14 days", score: { "neuro-headache": 2 } },
        { id: "15-plus", label: "15 days or more", score: { "neuro-headache": 3 } },
      ],
    },
    {
      id: "headache-relievers",
      prompt: "How many days a week do you take something for the headaches?",
      help: "Count any pain reliever or headache medicine, from a store or a prescription.",
      kind: "single",
      showIf: { q: "neuro-reason", is: "headache" },
      options: [
        { id: "0-2", label: "2 days a week or fewer" },
        { id: "3-plus", label: "3 days a week or more", score: { "neuro-headache": 2 } },
      ],
    },
    // --- numbness / weakness --------------------------------------------
    {
      id: "onset",
      prompt: "How did the numbness or weakness start?",
      kind: "single",
      showIf: { q: "neuro-reason", any: ["numbness", "weakness"] },
      options: [
        { id: "sudden-today", label: "Suddenly, within the last day" },
        { id: "sudden-past", label: "Suddenly, more than a day ago" },
        { id: "days-worse", label: "Over a few days, and it is getting worse" },
        {
          id: "slow",
          label: "Slowly, over weeks or months",
          score: { "neuro-routine": 2 },
        },
        { id: "comes-goes", label: "It comes and goes", score: { "neuro-soon": 1 } },
      ],
    },
    {
      id: "nerve-detail",
      prompt: "Do any of these apply?",
      kind: "multi",
      showIf: { q: "neuro-reason", any: ["numbness", "weakness", "nerve-pain"] },
      options: [
        {
          id: "rising-legs",
          label: "Weakness or tingling in both legs that is spreading upward",
        },
        {
          id: "bladder-saddle",
          label: "New trouble controlling pee or poop, or numbness between the legs",
        },
        { id: "swallow-breath", label: "Trouble swallowing, or my breathing feels weak" },
        {
          id: "hand-night",
          label: "Only in my fingers or hand, and worse at night",
          score: { "neuro-routine": 2, orthopedics: 1 },
        },
        {
          id: "both-feet",
          label: "Both feet, coming on slowly",
          score: { "neuro-routine": 2 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    // --- dizziness --------------------------------------------------------
    {
      id: "dizzy-detail",
      prompt: "What is the dizziness like?",
      kind: "single",
      showIf: { q: "neuro-reason", is: "dizziness" },
      options: [
        {
          id: "sudden-constant",
          label: "It started suddenly today, won't stop, and it is hard to walk",
        },
        {
          id: "positional",
          label: "The room spins for less than a minute when I roll over or look up",
          score: { ent: 3 },
        },
        {
          id: "ear",
          label: "It comes with hearing loss, ringing or fullness in one ear",
          score: { ent: 4 },
        },
        {
          id: "standing",
          label: "Lightheaded when I stand up",
          score: { "primary-care": 3 },
        },
        {
          id: "on-off",
          label: "On and off for weeks, no clear trigger",
          score: { "neuro-soon": 2 },
        },
      ],
    },
    // --- seizures ---------------------------------------------------------
    {
      id: "seizure-detail",
      prompt: "Which best describes the seizures or spells?",
      kind: "single",
      showIf: { q: "neuro-reason", is: "seizures" },
      options: [
        {
          id: "first-older",
          label: "A first-ever seizure more than a day ago that hasn't been checked yet",
        },
        {
          id: "known-more",
          label: "I have known seizures and they are happening more often",
          score: { "neuro-soon": 3 },
        },
        {
          id: "known-stable",
          label: "I have known seizures and they are under control",
          score: { "neuro-routine": 4 },
        },
        {
          id: "staring",
          label: "Staring spells or blank moments that others notice",
          score: { "neuro-soon": 2 },
        },
        {
          id: "unsure-faint",
          label: "I'm not sure if it was a seizure or fainting",
          score: { "neuro-soon": 2 },
        },
      ],
    },
    // --- memory -----------------------------------------------------------
    {
      id: "memory-detail",
      prompt: "How have the memory or thinking changes come on?",
      kind: "single",
      showIf: { q: "neuro-reason", is: "memory" },
      options: [
        { id: "sudden-days", label: "Suddenly, or over just a few days" },
        {
          id: "slow-months",
          label: "Slowly, over months or years, and others have noticed",
          score: { "neuro-routine": 2 },
        },
        {
          id: "mild",
          label: "Mild forgetting, and I can still do everything I need to",
          score: { "primary-care": 3 },
        },
      ],
    },
    // --- everyone ---------------------------------------------------------
    {
      id: "neuro-impact",
      prompt: "How much is this getting in the way of daily life?",
      kind: "single",
      display: "scale",
      options: [
        { id: "a-little", label: "A little" },
        { id: "some", label: "Some days I have to stop what I'm doing" },
        { id: "a-lot", label: "A lot: I miss work, school or plans often" },
      ],
    },
    {
      id: "neuro-history",
      prompt: "Do any of these apply to you?",
      kind: "multi",
      options: [
        { id: "past-stroke", label: "A past stroke or mini-stroke" },
        { id: "blood-thinner", label: "I take a blood thinner" },
        { id: "diabetes", label: "Diabetes" },
        { id: "known-migraine", label: "A clinician has told me I get migraines" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "neuro-thunderclap",
      when: { q: "neuro-now", is: "thunderclap" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "A sudden, very bad headache needs emergency care right away, even if it is easing. Call 911. Do not drive yourself.",
      clinicalLabel: "Thunderclap headache (peak within 1 minute)",
    },
    {
      id: "neuro-deficit",
      when: {
        anyOf: [
          { q: "neuro-now", is: "deficit" },
          { q: "onset", is: "sudden-today" },
        ],
      },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Sudden weakness, numbness, vision loss or trouble speaking can be a warning sign of a stroke, even if it went away. Call 911 now. Note the time it started. Do not drive yourself.",
      clinicalLabel: "Acute focal deficit within 24 h (stroke/TIA)",
    },
    {
      id: "neuro-balance",
      when: {
        anyOf: [
          { q: "neuro-now", is: "balance" },
          { q: "dizzy-detail", is: "sudden-constant" },
        ],
      },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Sudden loss of balance or constant dizziness that makes it hard to walk needs emergency care. Call 911 now and sit or lie down while you wait.",
      clinicalLabel: "Acute vertigo/ataxia (posterior circulation concern)",
    },
    {
      id: "neuro-breathing-weak",
      when: { q: "nerve-detail", is: "swallow-breath" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message: "Weakness with trouble swallowing or breathing needs emergency care. Call 911 now.",
      clinicalLabel: "Bulbar or respiratory weakness",
    },
    {
      id: "neuro-meningism",
      when: { q: "neuro-now", is: "fever-stiff-neck" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A headache with fever and a stiff neck needs to be checked in an emergency room right away. If the person is very sleepy, confused or has a new rash, call 911.",
      clinicalLabel: "Headache with fever and neck stiffness",
    },
    {
      id: "neuro-head-injury",
      when: { q: "neuro-now", is: "head-injury" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Headache, throwing up or confusion after a head injury should be checked in an emergency room now. Call 911 if the person is hard to wake, has a seizure or gets worse. Do not drive yourself.",
      clinicalLabel: "Headache/vomiting/confusion after head trauma",
    },
    {
      id: "neuro-first-seizure",
      when: { q: "neuro-now", is: "first-seizure" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A first seizure should be checked in an emergency room today, even if the person feels fine now. Call 911 if another seizure starts or one lasts more than 5 minutes. Do not drive.",
      clinicalLabel: "First unprovoked seizure within 24 h",
    },
    {
      id: "neuro-rising-weakness",
      when: { q: "nerve-detail", is: "rising-legs" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Weakness or tingling that is spreading up both legs needs to be checked in an emergency room now. Call 911 if breathing or swallowing gets hard.",
      clinicalLabel: "Ascending bilateral weakness/paresthesia",
    },
    {
      id: "neuro-cord-compression",
      when: { q: "nerve-detail", is: "bladder-saddle" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "New trouble controlling your bladder or bowels, or numbness between the legs, needs emergency care now. Go to the nearest emergency room.",
      clinicalLabel: "Sphincter disturbance or saddle anesthesia",
    },
    {
      id: "neuro-new-headache-50",
      when: { allOf: [{ age: { gte: 50 } }, NEW_HEADACHE] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A new or different headache that starts at age 50 or older should be checked today. Call 911 if it becomes sudden and severe, or you get weakness, numbness or trouble speaking.",
      clinicalLabel: "New/changed headache pattern, age 50+",
    },
    {
      id: "neuro-headache-jaw-vision",
      when: { q: "headache-features", is: "jaw-scalp-vision" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "Headache with jaw pain when chewing, a sore scalp or vision changes should be checked today, because it can affect eyesight. Go to an emergency room if vision gets worse.",
      clinicalLabel: "Headache with jaw claudication, scalp tenderness or visual symptoms",
    },
    {
      id: "neuro-headache-pregnancy",
      when: { q: "headache-features", is: "pregnant" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A headache during pregnancy or in the weeks after birth should be checked today. Call your pregnancy care team now. Call 911 for vision changes, swelling of the face or hands with headache, or a seizure.",
      clinicalLabel: "Headache in pregnancy or postpartum",
    },
    {
      id: "neuro-headache-immune",
      when: { q: "headache-features", is: "weak-immune" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A headache with a weak immune system or cancer should be checked today. Go to an emergency room if you get a fever, confusion or a stiff neck.",
      clinicalLabel: "Headache with immunosuppression or cancer",
    },
    {
      id: "neuro-headache-anticoagulant",
      when: { allOf: [{ q: "neuro-history", is: "blood-thinner" }, NEW_HEADACHE] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A new or different headache while taking a blood thinner should be checked today. Call 911 if it becomes severe, or you feel sleepy, confused or weak.",
      clinicalLabel: "New headache on anticoagulation",
    },
    {
      id: "neuro-deficit-recent",
      when: { q: "onset", any: ["sudden-past", "days-worse"] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "Weakness or numbness that came on suddenly in recent days, or is getting worse, should be checked today. Call 911 if it spreads, or you get trouble speaking, seeing, swallowing or breathing.",
      clinicalLabel: "Recent sudden or progressive focal deficit",
    },
    {
      id: "neuro-first-seizure-older",
      when: { q: "seizure-detail", is: "first-older" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A first seizure that hasn't been checked should be looked at today. Please do not drive until a clinician says it is safe. Call 911 if another seizure happens.",
      clinicalLabel: "First seizure >24 h ago, not yet evaluated",
    },
    {
      id: "neuro-acute-confusion",
      when: { q: "memory-detail", is: "sudden-days" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "Memory or thinking changes that come on over days should be checked today. Call 911 if the person becomes very confused, very sleepy or hard to wake.",
      clinicalLabel: "Subacute cognitive change (days)",
    },
  ],
  outcomes: [
    {
      id: "neuro-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today",
      explanation:
        "Your answers suggest this should be checked today, at urgent care, a same-day neurology slot or an emergency room. If anything gets suddenly worse, call 911.",
      prepare: [
        "Write down when it started and what has changed since.",
        "Bring a list of your medicines.",
        "Bring someone with you if you can. Please don't drive yourself.",
      ],
    },
    {
      id: "neuro-soon",
      specialty: "neurology",
      urgency: "within-days",
      title: "See a neurology clinician within a few days",
      explanation:
        "Your answers suggest a brain and nerve team should look at this soon. If you can't get a neurology visit quickly, start with primary care.",
      prepare: [
        "Write down when it happens, how long it lasts and what makes it better or worse.",
        "Bring a list of your medicines.",
        "If someone saw a spell, ask them to come or to write down what they saw.",
      ],
    },
    {
      id: "neuro-headache",
      specialty: "neurology",
      urgency: "routine",
      title: "Book a headache visit with neurology",
      explanation:
        "Your answers fit a regular visit with a neurology or headache clinic. They can help find your triggers and a plan for frequent headaches.",
      prepare: [
        "Keep a headache diary for 2–4 weeks: days, how bad, how long, and what you took.",
        "Bring a list of everything you take for headaches.",
      ],
    },
    {
      id: "neuro-routine",
      specialty: "neurology",
      urgency: "routine",
      title: "Book a neurology visit",
      explanation: "Your answers fit a regular appointment with a neurology team.",
      prepare: [
        "Bring past scans, nerve tests or clinic letters, if any.",
        "Bring a list of your medicines.",
        "A family member who has noticed changes can be helpful at the visit.",
      ],
    },
    {
      id: "ent",
      specialty: "ent",
      urgency: "routine",
      title: "See an ear, nose and throat clinician",
      explanation:
        "Dizziness that comes with ear symptoms or head movements often starts in the inner ear. An ear, nose and throat team is a good place to start.",
      prepare: ["Note what brings the dizziness on and how long each spell lasts."],
      continueWith: "ent",
    },
    {
      id: "orthopedics",
      specialty: "orthopedics",
      urgency: "routine",
      title: "See a spine or orthopedics clinician",
      explanation:
        "Pain that shoots from the neck or back into a limb often comes from the spine. A spine or orthopedics team, or primary care, is a good first stop.",
      prepare: ["Note which movements make the pain better or worse."],
      continueWith: "orthopedics",
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Your primary care team is a good first stop for this. They can refer you to neurology if needed.",
      prepare: ["Bring a list of your medicines."],
    },
  ],
  routing: [
    {
      when: SAME_DAY,
      outcome: "neuro-today",
      urgencyAtLeast: "same-day",
      reason: "Headache, weakness, seizure or thinking pattern that needs a same-day check.",
    },
    {
      when: { q: "dizzy-detail", is: "ear" },
      outcome: "ent",
      urgencyAtLeast: "within-days",
      reason: "Dizziness with one-sided ear symptoms (sudden hearing loss is time-sensitive).",
    },
    {
      when: NEW_HEADACHE,
      outcome: "neuro-soon",
      reason: "New or changed headache pattern.",
    },
    {
      when: { q: "headache-features", any: ["wakes-me", "cough-strain"] },
      outcome: "neuro-soon",
      reason: "Headache that wakes from sleep or is set off by coughing or straining.",
    },
    {
      when: { q: "neuro-reason", is: "weakness" },
      urgencyAtLeast: "within-days",
      reason: "New weakness should be seen within days.",
    },
    {
      when: { q: "neuro-impact", is: "a-lot" },
      urgencyAtLeast: "within-days",
      reason: "Symptoms are disrupting daily life a lot.",
    },
  ],
  fallbackOutcome: "neuro-soon",
});
