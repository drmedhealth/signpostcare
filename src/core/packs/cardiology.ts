/**
 * Cardiology intake with a heavy emergency screen: chest pain patterns that
 * the 2021 AHA/ACC guideline treats as possible acute coronary syndrome
 * (rest pain, new or accelerating pain) stop the flow and send to the ER.
 */
import type { Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

export const cardiologyPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "cardiology",
  version: "1.0.0",
  title: "Heart & blood pressure",
  specialty: "cardiology",
  tagline:
    "Racing heart, blood pressure, swelling or chest discomfort: get to the right care, fast.",
  audience: "adult",
  icon: "HeartPulse",
  accent: SPECIALTIES.cardiology.color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title:
          "2021 AHA/ACC/ASE/CHEST/SAEM/SCCT/SCMR Guideline for the Evaluation and Diagnosis of Chest Pain",
      },
      {
        title:
          "2017 ACC/AHA Guideline for the Prevention, Detection, Evaluation and Management of High Blood Pressure in Adults",
      },
      {
        title:
          "2017 ACC/AHA/HRS Guideline for the Evaluation and Management of Patients With Syncope",
      },
      {
        title:
          "2023 ACC/AHA/ACCP/HRS Guideline for the Diagnosis and Management of Atrial Fibrillation",
      },
    ],
  },
  questions: [
    {
      id: "cardio-now",
      prompt: "In the last hour, have you had any of these?",
      kind: "multi",
      options: [
        {
          id: "pressure-5min",
          label:
            "Pressure, squeezing or pain in the chest, arm, jaw or back lasting more than 5 minutes",
        },
        { id: "breathless-rest", label: "Short of breath while resting or lying flat" },
        { id: "racing-faint", label: "Fast or pounding heartbeat with feeling faint or dizzy" },
        { id: "cold-sweat", label: "Cold sweat with nausea or a feeling something is very wrong" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "cardio-reason",
      prompt: "What is the main reason for your visit?",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "chest-comes-goes",
          label: "Chest discomfort that comes and goes (not right now)",
          score: { "cardio-soon": 3 },
        },
        {
          id: "palpitations",
          label: "Heart racing, fluttering or skipping beats",
          score: { "cardio-soon": 2 },
        },
        {
          id: "blood-pressure",
          label: "High blood pressure readings",
          score: { "primary-care": 2, "cardio-routine": 1 },
        },
        { id: "swelling", label: "Swelling in the legs or ankles", score: { "cardio-soon": 2 } },
        {
          id: "breathless-activity",
          label: "Getting short of breath with activity",
          score: { "cardio-soon": 2 },
        },
        {
          id: "fainted",
          label: "I fainted or nearly fainted recently",
          score: { "cardio-soon": 3 },
        },
        {
          id: "follow-up",
          label: "Follow-up for a known heart condition",
          score: { "cardio-routine": 3 },
        },
        {
          id: "test-result",
          label: "An abnormal heart test or a referral",
          score: { "cardio-routine": 3 },
        },
        {
          id: "prevention",
          label: "Checking my heart risk (cholesterol, family history)",
          score: { "cardio-routine": 2, "primary-care": 1 },
        },
      ],
    },
    {
      id: "chest-pattern",
      prompt: "When does the chest discomfort happen?",
      kind: "single",
      showIf: { q: "cardio-reason", is: "chest-comes-goes" },
      options: [
        { id: "at-rest", label: "At rest, or it wakes me from sleep" },
        {
          id: "new-worse",
          label: "It is new in the last 2 days, or happening more often or more easily",
        },
        {
          id: "exertion-stable",
          label: "Only with effort, eases with rest, and has not changed for weeks",
        },
        { id: "breathing-touch", label: "Only when I breathe in deeply or press on my chest" },
        { id: "not-sure", label: "I'm not sure" },
      ],
    },
    {
      id: "bp-reading",
      prompt: "What were your recent blood pressure readings?",
      help: "Use the top number (systolic) and bottom number (diastolic).",
      kind: "single",
      showIf: { q: "cardio-reason", is: "blood-pressure" },
      options: [
        { id: "180-120", label: "Top 180 or higher, or bottom 120 or higher" },
        {
          id: "160-179",
          label: "Top 160 to 179, or bottom 100 to 119",
          score: { "primary-care": 1 },
        },
        {
          id: "130-159",
          label: "Top 130 to 159, or bottom 80 to 99",
          score: { "primary-care": 1 },
        },
        { id: "unknown", label: "I don't know the numbers" },
      ],
    },
    {
      id: "bp-symptoms",
      prompt: "With that high reading, do you have any of these?",
      kind: "multi",
      showIf: { q: "bp-reading", is: "180-120" },
      options: [
        { id: "headache", label: "Severe headache" },
        { id: "vision", label: "Blurry vision or vision changes" },
        { id: "confusion-weakness", label: "Confusion, weakness or numbness" },
        { id: "chest-breath", label: "Chest pain or short of breath" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "faint-when",
      prompt: "What happened around the time you fainted or nearly fainted?",
      kind: "single",
      showIf: { q: "cardio-reason", is: "fainted" },
      options: [
        { id: "exertion", label: "It happened during exercise or effort" },
        { id: "palpitations-first", label: "My heart was racing or pounding just before" },
        { id: "no-warning", label: "No warning, or I was lying down" },
        {
          id: "standing-heat",
          label: "After standing up fast, in heat, or seeing blood",
          score: { "primary-care": 2 },
        },
        { id: "not-sure", label: "I'm not sure" },
      ],
    },
    {
      id: "palp-detail",
      prompt: "What best describes the heartbeat feeling?",
      kind: "single",
      showIf: { q: "cardio-reason", is: "palpitations" },
      options: [
        { id: "ongoing-now", label: "It is happening now and won't settle" },
        { id: "episodes-long", label: "Episodes that last more than a few minutes" },
        {
          id: "brief-skips",
          label: "Brief skips or flutters, seconds at a time",
          score: { "cardio-routine": 3 },
        },
      ],
    },
    {
      id: "swelling-detail",
      prompt: "Tell us about the swelling.",
      kind: "multi",
      showIf: { q: "cardio-reason", is: "swelling" },
      options: [
        { id: "one-leg", label: "Only one leg, and it is warm or painful" },
        {
          id: "weight-gain",
          label: "Gained more than 2–3 lb (1 kg) in a day or 5 lb (2 kg) in a week",
        },
        { id: "breathless-flat", label: "Short of breath lying flat or waking up breathless" },
        {
          id: "both-mild",
          label: "Both ankles, mild, no other changes",
          score: { "primary-care": 2 },
        },
      ],
    },
    {
      id: "breath-level",
      prompt: "How much activity brings on the shortness of breath?",
      kind: "single",
      showIf: { q: "cardio-reason", is: "breathless-activity" },
      options: [
        { id: "minimal", label: "Getting dressed, or walking across a room" },
        { id: "one-flight", label: "One flight of stairs or one block" },
        { id: "heavy", label: "Only hard exercise", score: { "cardio-routine": 2 } },
      ],
    },
    {
      id: "cardio-history",
      prompt: "Do any of these apply to you?",
      kind: "multi",
      options: [
        { id: "heart-attack-stent", label: "Past heart attack, stent or bypass" },
        { id: "heart-failure", label: "Heart failure or weak heart" },
        { id: "afib", label: "Irregular heartbeat (like atrial fibrillation)" },
        { id: "diabetes", label: "Diabetes" },
        { id: "smoke", label: "I smoke or vape" },
        {
          id: "family-early",
          label: "A parent, brother or sister had heart disease young (before 55–65)",
        },
        { id: "pregnant", label: "Pregnant or gave birth in the last 6 weeks" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "cardio-acs-now",
      when: { q: "cardio-now", any: ["pressure-5min", "cold-sweat"] },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "These can be signs of a heart attack. Call 911 now. Do not drive yourself. Unlock your door and sit down while you wait.",
      clinicalLabel: "Ongoing/recent chest pain >5 min or diaphoresis with nausea",
    },
    {
      id: "cardio-breathless-rest",
      when: { q: "cardio-now", is: "breathless-rest" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message: "Being short of breath at rest needs emergency care. Call 911 now.",
      clinicalLabel: "Dyspnea at rest / orthopnea now",
    },
    {
      id: "cardio-arrhythmia-unstable",
      when: { q: "cardio-now", is: "racing-faint" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "A racing heartbeat with feeling faint needs emergency care. Call 911 now and sit or lie down.",
      clinicalLabel: "Palpitations with presyncope",
    },
    {
      id: "cardio-unstable-pattern",
      when: { q: "chest-pattern", any: ["at-rest", "new-worse"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Chest discomfort at rest, or that is new or getting worse, needs to be checked today in an emergency room. If it is happening now, call 911.",
      clinicalLabel: "Rest, new-onset or accelerating chest pain",
    },
    {
      id: "cardio-hypertensive-emergency",
      when: { q: "bp-symptoms", any: ["headache", "vision", "confusion-weakness", "chest-breath"] },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message: "Very high blood pressure with these symptoms needs emergency care. Call 911 now.",
      clinicalLabel: "BP ≥180/120 with symptoms",
    },
    {
      id: "cardio-exertional-syncope",
      when: { q: "faint-when", any: ["exertion", "palpitations-first", "no-warning"] },
      level: "urgent",
      action: "go-to-er",
      title: "Be checked today",
      message:
        "Fainting during effort, after a racing heartbeat, or without warning should be checked today. An emergency room is the safest place. Do not drive until you are checked.",
      clinicalLabel: "High-risk syncope features",
    },
    {
      id: "cardio-severe-htn",
      when: {
        allOf: [
          { q: "bp-reading", is: "180-120" },
          { q: "bp-symptoms", is: "none" },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A reading of 180/120 or higher should be checked today, even without symptoms. Call 911 if you get chest pain, headache, vision changes or weakness.",
      clinicalLabel: "BP ≥180/120 without symptoms",
    },
    {
      id: "cardio-palp-ongoing",
      when: { q: "palp-detail", is: "ongoing-now" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A heartbeat feeling that won't settle should be checked today. Call 911 if you feel faint, get chest pain or trouble breathing.",
      clinicalLabel: "Sustained palpitations now",
    },
    {
      id: "cardio-heart-failure-signs",
      when: { q: "swelling-detail", any: ["weight-gain", "breathless-flat"] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "Fast weight gain or breathlessness lying flat should be checked today. Call your heart team.",
      clinicalLabel: "Rapid weight gain or orthopnea/PND",
    },
    {
      id: "cardio-dvt",
      when: { q: "swelling-detail", is: "one-leg" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "One swollen, warm or painful leg should be checked today. Call 911 if you get chest pain or trouble breathing.",
      clinicalLabel: "Unilateral leg swelling",
    },
    {
      id: "cardio-minimal-exertion",
      when: { q: "breath-level", is: "minimal" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message: "Getting short of breath with very little activity should be checked today.",
      clinicalLabel: "Dyspnea on minimal exertion",
    },
    {
      id: "cardio-chest-uncertain",
      when: {
        anyOf: [
          { q: "chest-pattern", any: ["not-sure", "exertion-stable"] },
          {
            allOf: [
              { q: "cardio-reason", is: "chest-comes-goes" },
              { q: "cardio-history", any: ["heart-attack-stent", "heart-failure"] },
            ],
          },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "Chest discomfort with effort should be checked today. If it comes on at rest or lasts more than 5 minutes, call 911.",
      clinicalLabel: "Exertional or uncharacterized chest discomfort",
    },
    {
      id: "cardio-peripartum",
      when: {
        allOf: [
          { q: "cardio-history", is: "pregnant" },
          {
            q: "cardio-reason",
            any: ["breathless-activity", "swelling", "palpitations", "chest-comes-goes"],
          },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "These symptoms during or soon after pregnancy should be checked today. Call your pregnancy care team.",
      clinicalLabel: "Cardiac symptoms in pregnancy/postpartum",
    },
  ],
  outcomes: [
    {
      id: "cardio-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today",
      explanation:
        "Your answers suggest your heart symptoms should be checked today, at urgent care, a same-day cardiology slot or an emergency room.",
      prepare: [
        "Bring a list of your medicines.",
        "Bring any home blood pressure or heart rate readings.",
      ],
    },
    {
      id: "cardio-soon",
      specialty: "cardiology",
      urgency: "within-days",
      title: "See a cardiology clinician within a few days",
      explanation:
        "Your answers suggest a heart team should check this soon. If you can't get a cardiology slot quickly, start with primary care.",
      prepare: [
        "Write down when symptoms happen, how long they last and what you were doing.",
        "Bring a list of your medicines.",
      ],
    },
    {
      id: "cardio-routine",
      specialty: "cardiology",
      urgency: "routine",
      title: "Book a cardiology visit",
      explanation: "Your answers fit a regular cardiology appointment.",
      prepare: ["Bring past heart test results (ECG, echo, stress test), if any."],
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Primary care is a good first stop for blood pressure and heart-risk checks. They can refer you to cardiology if needed.",
      prepare: ["Take home blood pressure readings twice a day for a week and bring them."],
    },
  ],
  routing: [
    {
      when: { q: "bp-reading", is: "160-179" },
      urgencyAtLeast: "within-days",
      reason: "Blood pressure 160–179 / 100–119.",
    },
    {
      when: { q: "palp-detail", is: "episodes-long" },
      urgencyAtLeast: "within-days",
      reason: "Palpitation episodes lasting minutes.",
    },
    {
      when: { allOf: [{ age: { gte: 65 } }, { q: "cardio-reason", is: "fainted" }] },
      outcome: "cardio-today",
      urgencyAtLeast: "same-day",
      reason: "Fainting at age 65 or older.",
    },
    {
      when: {
        allOf: [
          { q: "cardio-reason", any: ["breathless-activity", "swelling"] },
          { q: "cardio-history", is: "heart-failure" },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Breathlessness or swelling with known heart failure.",
    },
  ],
  fallbackOutcome: "cardio-soon",
});
