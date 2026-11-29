/**
 * Allergy & immunology intake. Throat and tongue swelling and severe
 * breathing trouble are already caught by the universal screen; this pack
 * adds the other signs of a body-wide reaction after a trigger (hives with
 * faintness or vomiting, new wheeze or hoarse voice), severe skin reactions
 * to a medicine, and a quick-relief inhaler that isn't working. A severe
 * reaction in the last few days is same-day even if it has settled,
 * because symptoms can return (biphasic reactions, AAAAI/ACAAI 2023).
 */
import type { Pack, RedFlag } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

/** Reaction signs that point to a body-wide (systemic) reaction. */
const SEVERE_SIGNS = ["breathing", "swelling-face", "faint", "vomit", "used-er"];

const severeReaction = { q: "reaction-signs", any: SEVERE_SIGNS };

const ACTION_PLAN =
  "If an emergency allergy medicine was prescribed for you, follow your allergy action plan, and call 911.";

// Same-day signs. One list so the routing rule that sends these cases to a
// same-day visit can never drift from the flags themselves.
const urgentFlags: RedFlag[] = [
  {
    id: "allergy-recent-severe",
    when: {
      allOf: [
        { q: "reaction-when", is: "last-3-days" },
        { anyOf: [{ q: "allergy-reason", is: "past-reaction" }, severeReaction] },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message: `A severe reaction in the last few days should be checked today, even if it has gone away. Symptoms can come back hours later. If they come back, do not wait. ${ACTION_PLAN}`,
    clinicalLabel: "Recent systemic allergic reaction, now resolved",
  },
  {
    id: "allergy-med-still-using",
    when: {
      allOf: [
        { q: "medicine-still", is: "yes" },
        { q: "reaction-signs", any: [...SEVERE_SIGNS, "hives-all-over"] },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Contact a clinician today",
    message:
      "You reacted to a medicine you are still using. Please contact the clinician who prescribed it, or urgent care, today. Call 911 if you get trouble breathing, swelling of the face or throat, or feel faint.",
    clinicalLabel: "Ongoing exposure to suspected culprit drug after reaction",
  },
  {
    id: "allergy-asthma-worse",
    when: { q: "asthma-detail", is: "worse-today" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Breathing that is worse than usual today should be checked today. Follow your asthma action plan if one was given to you. Call 911 if your quick-relief inhaler stops helping or it is hard to talk.",
    clinicalLabel: "Asthma worse than usual today, partial reliever response",
  },
  {
    id: "allergy-skin-infected",
    when: { q: "skin-detail", is: "infected" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "A rash that is oozing, crusting yellow, or comes with a fever should be checked today. Go to the emergency room if it spreads fast or you feel very unwell.",
    clinicalLabel: "Possible infected eczema or rash with fever",
  },
];

export const allergyPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "allergy",
  version: "1.0.0",
  title: "Allergy",
  specialty: "allergy",
  tagline:
    "Food, sting or medicine reactions, hay fever, hives or allergy-linked asthma: find the right care and how soon.",
  audience: "adult",
  icon: SPECIALTIES.allergy.icon,
  accent: SPECIALTIES.allergy.color,
  demographics: [],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title:
          "AAAAI/ACAAI Joint Task Force: Anaphylaxis, a 2023 practice parameter update (Golden et al., Ann Allergy Asthma Immunol 2024)",
      },
      {
        title:
          "AAAAI/ACAAI Joint Task Force: Drug allergy, a 2022 practice parameter update (Khan et al., J Allergy Clin Immunol 2022)",
      },
      {
        title:
          "AAAAI/ACAAI Joint Task Force: Stinging insect hypersensitivity, a practice parameter update 2016",
      },
      {
        title:
          "AAAAI/ACAAI Joint Task Force: Diagnosis and management of rhinitis, 2020 practice parameter update",
      },
      {
        title:
          "AAAAI/ACAAI: The diagnosis and management of acute and chronic urticaria, 2014 update",
      },
      { title: "Global Initiative for Asthma (GINA): Global Strategy for Asthma Management" },
    ],
  },
  questions: [
    {
      id: "allergy-now",
      prompt: "Right now, or in the last hour, are any of these happening?",
      help: "Choose all that apply.",
      kind: "multi",
      options: [
        {
          id: "hives-plus",
          label: "Hives or flushing with dizziness, faintness or vomiting",
          hint: "After a food, insect sting or medicine",
        },
        {
          id: "wheeze-after",
          label: "New wheezing, tight chest, hoarse voice or trouble swallowing",
          hint: "After a food, insect sting or medicine",
        },
        {
          id: "skin-peel",
          label: "Blisters, peeling skin, or sores in the mouth or eyes",
          hint: "Often after starting a new medicine",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "allergy-reason",
      prompt: "What is the main reason for your visit?",
      help: "Pick the one that matters most.",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "past-reaction",
          label: "A severe allergic reaction that has now gone away",
          score: { "allergy-soon": 4 },
        },
        { id: "food", label: "A reaction to a food", score: { "allergy-routine": 2 } },
        { id: "sting", label: "A reaction to an insect sting", score: { "allergy-routine": 2 } },
        { id: "medicine", label: "A reaction to a medicine", score: { "allergy-routine": 2 } },
        {
          id: "nose-eyes",
          label: "Sneezing, stuffy or runny nose, or itchy watery eyes",
          score: { "primary-care": 2, "allergy-routine": 1 },
        },
        {
          id: "hives",
          label: "Hives or swelling that keep coming back",
          score: { "allergy-routine": 2 },
        },
        {
          id: "asthma",
          label: "Wheezing or asthma that allergies seem to trigger",
          score: { "allergy-routine": 2 },
        },
        {
          id: "eczema",
          label: "Itchy, dry or scaly skin rash (eczema)",
          score: { "allergy-derm": 3, "allergy-routine": 1 },
        },
        {
          id: "testing",
          label: "Allergy testing or allergy shots",
          score: { "allergy-routine": 3 },
        },
        {
          id: "follow-up",
          label: "Follow-up for a known allergy",
          score: { "allergy-routine": 3 },
        },
      ],
    },
    {
      id: "reaction-when",
      prompt: "When was the reaction?",
      help: "If there was more than one, think of the most serious one.",
      kind: "single",
      showIf: { q: "allergy-reason", any: ["past-reaction", "food", "sting", "medicine"] },
      options: [
        { id: "last-3-days", label: "In the last 3 days" },
        { id: "last-month", label: "In the last month" },
        { id: "longer", label: "More than a month ago" },
      ],
    },
    {
      id: "reaction-signs",
      prompt: "During that reaction, did you have any of these?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "allergy-reason", any: ["past-reaction", "food", "sting", "medicine"] },
      options: [
        { id: "breathing", label: "Trouble breathing, wheezing or a tight throat" },
        { id: "swelling-face", label: "Swelling of the lips, tongue, eyes or face" },
        { id: "faint", label: "Dizzy, faint or passed out" },
        { id: "vomit", label: "Vomiting or bad belly cramps" },
        {
          id: "used-er",
          label: "I used an emergency allergy medicine, or went to the emergency room",
        },
        {
          id: "hives-all-over",
          label: "Hives over large parts of my body",
          score: { "allergy-soon": 2 },
        },
        {
          id: "local-only",
          label: "Only swelling, redness or itch near the sting or where the food touched",
          score: { "allergy-routine": 1 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "medicine-still",
      prompt: "Are you still taking or using the medicine you reacted to?",
      kind: "single",
      showIf: { q: "allergy-reason", is: "medicine" },
      options: [
        { id: "yes", label: "Yes" },
        { id: "no", label: "No" },
        { id: "not-sure", label: "I'm not sure which medicine caused it" },
      ],
    },
    {
      id: "allergy-plan",
      prompt: "Do you have a written allergy action plan and an emergency allergy medicine?",
      help: "An action plan tells you what to do if a severe reaction happens again.",
      kind: "single",
      showIf: {
        anyOf: [severeReaction, { q: "allergy-reason", is: "past-reaction" }],
      },
      options: [
        { id: "yes", label: "Yes, I have both" },
        { id: "no", label: "No, or I'm not sure" },
      ],
    },
    {
      id: "nose-detail",
      prompt: "Which of these fit your nose or eye symptoms?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "allergy-reason", is: "nose-eyes" },
      options: [
        { id: "seasonal", label: "Worse at certain times of year" },
        {
          id: "year-round",
          label: "Year-round, or around pets, dust or mold",
          score: { "allergy-routine": 1 },
        },
        {
          id: "life-impact",
          label: "It gets in the way of sleep, work or school",
          score: { "allergy-routine": 2 },
        },
        {
          id: "store-not-helping",
          label: "Store-bought allergy remedies haven't helped enough",
          score: { "allergy-routine": 2 },
        },
        {
          id: "one-side",
          label: "Only one side is blocked, or I get nosebleeds",
          score: { "allergy-ent": 5 },
        },
        {
          id: "face-pain-fever",
          label: "Face pain with fever, or a cold lasting more than 10 days",
          score: { "primary-care": 3 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "hives-features",
      prompt: "Which of these fit the hives or swelling?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "allergy-reason", is: "hives" },
      options: [
        {
          id: "over-6-weeks",
          label: "They have come and gone for more than 6 weeks",
          score: { "allergy-routine": 2 },
        },
        { id: "swelling-episodes", label: "My lips, eyelids or tongue sometimes swell" },
        {
          id: "fever-joints",
          label: "Fever or joint pain, or each hive lasts more than a day and leaves a bruise",
        },
        { id: "new-medicine", label: "They started after a new medicine" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "asthma-detail",
      prompt: "How is your breathing these days?",
      kind: "single",
      showIf: { q: "allergy-reason", is: "asthma" },
      options: [
        { id: "not-helping", label: "Bad today, and my quick-relief inhaler isn't helping" },
        { id: "worse-today", label: "Worse than usual today, but the inhaler helps some" },
        {
          id: "often",
          label: "Symptoms more than twice a week, or they wake me at night",
          score: { "allergy-soon": 2 },
        },
        { id: "controlled", label: "Mostly well controlled", score: { "allergy-routine": 1 } },
      ],
    },
    {
      id: "skin-detail",
      prompt: "Which of these fit the rash?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "allergy-reason", is: "eczema" },
      options: [
        { id: "infected", label: "Oozing, yellow crusts, or I have a fever" },
        {
          id: "widespread",
          label: "It covers large areas of my body",
          score: { "allergy-derm": 1 },
        },
        { id: "sleep-loss", label: "The itch keeps me awake", score: { "allergy-derm": 1 } },
        {
          id: "food-link",
          label: "It seems to flare after certain foods",
          score: { "allergy-routine": 3 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "allergy-history",
      prompt: "Do any of these apply to you?",
      help: "Choose all that apply.",
      kind: "multi",
      options: [
        { id: "asthma", label: "Asthma" },
        { id: "past-severe", label: "A severe allergic reaction at any time in the past" },
        { id: "heart", label: "A heart condition" },
        { id: "pregnant", label: "I am or could be pregnant" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "allergy-anaphylaxis-now",
      when: { q: "allergy-now", any: ["hives-plus", "wheeze-after"] },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message: `This can be a severe allergic reaction. ${ACTION_PLAN} Lie down with your legs raised, unless that makes it harder to breathe. Do not drive yourself.`,
      clinicalLabel: "Possible anaphylaxis (skin plus circulatory, GI or respiratory signs)",
    },
    {
      id: "allergy-asthma-not-helping",
      when: { q: "asthma-detail", is: "not-helping" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Breathing trouble that your quick-relief inhaler isn't helping needs emergency care now. Call 911. Sit upright and stay with someone.",
      clinicalLabel: "Asthma exacerbation not responding to reliever",
    },
    {
      id: "allergy-severe-skin",
      when: { q: "allergy-now", is: "skin-peel" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Blisters, peeling skin, or sores in the mouth or eyes need emergency care now. Go to the nearest emergency room. Bring the names of any medicines started in the last 2 months.",
      clinicalLabel: "Possible severe cutaneous adverse drug reaction (blistering, mucosal)",
    },
    ...urgentFlags,
  ],
  outcomes: [
    {
      id: "allergy-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today",
      explanation:
        "Your answers suggest this should be checked today. Call your allergy or primary care office for a same-day visit, or go to urgent care. An allergy clinic can then help plan next steps. If symptoms come back or get worse, call 911.",
      prepare: [
        "Write down what you ate, touched, took or were stung by, and when.",
        "Bring a list of your medicines, or photos of the labels.",
        "Take a photo of any rash or swelling while it is visible.",
      ],
    },
    {
      id: "allergy-soon",
      specialty: "allergy",
      urgency: "within-days",
      title: "See an allergy clinician within a few days",
      explanation:
        "Your answers suggest an allergy specialist should see you soon to find the trigger and make an emergency plan. If you can't get an allergy visit within a few days, start with primary care.",
      prepare: [
        "Write down what happened, how fast it started and how long it lasted.",
        "List the foods, stings or medicines involved, with the date.",
        "Bring any emergency room notes and a list of your medicines.",
        "Ask about a written allergy action plan.",
      ],
    },
    {
      id: "allergy-routine",
      specialty: "allergy",
      urgency: "routine",
      title: "Book an allergy visit",
      explanation:
        "Your answers fit a regular appointment with an allergy specialist. Some clinics ask for a referral from primary care first. Ask the clinic whether to pause any allergy medicines before testing.",
      prepare: [
        "Keep a 1 to 2 week diary of symptoms and possible triggers.",
        "Bring a list of your medicines, including store-bought ones.",
        "Bring any past allergy test results.",
      ],
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Primary care is a good first stop for these symptoms. They can check you and refer you to an allergy clinic if needed. Book sooner if symptoms get worse.",
      prepare: ["Note when symptoms started and what seems to trigger them."],
    },
    {
      id: "allergy-ent",
      specialty: "ent",
      urgency: "routine",
      title: "See an ear, nose and throat clinician",
      explanation:
        "Nose symptoms on only one side, or nosebleeds, are best checked by an ear, nose and throat team. They can work with an allergy clinic if needed.",
      prepare: ["Note which side is affected and how often it happens."],
      continueWith: "ent",
    },
    {
      id: "allergy-derm",
      specialty: "dermatology",
      urgency: "routine",
      title: "See a skin clinician",
      explanation:
        "Itchy, dry or scaly rashes are usually best checked by a skin (dermatology) team. They can refer you for allergy testing if a trigger is suspected.",
      prepare: [
        "Take photos of the rash on good and bad days.",
        "List the soaps and creams you use.",
      ],
      continueWith: "dermatology",
    },
  ],
  routing: [
    {
      when: { anyOf: urgentFlags.map((f) => f.when) },
      outcome: "allergy-today",
      urgencyAtLeast: "same-day",
      reason: "Same-day warning sign reported.",
    },
    {
      when: {
        anyOf: [
          severeReaction,
          { q: "allergy-reason", is: "past-reaction" },
          { q: "allergy-plan", is: "no" },
        ],
      },
      outcome: "allergy-soon",
      urgencyAtLeast: "within-days",
      reason: "Past systemic reaction: needs allergy evaluation and an emergency action plan.",
    },
    {
      when: {
        allOf: [
          { q: "allergy-history", is: "past-severe" },
          { q: "allergy-reason", any: ["food", "sting", "medicine"] },
        ],
      },
      outcome: "allergy-soon",
      urgencyAtLeast: "within-days",
      reason: "New reaction in a person with prior severe reaction.",
    },
    {
      when: { q: "hives-features", is: "fever-joints" },
      outcome: "primary-care",
      urgencyAtLeast: "within-days",
      reason: "Hives with fever, joint pain or long-lasting bruising lesions.",
    },
    {
      when: { q: "hives-features", any: ["swelling-episodes", "new-medicine"] },
      outcome: "allergy-soon",
      urgencyAtLeast: "within-days",
      reason: "Recurrent angioedema or hives after a new medicine.",
    },
    {
      when: { q: "asthma-detail", is: "often" },
      urgencyAtLeast: "within-days",
      reason: "Poorly controlled asthma symptoms.",
    },
  ],
  fallbackOutcome: "allergy-routine",
});
