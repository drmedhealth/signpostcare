/**
 * Lungs & breathing intake. Emergencies first: coughing up more than a little
 * blood, blue or grey lips, breathlessness at rest or too breathless to speak,
 * sudden one-sided chest pain with breathlessness, and a home oxygen reading
 * below 92% or below the person's usual. Same-day patterns follow GINA/GOLD
 * flare guidance (a flare not settling with the person's own plan), fever
 * with breathlessness, borderline oxygen (92–94%), and breathlessness with
 * clot risk factors. Chronic cough over 8 weeks follows the CHEST/ERS
 * definition for a lung clinic referral.
 */
import type { Condition, Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

const BREATHLESS_REASON: Condition = {
  q: "lungs-reason",
  any: ["breathless", "flare", "wheeze"],
};

/** Breathlessness after surgery, a long trip or with a swollen leg (clot risk). */
const CLOT_RISK: Condition = {
  allOf: [BREATHLESS_REASON, { q: "lungs-history", is: "clot-risk" }],
};

/**
 * Same-day patterns, shared by the urgent red flags and the routing rule that
 * picks the "be seen today" outcome, so the title matches the urgency.
 */
const SAME_DAY: Condition = {
  anyOf: [
    { q: "lungs-oxygen", is: "92-94" },
    { q: "cough-features", is: "fever-breathless" },
    { q: "flare-detail", any: ["not-settling", "worse-days"] },
    { q: "breath-level", is: "minimal" },
    CLOT_RISK,
  ],
};

export const lungsPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "lungs",
  version: "1.0.0",
  title: "Lungs & breathing",
  specialty: "pulmonology",
  tagline: "Cough, wheeze, asthma, COPD or getting out of breath: find the right lung care.",
  audience: "adult",
  icon: "Wind",
  accent: SPECIALTIES.pulmonology.color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title:
          "Global Initiative for Chronic Obstructive Lung Disease (GOLD) Report: Global Strategy for Prevention, Diagnosis and Management of COPD",
      },
      {
        title:
          "Global Initiative for Asthma (GINA): Global Strategy for Asthma Management and Prevention",
      },
      {
        title:
          "Irwin RS et al. Classification of Cough as a Symptom in Adults and Management Algorithms: CHEST Guideline and Expert Panel Report. Chest 2018",
      },
      {
        title:
          "BTS Guideline for Oxygen Use in Adults in Healthcare and Emergency Settings (O'Driscoll et al., Thorax 2017)",
      },
      {
        title: "NICE NG12: Suspected cancer: recognition and referral (lung and pleural cancers)",
      },
    ],
  },
  questions: [
    {
      id: "lungs-now",
      prompt: "Right now or in the last few hours, are you having any of these?",
      help: "Choose all that apply.",
      kind: "multi",
      display: "cards",
      options: [
        {
          id: "blood",
          label: "Coughing up more than a little blood, or blood clots",
          hint: "More than a few streaks in your phlegm",
          icon: "Droplet",
        },
        {
          id: "blue",
          label: "Lips, face or fingertips turning blue or grey",
          icon: "Snowflake",
        },
        {
          id: "rest-breathless",
          label: "Short of breath while resting, or can't say a full sentence",
          icon: "Wind",
        },
        {
          id: "one-side-pain",
          label: "Sudden sharp pain on one side of the chest with shortness of breath",
          icon: "Zap",
        },
        { id: "none", label: "None of these", exclusive: true, icon: "Check" },
      ],
    },
    {
      id: "lungs-oxygen",
      prompt: "If you have a finger oxygen meter at home, what does it read right now?",
      help: "Sit still for a minute first. These meters can read too high on darker skin, so trust how you feel too.",
      kind: "single",
      options: [
        { id: "95-plus", label: "95% or higher" },
        { id: "92-94", label: "92% to 94%" },
        { id: "under-92", label: "Below 92%" },
        {
          id: "below-usual",
          label: "Lower than the usual number my care team told me to watch for",
        },
        { id: "no", label: "I don't have one, or haven't checked" },
      ],
    },
    {
      id: "lungs-reason",
      prompt: "What is the main reason for your visit?",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "cough",
          label: "A cough that won't go away",
          icon: "Wind",
          score: { "lungs-soon": 1 },
        },
        {
          id: "infection",
          label: "Cough with fever, chills or feeling very unwell",
          icon: "Thermometer",
          score: { "primary-care": 2, "lungs-soon": 1 },
        },
        {
          id: "breathless",
          label: "Getting short of breath with activity",
          icon: "Footprints",
          score: { "lungs-soon": 3 },
        },
        {
          id: "flare",
          label: "My asthma or COPD is acting up",
          icon: "TrendingUp",
          score: { "lungs-soon": 3 },
        },
        {
          id: "wheeze",
          label: "Wheezing or a tight chest",
          icon: "Waves",
          score: { "lungs-soon": 2 },
        },
        {
          id: "scan",
          label: "An abnormal chest X-ray or CT scan, or a spot on my lung",
          icon: "Microscope",
          score: { "lungs-soon": 4 },
        },
        {
          id: "sleep-breathing",
          label: "Snoring or stopping breathing in my sleep",
          icon: "Moon",
          score: { sleep: 4 },
        },
        {
          id: "smoker-check",
          label: "A lung check because I smoke or used to smoke",
          icon: "ShieldCheck",
          score: { "primary-care": 4 },
        },
        {
          id: "follow-up",
          label: "Follow-up for a known lung condition",
          icon: "ClipboardList",
          score: { "lungs-routine": 4 },
        },
      ],
    },
    {
      id: "cough-duration",
      prompt: "How long have you had the cough?",
      kind: "single",
      showIf: { q: "lungs-reason", any: ["cough", "infection"] },
      options: [
        { id: "under-3-weeks", label: "Less than 3 weeks", score: { "primary-care": 3 } },
        {
          id: "3-8-weeks",
          label: "3 to 8 weeks",
          score: { "primary-care": 2, "lungs-routine": 1 },
        },
        { id: "over-8-weeks", label: "More than 8 weeks", score: { "lungs-routine": 4 } },
      ],
    },
    {
      id: "cough-features",
      prompt: "Do any of these go with the cough?",
      kind: "multi",
      showIf: { q: "lungs-reason", any: ["cough", "infection"] },
      options: [
        { id: "fever-breathless", label: "Fever together with feeling short of breath" },
        {
          id: "blood-streaks",
          label: "Small streaks or spots of blood in the phlegm",
          score: { "lungs-soon": 4 },
        },
        {
          id: "weight-sweats",
          label: "Losing weight without trying, or soaking night sweats",
          score: { "lungs-soon": 4 },
        },
        {
          id: "hoarse",
          label: "A hoarse voice for more than 3 weeks",
          score: { "lungs-soon": 2 },
        },
        {
          id: "drip-heartburn",
          label: "A drippy nose, throat clearing or heartburn",
          score: { "primary-care": 1 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "flare-detail",
      prompt: "How is the flare going?",
      kind: "single",
      showIf: { q: "lungs-reason", is: "flare" },
      options: [
        {
          id: "not-settling",
          label: "My usual plan and rescue inhaler aren't helping like they normally do",
        },
        { id: "worse-days", label: "It is getting worse over the last few days" },
        {
          id: "night",
          label: "It wakes me at night but is steady",
          score: { "lungs-soon": 2 },
        },
        {
          id: "settling",
          label: "It is mild and getting better with my usual plan",
          score: { "lungs-routine": 3 },
        },
      ],
    },
    {
      id: "breath-level",
      prompt: "How much activity makes you short of breath?",
      kind: "single",
      showIf: { q: "lungs-reason", any: ["breathless", "wheeze"] },
      options: [
        { id: "minimal", label: "Getting dressed, or walking across a room" },
        { id: "one-flight", label: "One flight of stairs or one block" },
        { id: "heavy", label: "Only hard exercise or hurrying", score: { "lungs-routine": 2 } },
      ],
    },
    {
      id: "breath-new",
      prompt: "When did the shortness of breath start?",
      kind: "single",
      showIf: { q: "lungs-reason", any: ["breathless", "wheeze"] },
      options: [
        { id: "weeks", label: "In the last few weeks", score: { "lungs-soon": 2 } },
        { id: "months", label: "Months ago, slowly getting worse", score: { "lungs-soon": 1 } },
        {
          id: "years-stable",
          label: "Years ago and it hasn't changed",
          score: { "lungs-routine": 2 },
        },
      ],
    },
    {
      id: "wheeze-triggers",
      prompt: "What seems to set off the wheeze or tight chest?",
      kind: "multi",
      showIf: { q: "lungs-reason", any: ["wheeze", "flare"] },
      options: [
        {
          id: "allergens",
          label: "Pets, pollen, dust or mold",
          score: { allergy: 4 },
        },
        { id: "exercise-cold", label: "Exercise or cold air", score: { "lungs-routine": 1 } },
        {
          id: "work",
          label: "Something at work, and it's better on days off",
          score: { "lungs-routine": 2 },
        },
        { id: "colds", label: "Colds and chest infections", score: { "lungs-routine": 1 } },
        { id: "none", label: "None of these, or I'm not sure", exclusive: true },
      ],
    },
    {
      id: "lungs-smoke",
      prompt: "Do you smoke or vape, or did you in the past?",
      kind: "single",
      options: [
        { id: "current", label: "I smoke or vape now" },
        { id: "former", label: "I used to, but quit" },
        { id: "no", label: "No, never" },
      ],
    },
    {
      id: "lungs-history",
      prompt: "Do any of these apply to you?",
      kind: "multi",
      options: [
        { id: "asthma", label: "Asthma" },
        { id: "copd", label: "COPD or emphysema" },
        { id: "home-oxygen", label: "I use oxygen at home" },
        { id: "heart", label: "Heart failure or a weak heart" },
        { id: "weak-immune", label: "Cancer treatment or another reason for a weak immune system" },
        {
          id: "clot-risk",
          label: "Surgery, a long trip, or one swollen leg in the last 4 weeks",
        },
        { id: "pregnant", label: "Pregnant or gave birth in the last 6 weeks" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "lungs-cyanosis",
      when: { q: "lungs-now", is: "blue" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Blue or grey lips, face or fingertips mean the body may not be getting enough oxygen. Call 911 now. Sit upright while you wait.",
      clinicalLabel: "Central cyanosis",
    },
    {
      id: "lungs-rest-breathless",
      when: { q: "lungs-now", is: "rest-breathless" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Being short of breath at rest, or too breathless to finish a sentence, needs emergency care. Call 911 now. Sit upright while you wait.",
      clinicalLabel: "Dyspnea at rest / unable to complete sentences",
    },
    {
      id: "lungs-pleuritic-breathless",
      when: { q: "lungs-now", is: "one-side-pain" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Sudden sharp chest pain on one side with shortness of breath needs emergency care. Call 911 now. Do not drive yourself.",
      clinicalLabel: "Acute pleuritic chest pain with dyspnea (PE/pneumothorax concern)",
    },
    {
      id: "lungs-hemoptysis",
      when: { q: "lungs-now", is: "blood" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Coughing up more than a little blood needs to be checked in an emergency room now. Call 911 if there is a lot of blood or breathing is hard. Do not drive yourself.",
      clinicalLabel: "Hemoptysis beyond streaking",
    },
    {
      id: "lungs-hypoxia",
      when: { q: "lungs-oxygen", any: ["under-92", "below-usual"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "An oxygen reading below 92%, or below your usual number, needs to be checked in an emergency room now. Call 911 if you are struggling to breathe, or your lips turn blue or grey.",
      clinicalLabel: "SpO2 <92% or below personal baseline",
    },
    {
      id: "lungs-borderline-oxygen",
      when: { q: "lungs-oxygen", is: "92-94" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "An oxygen reading of 92% to 94% with breathing symptoms should be checked today. Go to an emergency room if it drops below 92% or breathing gets harder.",
      clinicalLabel: "SpO2 92–94%",
    },
    {
      id: "lungs-fever-breathless",
      when: { q: "cough-features", is: "fever-breathless" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A fever with shortness of breath should be checked today. Call 911 if breathing becomes hard at rest, or lips turn blue or grey.",
      clinicalLabel: "Fever with dyspnea",
    },
    {
      id: "lungs-flare-not-settling",
      when: { q: "flare-detail", any: ["not-settling", "worse-days"] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "An asthma or COPD flare that isn't settling with your usual plan should be checked today. Follow your action plan. Call 911 if you can't speak in full sentences or your lips turn blue or grey.",
      clinicalLabel: "Asthma/COPD exacerbation not responding to usual plan",
    },
    {
      id: "lungs-minimal-exertion",
      when: { q: "breath-level", is: "minimal" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "Getting short of breath with very little activity should be checked today. Call 911 if it happens at rest.",
      clinicalLabel: "Dyspnea on minimal exertion",
    },
    {
      id: "lungs-clot-risk",
      when: CLOT_RISK,
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "Shortness of breath after surgery, a long trip, or with one swollen leg should be checked today. Call 911 if you get chest pain or breathing gets hard.",
      clinicalLabel: "Dyspnea with VTE risk factors",
    },
  ],
  outcomes: [
    {
      id: "lungs-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today",
      explanation:
        "Your answers suggest your breathing should be checked today, at urgent care, a same-day lung clinic slot or an emergency room. If breathing gets hard at rest, call 911.",
      prepare: [
        "Bring your inhalers and a list of your other medicines.",
        "Bring any home oxygen meter readings.",
        "Bring your asthma or COPD action plan, if there is one.",
      ],
    },
    {
      id: "lungs-soon",
      specialty: "pulmonology",
      urgency: "within-days",
      title: "See a lung clinician within a few days",
      explanation:
        "Your answers suggest a lung (pulmonology) team should check this soon. If you can't get a lung clinic visit quickly, start with primary care.",
      prepare: [
        "Write down when your symptoms started and what makes them better or worse.",
        "Bring your inhalers and a list of your other medicines.",
        "Bring any chest X-ray, CT scan or breathing test results.",
      ],
    },
    {
      id: "lungs-routine",
      specialty: "pulmonology",
      urgency: "routine",
      title: "Book a lung clinic visit",
      explanation:
        "Your answers fit a regular visit with a lung (pulmonology) team. They may offer a breathing test to learn more.",
      prepare: [
        "Bring your inhalers and a list of your other medicines.",
        "Note any triggers at home or work.",
        "Bring past breathing test or scan results, if any.",
      ],
    },
    {
      id: "allergy",
      specialty: "allergy",
      urgency: "routine",
      title: "See an allergy clinician",
      explanation:
        "Your breathing symptoms seem tied to things like pets, pollen or dust. An allergy team can look into triggers and work with your lung or primary care team.",
      prepare: ["Note when and where symptoms happen, and what you were around."],
      continueWith: "allergy",
    },
    {
      id: "sleep",
      specialty: "sleep-medicine",
      urgency: "routine",
      title: "See a sleep medicine clinician",
      explanation:
        "Breathing problems that happen in sleep are checked by a sleep medicine team. You can continue in the sleep check to find the right next step.",
      prepare: ["Ask a bed partner what they notice at night."],
      continueWith: "sleep-medicine",
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Your primary care team is a good first stop for this. They can talk with you about lung screening if you smoke or used to, and refer you to a lung team if needed.",
      prepare: ["Write down roughly how many years you smoked and how much, if you did."],
    },
  ],
  routing: [
    {
      when: SAME_DAY,
      outcome: "lungs-today",
      urgencyAtLeast: "same-day",
      reason: "Breathing pattern that needs a same-day check.",
    },
    {
      when: { q: "cough-features", any: ["blood-streaks", "weight-sweats"] },
      outcome: "lungs-soon",
      urgencyAtLeast: "within-days",
      reason: "Blood-streaked phlegm, weight loss or night sweats.",
    },
    {
      when: { q: "lungs-reason", is: "scan" },
      urgencyAtLeast: "within-days",
      reason: "Abnormal chest imaging needs timely follow-up.",
    },
    {
      when: { q: "breath-new", is: "weeks" },
      urgencyAtLeast: "within-days",
      reason: "New shortness of breath in recent weeks.",
    },
    {
      when: {
        allOf: [
          { q: "lungs-reason", any: ["cough", "infection"] },
          { q: "lungs-history", any: ["copd", "home-oxygen", "weak-immune", "heart"] },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Cough with a chronic lung or heart condition, or a weak immune system.",
    },
    {
      when: { q: "lungs-reason", is: "infection" },
      urgencyAtLeast: "within-days",
      reason: "Cough with fever or feeling very unwell.",
    },
    {
      when: {
        allOf: [
          { q: "lungs-reason", is: "cough" },
          { q: "cough-duration", any: ["3-8-weeks", "over-8-weeks"] },
          { q: "lungs-smoke", any: ["current", "former"] },
          { age: { gte: 40 } },
        ],
      },
      outcome: "lungs-soon",
      urgencyAtLeast: "within-days",
      reason: "Cough over 3 weeks at age 40+ with a smoking history.",
    },
  ],
  fallbackOutcome: "lungs-soon",
});
