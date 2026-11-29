import type { Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

export const dermatologyPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "dermatology",
  version: "1.0.0",
  title: "Skin, hair & nails",
  specialty: "dermatology",
  tagline: "Rashes, spots, moles, acne, hair and nails: find out who to see and how soon.",
  audience: "any",
  icon: "ScanFace",
  accent: SPECIALTIES.dermatology.color,
  demographics: [],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title: "American Academy of Dermatology: ABCDEs of melanoma",
        url: "https://www.aad.org/public/diseases/skin-cancer/find/at-risk/abcdes",
      },
      { title: "NICE CKS: Cellulitis - acute" },
      { title: "NICE CKS: Stevens-Johnson syndrome and toxic epidermal necrolysis" },
      { title: "IDSA 2014 Practice Guidelines for Skin and Soft Tissue Infections" },
    ],
  },
  questions: [
    {
      id: "skin-concern",
      prompt: "What is your main skin concern?",
      kind: "single",
      display: "cards",
      options: [
        { id: "rash", label: "A rash or itchy skin", score: { "derm-routine": 2 } },
        { id: "mole", label: "A mole or spot that is new or changing", score: { "derm-soon": 3 } },
        {
          id: "infection",
          label: "Skin that is red, warm, swollen or painful",
          score: { "skin-today": 3, "derm-soon": 1 },
        },
        {
          id: "sore",
          label: "A sore or wound that is not healing",
          score: { "derm-soon": 2, "primary-care": 1 },
        },
        { id: "acne", label: "Acne or pimples", score: { "derm-routine": 3 } },
        { id: "hair", label: "Hair loss or scalp problems", score: { "derm-routine": 3 } },
        { id: "nails", label: "Nail changes", score: { "derm-routine": 3 } },
        { id: "other", label: "Something else about my skin", score: { "derm-routine": 1 } },
      ],
    },
    {
      id: "skin-where",
      prompt: "Where on your body is it?",
      help: "Tap all the places that apply.",
      kind: "multi",
      display: "body-map",
      options: [
        { id: "head", label: "Scalp or head" },
        { id: "face", label: "Face" },
        { id: "neck", label: "Neck" },
        { id: "chest", label: "Chest" },
        { id: "abdomen", label: "Belly" },
        { id: "upper-back", label: "Back" },
        { id: "upper-arm", label: "Arm" },
        { id: "hand-wrist", label: "Hand or wrist" },
        { id: "pelvis-groin", label: "Groin or private area" },
        { id: "thigh", label: "Upper leg" },
        { id: "lower-leg", label: "Lower leg" },
        { id: "ankle-foot", label: "Ankle or foot" },
        { id: "widespread", label: "Many places / all over", score: { "derm-soon": 1 } },
      ],
    },
    {
      id: "skin-spread",
      prompt: "How fast is it spreading?",
      kind: "single",
      showIf: { q: "skin-concern", any: ["rash", "infection"] },
      options: [
        { id: "hours", label: "I can see it spreading over hours" },
        { id: "days", label: "Slowly, over days" },
        { id: "not", label: "It is not spreading" },
      ],
    },
    {
      id: "skin-severe-signs",
      prompt: "Along with the skin problem, do you have any of these?",
      kind: "multi",
      options: [
        { id: "blisters-peeling", label: "Blisters or skin peeling off in large areas" },
        { id: "mouth-eye-sores", label: "Painful sores in the mouth, eyes or private area" },
        {
          id: "dark-skin-pain",
          label: "Pain far worse than the skin looks, or skin turning dark or purple",
        },
        { id: "fever", label: "Fever or chills" },
        { id: "face-swelling", label: "Swelling of the face or eyelids" },
        { id: "new-medicine", label: "Started after a new medicine in the last 8 weeks" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "mole-changes",
      prompt: "What have you noticed about the spot?",
      kind: "multi",
      showIf: { q: "skin-concern", is: "mole" },
      options: [
        { id: "bigger", label: "It is getting bigger", score: { "derm-soon": 2 } },
        {
          id: "shape-color",
          label: "Uneven edges or more than one color",
          score: { "derm-soon": 2 },
        },
        { id: "bleeds", label: "It bleeds, crusts or itches", score: { "derm-soon": 2 } },
        {
          id: "looks-different",
          label: "It looks different from my other spots",
          score: { "derm-soon": 1 },
        },
        {
          id: "none",
          label: "None of these, I just want it checked",
          exclusive: true,
          score: { "derm-routine": 4 },
        },
      ],
    },
    {
      id: "skin-risks",
      prompt: "Do any of these apply to you?",
      kind: "multi",
      options: [
        { id: "diabetes", label: "Diabetes" },
        {
          id: "weak-immune",
          label: "Weak immune system (for example chemo, transplant, or steroid pills)",
        },
        {
          id: "skin-cancer-history",
          label: "Skin cancer before, or in a parent, brother or sister",
        },
        { id: "pregnant", label: "Pregnant" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "skin-duration",
      prompt: "How long have you had it?",
      kind: "single",
      options: [
        { id: "days", label: "Less than a week" },
        { id: "weeks", label: "1 to 4 weeks" },
        { id: "months", label: "More than a month" },
      ],
    },
    {
      id: "skin-impact",
      prompt: "How much does it affect your sleep, work or daily life?",
      kind: "single",
      display: "scale",
      options: [
        { id: "little", label: "A little" },
        { id: "some", label: "Quite a bit" },
        { id: "a-lot", label: "A lot", score: { "derm-soon": 1 } },
      ],
    },
  ],
  redFlags: [
    {
      id: "skin-blistering-emergency",
      when: {
        anyOf: [
          { q: "skin-severe-signs", is: "blisters-peeling" },
          { q: "skin-severe-signs", all: ["mouth-eye-sores", "fever"] },
          { q: "skin-severe-signs", all: ["mouth-eye-sores", "new-medicine"] },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Blistering or peeling skin, or painful sores with fever or a new medicine, can be serious. Go to the nearest emergency room now. Bring a list of your medicines.",
      clinicalLabel: "Widespread blistering/desquamation or mucosal involvement",
    },
    {
      id: "skin-deep-infection",
      when: { q: "skin-severe-signs", is: "dark-skin-pain" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Severe pain or skin turning dark can mean a deep infection. Go to the nearest emergency room now. Call 911 if you feel faint or confused.",
      clinicalLabel: "Pain out of proportion or dusky skin",
    },
    {
      id: "skin-spreading-fever",
      when: {
        anyOf: [
          {
            allOf: [
              { q: "skin-spread", is: "hours" },
              { q: "skin-severe-signs", is: "fever" },
            ],
          },
          {
            allOf: [
              { q: "skin-concern", is: "infection" },
              { q: "skin-severe-signs", is: "fever" },
            ],
          },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "Red, painful skin with a fever, or a rash spreading fast with fever, should be checked today.",
      clinicalLabel: "Skin infection signs with fever",
    },
    {
      id: "skin-fast-spread",
      when: { q: "skin-spread", is: "hours" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message: "A rash or redness spreading over hours should be checked today.",
      clinicalLabel: "Rapidly spreading rash or erythema",
    },
    {
      id: "skin-face-swelling",
      when: { q: "skin-severe-signs", is: "face-swelling" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "Swelling of the face or eyelids should be checked today. If your lips, tongue or throat swell or breathing gets hard, call 911.",
      clinicalLabel: "Facial or periorbital swelling",
    },
    {
      id: "skin-infection-risk",
      when: {
        allOf: [
          { q: "skin-concern", any: ["infection", "sore"] },
          { q: "skin-risks", any: ["diabetes", "weak-immune"] },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "With diabetes or a weak immune system, skin infections and sores should be checked today.",
      clinicalLabel: "Skin infection or wound with diabetes/immunosuppression",
    },
  ],
  outcomes: [
    {
      id: "derm-routine",
      specialty: "dermatology",
      urgency: "routine",
      title: "Book a routine dermatology visit",
      explanation:
        "Your answers fit a regular dermatology appointment. A skin clinician can look at this and talk through options.",
      prepare: [
        "Take clear photos in good light, especially if it comes and goes.",
        "List any creams, soaps or medicines already tried.",
      ],
    },
    {
      id: "derm-soon",
      specialty: "dermatology",
      urgency: "within-days",
      title: "See a dermatology clinician soon",
      explanation:
        "A spot that is new or changing, or a sore that won't heal, is best looked at soon. Ask for the next available skin appointment.",
      prepare: [
        "Take a photo next to a coin or ruler to show its size.",
        "Note when you first saw it and what has changed.",
      ],
    },
    {
      id: "skin-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today at urgent care or your clinic",
      explanation:
        "Red, warm, swollen or painful skin is best checked the same day. Urgent care or a same-day visit with your clinic is the right place.",
      prepare: ["If you can, draw around the edge of the red area with a pen and note the time."],
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Your primary care team can check this first and refer you to dermatology if needed.",
    },
  ],
  routing: [
    {
      when: { q: "skin-risks", is: "skin-cancer-history" },
      urgencyAtLeast: "within-days",
      reason: "Personal or family history of skin cancer.",
    },
    {
      when: {
        allOf: [
          { q: "skin-concern", is: "sore" },
          { q: "skin-duration", is: "months" },
        ],
      },
      outcome: "derm-soon",
      reason: "A sore that has not healed in over a month should be checked soon.",
    },
    {
      when: {
        allOf: [
          { q: "skin-concern", is: "rash" },
          { q: "skin-severe-signs", is: "new-medicine" },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Rash after starting a new medicine.",
    },
    {
      when: {
        allOf: [
          { q: "skin-risks", is: "pregnant" },
          { q: "skin-concern", any: ["rash", "infection"] },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Rash or skin infection signs during pregnancy.",
    },
  ],
  fallbackOutcome: "derm-routine",
});
