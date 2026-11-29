/**
 * Sleep medicine intake. The yes/no items follow the STOP-BANG screen
 * (Snoring, Tired, Observed apnea, Pressure, BMI, Age, Neck, Gender): each
 * "yes" adds a point toward a sleep-apnea evaluation, and BMI/age/sex come
 * from demographics via routing rules.
 */
import type { Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

export const sleepMedicinePack: Pack = withEmergencyScreen({
  schema: 1,
  id: "sleep-medicine",
  version: "1.0.0",
  title: "Sleep",
  specialty: "sleep-medicine",
  tagline: "Snoring, trouble sleeping or always tired? Find the right sleep care.",
  audience: "adult",
  icon: "Moon",
  accent: SPECIALTIES["sleep-medicine"].color,
  demographics: ["age", "sex", "height", "weight"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title:
          "Chung F et al. STOP-Bang Questionnaire: a practical approach to screen for obstructive sleep apnea. Chest 2016",
      },
      {
        title:
          "AASM Clinical Practice Guideline for Diagnostic Testing for Adult Obstructive Sleep Apnea, 2017",
      },
      {
        title:
          "AASM Clinical Practice Guideline for the Pharmacologic Treatment of Chronic Insomnia, 2017 (definitions)",
      },
      { title: "AASM International Classification of Sleep Disorders, 3rd ed. (ICSD-3)" },
    ],
  },
  questions: [
    {
      id: "sleep-concern",
      prompt: "What is your main sleep concern?",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "snoring",
          label: "Loud snoring or stopping breathing in sleep",
          score: { "sleep-apnea-eval": 2 },
        },
        {
          id: "insomnia",
          label: "Trouble falling or staying asleep",
          score: { "sleep-routine": 3 },
        },
        {
          id: "sleepy",
          label: "Very sleepy during the day",
          score: { "sleep-routine": 2, "sleep-apnea-eval": 1 },
        },
        {
          id: "behaviors",
          label: "Acting out dreams, sleepwalking or unusual movements",
          score: { "sleep-routine": 3 },
        },
        {
          id: "restless-legs",
          label: "An urge to move my legs at night",
          score: { "sleep-routine": 2, "primary-care": 1 },
        },
        {
          id: "schedule",
          label: "Shift work or a sleep schedule problem",
          score: { "sleep-routine": 2 },
        },
      ],
    },
    {
      id: "sb-snore",
      prompt: "Do you snore loudly (loud enough to be heard through a closed door)?",
      kind: "single",
      options: [
        { id: "yes", label: "Yes", score: { "sleep-apnea-eval": 1 } },
        { id: "no", label: "No" },
        { id: "unknown", label: "I don't know" },
      ],
    },
    {
      id: "sb-tired",
      prompt: "Do you often feel tired, worn out or sleepy during the day?",
      kind: "single",
      options: [
        { id: "yes", label: "Yes", score: { "sleep-apnea-eval": 1 } },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "sb-observed",
      prompt: "Has anyone seen you stop breathing, choke or gasp during sleep?",
      kind: "single",
      options: [
        { id: "yes", label: "Yes", score: { "sleep-apnea-eval": 2 } },
        { id: "no", label: "No" },
        { id: "unknown", label: "No one would know" },
      ],
    },
    {
      id: "sb-pressure",
      prompt: "Do you have high blood pressure, or take medicine for it?",
      kind: "single",
      options: [
        { id: "yes", label: "Yes", score: { "sleep-apnea-eval": 1 } },
        { id: "no", label: "No" },
        { id: "unknown", label: "I don't know" },
      ],
    },
    {
      id: "sb-neck",
      prompt: "Is your shirt collar size 16 inches (41 cm) or more?",
      kind: "single",
      options: [
        { id: "yes", label: "Yes", score: { "sleep-apnea-eval": 1 } },
        { id: "no", label: "No" },
        { id: "unknown", label: "I don't know" },
      ],
    },
    {
      id: "insomnia-duration",
      prompt: "How long have you had trouble sleeping, at least 3 nights a week?",
      kind: "single",
      showIf: { q: "sleep-concern", is: "insomnia" },
      options: [
        { id: "under-3-months", label: "Less than 3 months", score: { "primary-care": 2 } },
        { id: "over-3-months", label: "3 months or more", score: { "sleep-routine": 2 } },
      ],
    },
    {
      id: "drowsy-driving",
      prompt: "In the last 3 months, have you fallen asleep or nearly fallen asleep while driving?",
      kind: "single",
      options: [
        { id: "yes", label: "Yes" },
        { id: "no", label: "No" },
        { id: "dont-drive", label: "I don't drive" },
      ],
    },
    {
      id: "sleep-mood",
      prompt: "In the past 2 weeks, how have you been feeling?",
      kind: "single",
      options: [
        {
          id: "self-harm",
          label: "I've had thoughts of hurting myself or that I'd be better off dead",
        },
        {
          id: "down-often",
          label: "Down, hopeless or anxious on most days",
          score: { "mental-health": 3 },
        },
        { id: "ok", label: "Mostly okay" },
      ],
    },
    {
      id: "sleep-health",
      prompt: "Do any of these apply to you?",
      kind: "multi",
      options: [
        { id: "heart-failure", label: "Heart failure or a weak heart" },
        { id: "afib", label: "Irregular heartbeat (like atrial fibrillation)" },
        { id: "stroke", label: "Past stroke" },
        { id: "opioids", label: "I take opioid pain medicine every day" },
        { id: "pregnant", label: "Pregnant" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "sleep-self-harm",
      when: { q: "sleep-mood", is: "self-harm" },
      level: "emergency",
      action: "call-988",
      title: "You deserve support right now",
      message:
        "Call or text 988 to reach the Suicide & Crisis Lifeline now, any time. If you are in danger or have hurt yourself, call 911.",
      clinicalLabel: "Recent suicidal thoughts",
    },
    {
      id: "sleep-drowsy-driving",
      when: { q: "drowsy-driving", is: "yes" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Please don't drive while sleepy",
      message:
        "Falling asleep while driving can cause a crash. Please avoid driving until after talking with a clinician, and contact your clinic today.",
      clinicalLabel: "Drowsy driving / near-miss in last 3 months",
    },
  ],
  outcomes: [
    {
      id: "sleep-apnea-eval",
      specialty: "sleep-medicine",
      urgency: "routine",
      title: "See a sleep medicine clinician about your breathing in sleep",
      explanation:
        "Your answers about snoring, tiredness and breathing at night fit a sleep breathing check. A sleep team can decide whether a sleep study makes sense.",
      prepare: [
        "Ask a bed partner what they notice at night.",
        "Bring a list of your medicines.",
        "Keep a 1–2 week sleep diary if you can.",
      ],
    },
    {
      id: "sleep-routine",
      specialty: "sleep-medicine",
      urgency: "routine",
      title: "Book a sleep medicine visit",
      explanation: "Your answers fit a regular visit with a sleep medicine team.",
      prepare: ["Keep a 1–2 week sleep diary: bedtime, wake time, naps, caffeine and alcohol."],
    },
    {
      id: "mental-health",
      specialty: "mental-health",
      urgency: "within-days",
      title: "Talk with a mental health professional",
      explanation:
        "Mood and sleep affect each other. Talking with a mental health professional, or your primary care team, is a good next step. A sleep visit can follow.",
      prepare: ["You can call or text 988 any time, day or night."],
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Your primary care team is a good first stop for this. They can refer you to sleep medicine if needed.",
    },
  ],
  routing: [
    {
      when: { q: "sleep-mood", is: "down-often" },
      outcome: "mental-health",
      reason: "Low mood or anxiety on most days.",
    },
    {
      when: { q: "drowsy-driving", is: "yes" },
      urgencyAtLeast: "within-days",
      reason: "Drowsy driving.",
    },
    {
      when: {
        anyOf: [
          {
            allOf: [
              { q: "sb-snore", is: "yes" },
              { q: "sb-observed", is: "yes" },
            ],
          },
          { allOf: [{ q: "sb-snore", is: "yes" }, { bmi: { gte: 35 } }] },
          {
            allOf: [
              { q: "sb-observed", is: "yes" },
              { q: "sleep-health", any: ["heart-failure", "afib", "stroke"] },
            ],
          },
        ],
      },
      outcome: "sleep-apnea-eval",
      urgencyAtLeast: "within-days",
      reason:
        "High STOP-BANG-style risk (snoring with observed apneas, BMI 35+, or heart/stroke history).",
    },
    {
      when: {
        allOf: [
          { q: "sb-snore", is: "yes" },
          { anyOf: [{ age: { gte: 50 } }, { sex: "male" }, { bmi: { gte: 35 } }] },
          { q: "sleep-concern", any: ["snoring", "sleepy"] },
        ],
      },
      outcome: "sleep-apnea-eval",
      reason: "Snoring with age 50+, male sex or BMI 35+.",
    },
    {
      when: { q: "sleep-health", any: ["opioids", "pregnant"] },
      urgencyAtLeast: "within-days",
      reason: "Daily opioid use or pregnancy with sleep symptoms.",
    },
  ],
  fallbackOutcome: "sleep-routine",
});
