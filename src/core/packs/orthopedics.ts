import type { Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

export const orthopedicsPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "orthopedics",
  version: "1.0.0",
  title: "Bones, joints & muscles",
  specialty: "orthopedics",
  tagline: "Pain, injuries and stiffness: find out who to see and how soon.",
  audience: "any",
  icon: "Bone",
  accent: SPECIALTIES.orthopedics.color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      { title: "Ottawa Ankle and Knee Rules (Stiell et al.)" },
      { title: "NICE NG59: Low back pain and sciatica in over 16s: assessment and management" },
      {
        title:
          "NICE CKS: Back pain - low (without radiculopathy), red flags incl. cauda equina syndrome",
      },
      { title: "AAOS OrthoInfo: Septic arthritis and fractures patient guidance" },
    ],
  },
  questions: [
    {
      id: "ortho-where",
      prompt: "Where is the problem?",
      help: "Tap the main spot. Choose “Several places” if it is in more than one area.",
      kind: "single",
      display: "body-map",
      options: [
        { id: "neck", label: "Neck", score: { "primary-care": 1, "ortho-routine": 1 } },
        { id: "upper-back", label: "Upper back", score: { "primary-care": 1, "ortho-routine": 1 } },
        { id: "lower-back", label: "Lower back", score: { "primary-care": 2 } },
        { id: "shoulder", label: "Shoulder", score: { "ortho-routine": 2 } },
        { id: "upper-arm", label: "Upper arm", score: { "ortho-routine": 2 } },
        { id: "elbow", label: "Elbow", score: { "ortho-routine": 2 } },
        { id: "forearm", label: "Forearm", score: { "ortho-routine": 2 } },
        { id: "hand-wrist", label: "Hand or wrist", score: { "ortho-routine": 2 } },
        { id: "hip", label: "Hip", score: { "ortho-routine": 2 } },
        { id: "thigh", label: "Thigh", score: { "ortho-routine": 2 } },
        { id: "knee", label: "Knee", score: { "ortho-routine": 2 } },
        { id: "lower-leg", label: "Lower leg", score: { "ortho-routine": 2 } },
        { id: "ankle-foot", label: "Ankle or foot", score: { "ortho-routine": 2 } },
        { id: "several", label: "Several places or joints", score: { "primary-care": 3 } },
      ],
    },
    {
      id: "ortho-cause",
      prompt: "How did it start?",
      kind: "single",
      options: [
        {
          id: "recent-injury",
          label: "An injury, fall or accident in the last 2 weeks",
          score: { "ortho-soon": 3 },
        },
        {
          id: "old-injury",
          label: "An injury more than 2 weeks ago",
          score: { "ortho-routine": 2 },
        },
        {
          id: "overuse",
          label: "After exercise, sport or repeated use",
          score: { "ortho-routine": 2 },
        },
        { id: "gradual", label: "It came on slowly, no injury", score: { "ortho-routine": 1 } },
      ],
    },
    {
      id: "ortho-injury-signs",
      prompt: "Since the injury, have you noticed any of these?",
      kind: "multi",
      showIf: { q: "ortho-cause", is: "recent-injury" },
      options: [
        { id: "bone-through-skin", label: "Bone poking through the skin, or a deep open wound" },
        { id: "deformed", label: "The arm or leg looks bent or out of place" },
        {
          id: "cant-bear-weight",
          label: "Can't put weight on it or use it at all",
          score: { "ortho-today": 4 },
        },
        {
          id: "fast-swelling",
          label: "Lots of swelling or bruising within hours",
          score: { "ortho-today": 3 },
        },
        { id: "pop", label: "Heard or felt a pop or snap", score: { "ortho-soon": 2 } },
        { id: "head-injury", label: "Hit my head too" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "ortho-nerve",
      prompt: "Are you having any of these?",
      kind: "multi",
      options: [
        {
          id: "bladder-bowel",
          label: "New trouble controlling pee or poop, or numbness between the legs",
        },
        { id: "cold-pale", label: "The hand, foot or limb is cold, pale or blue" },
        { id: "weakness", label: "New weakness in an arm or leg", score: { "ortho-soon": 3 } },
        { id: "numb-tingle", label: "Numbness or tingling", score: { "ortho-soon": 1 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "ortho-infection",
      prompt: "Do you have any of these?",
      kind: "multi",
      options: [
        { id: "hot-joint-fever", label: "A hot, red, swollen joint with fever or chills" },
        {
          id: "hot-joint",
          label: "A hot, red, swollen joint without fever",
          score: { "ortho-today": 2 },
        },
        { id: "calf-swelling", label: "One calf that is swollen, warm and tender" },
        { id: "cancer-weight-loss", label: "Cancer in the past, or weight loss without trying" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "ortho-duration",
      prompt: "How long have you had it?",
      kind: "single",
      options: [
        { id: "under-week", label: "Less than a week" },
        { id: "1-6-weeks", label: "1 to 6 weeks" },
        { id: "over-6-weeks", label: "More than 6 weeks", score: { "ortho-routine": 1 } },
      ],
    },
    {
      id: "ortho-pain",
      prompt: "How bad is the pain at its worst?",
      kind: "single",
      display: "scale",
      options: [
        { id: "mild", label: "Mild" },
        { id: "moderate", label: "Moderate" },
        { id: "severe", label: "Severe: hard to think about anything else" },
      ],
    },
    {
      id: "ortho-function",
      prompt: "How much does it stop you doing normal daily things?",
      kind: "single",
      options: [
        { id: "little", label: "Not much" },
        { id: "some", label: "Some things" },
        { id: "a-lot", label: "A lot", score: { "ortho-soon": 1 } },
      ],
    },
  ],
  redFlags: [
    {
      id: "ortho-open-fracture",
      when: { q: "ortho-injury-signs", any: ["bone-through-skin", "deformed"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "This injury needs emergency care. Keep the area still and covered. Do not try to straighten it. Call 911 if you can't get there safely or there is heavy bleeding.",
      clinicalLabel: "Open or displaced fracture/dislocation suspected",
    },
    {
      id: "ortho-cauda-equina",
      when: { q: "ortho-nerve", is: "bladder-bowel" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "New trouble controlling pee or poop, or numbness between the legs, needs to be checked right away. Go to the nearest emergency room now.",
      clinicalLabel: "Possible cauda equina symptoms",
    },
    {
      id: "ortho-ischemia",
      when: { q: "ortho-nerve", is: "cold-pale" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A cold, pale or blue limb can mean poor blood flow. Go to the nearest emergency room now, or call 911.",
      clinicalLabel: "Cold/pale/blue limb (possible limb ischemia)",
    },
    {
      id: "ortho-septic-joint",
      when: { q: "ortho-infection", is: "hot-joint-fever" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "A hot, swollen joint with fever needs to be checked today. If you feel very unwell, go to the emergency room.",
      clinicalLabel: "Hot swollen joint with fever",
    },
    {
      id: "ortho-dvt",
      when: { q: "ortho-infection", is: "calf-swelling" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "A swollen, warm, tender calf should be checked today. If you get chest pain or trouble breathing, call 911.",
      clinicalLabel: "Unilateral calf swelling/tenderness",
    },
    {
      id: "ortho-head-injury",
      when: { q: "ortho-injury-signs", is: "head-injury" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "After hitting your head, get checked today. Call 911 for a bad headache, repeated throwing up, confusion, or being very sleepy.",
      clinicalLabel: "Associated head injury",
    },
    {
      id: "ortho-weakness",
      when: {
        allOf: [
          { q: "ortho-nerve", is: "weakness" },
          { q: "ortho-where", any: ["neck", "lower-back", "upper-back"] },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message: "New weakness with neck or back pain should be checked today.",
      clinicalLabel: "Spinal pain with new motor weakness",
    },
  ],
  outcomes: [
    {
      id: "ortho-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today at urgent care or an orthopedic walk-in clinic",
      explanation:
        "Your answers suggest an injury that should be checked today, often with an X-ray. Urgent care or an orthopedic walk-in clinic can do this.",
      prepare: [
        "Keep the area still and raised if you can.",
        "Note how and when the injury happened.",
      ],
    },
    {
      id: "ortho-soon",
      specialty: "orthopedics",
      urgency: "within-days",
      title: "See an orthopedics clinician within a few days",
      explanation:
        "Your answers suggest this should be looked at soon by a bone and joint team, for example after a recent injury or with new weakness.",
      prepare: ["Note what movements make it better or worse."],
    },
    {
      id: "ortho-routine",
      specialty: "orthopedics",
      urgency: "routine",
      title: "Book an orthopedics or sports medicine visit",
      explanation:
        "Your answers fit a regular visit with a bone, joint and muscle team. They can examine it and talk through options.",
      prepare: [
        "Bring any past X-rays or scan reports.",
        "Note what was already tried and whether it helped.",
      ],
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Back or neck pain without an injury, or pain in several joints, is usually best checked by primary care first. They can refer you if needed.",
    },
  ],
  routing: [
    {
      when: {
        allOf: [
          { age: { gte: 65 } },
          { q: "ortho-cause", is: "recent-injury" },
          { q: "ortho-where", any: ["hip", "thigh", "hand-wrist", "lower-back", "upper-back"] },
        ],
      },
      outcome: "ortho-today",
      urgencyAtLeast: "same-day",
      reason: "Age 65 or older with a recent fall or injury to the hip, wrist or spine.",
    },
    {
      when: { q: "ortho-injury-signs", any: ["cant-bear-weight", "fast-swelling"] },
      outcome: "ortho-today",
      urgencyAtLeast: "same-day",
      reason: "Can't bear weight or rapid swelling after injury.",
    },
    {
      when: {
        allOf: [
          { q: "ortho-infection", is: "cancer-weight-loss" },
          { q: "ortho-where", any: ["neck", "upper-back", "lower-back"] },
        ],
      },
      outcome: "ortho-soon",
      urgencyAtLeast: "within-days",
      reason: "Spinal pain with past cancer or unexplained weight loss.",
    },
    {
      when: { q: "ortho-pain", is: "severe" },
      urgencyAtLeast: "within-days",
      reason: "Severe pain.",
    },
    {
      when: {
        allOf: [
          { age: { gte: 50 } },
          { q: "ortho-where", any: ["lower-back", "upper-back"] },
          { q: "ortho-cause", is: "gradual" },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "New back pain starting at age 50 or older.",
    },
    {
      when: { age: { lt: 18 } },
      urgencyAtLeast: "within-days",
      reason: "Child or teen: growing bones are best checked sooner.",
    },
  ],
  fallbackOutcome: "ortho-routine",
});
