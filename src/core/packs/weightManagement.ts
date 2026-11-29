/**
 * Weight-management / GLP-1 clinic intake. It screens history that changes
 * which options a clinician can safely consider (thyroid cancer / MEN2,
 * pancreatitis, pregnancy, type 1 diabetes, eating disorders) and routes
 * accordingly. It never names or recommends a medicine.
 */
import type { Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

export const weightManagementPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "weight-management",
  version: "1.0.0",
  title: "Weight management",
  specialty: "weight-management",
  tagline: "Thinking about a medical weight program? Check which kind of visit fits you first.",
  audience: "adult",
  icon: "Scale",
  accent: SPECIALTIES["weight-management"].color,
  demographics: ["age", "sex", "height", "weight"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title:
          "AACE 2016 Comprehensive Clinical Practice Guidelines for Medical Care of Patients with Obesity",
      },
      {
        title:
          "AGA 2022 Clinical Practice Guideline on Pharmacological Interventions for Adults with Obesity",
      },
      {
        title:
          "U.S. FDA prescribing information (boxed warning: medullary thyroid carcinoma / MEN2) for GLP-1 receptor agonists",
      },
      {
        title:
          "USPSTF 2018: Behavioral Weight Loss Interventions to Prevent Obesity-Related Morbidity in Adults",
      },
      { title: "NICE CKS: Obesity" },
    ],
  },
  questions: [
    {
      id: "wm-goal",
      prompt: "What would you like help with?",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "medical-program",
          label: "Losing weight with a medical weight program",
          score: { "wm-clinic": 3 },
        },
        {
          id: "medicine-info",
          label: "Learning whether weight-loss medicine could be an option",
          score: { "wm-clinic": 3 },
        },
        { id: "maintain", label: "Keeping off weight I have lost", score: { "wm-clinic": 2 } },
        {
          id: "unexplained-loss",
          label: "I am losing weight without trying",
          score: { "primary-care-soon": 6 },
        },
        {
          id: "unexplained-gain",
          label: "I am gaining weight fast and don't know why",
          score: { "primary-care": 4 },
        },
      ],
    },
    {
      id: "wm-history",
      prompt: "Have you ever had any of these?",
      help: "This helps the clinic know which options are safe to talk about.",
      kind: "multi",
      options: [
        { id: "mtc", label: "Medullary thyroid cancer" },
        { id: "men2", label: "Multiple endocrine neoplasia type 2 (MEN2)" },
        { id: "pancreatitis", label: "Pancreatitis (swollen, painful pancreas)" },
        { id: "type1", label: "Type 1 diabetes" },
        { id: "type2", label: "Type 2 diabetes or prediabetes", score: { "wm-clinic": 1 } },
        {
          id: "eating-disorder",
          label: "An eating disorder (like anorexia, bulimia or binge eating)",
        },
        { id: "gallbladder", label: "Gallbladder problems" },
        { id: "kidney", label: "Kidney disease" },
        { id: "bariatric", label: "Weight-loss surgery" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wm-family",
      prompt: "Has a parent, brother, sister or child had any of these?",
      kind: "multi",
      options: [
        { id: "mtc", label: "Medullary thyroid cancer" },
        { id: "men2", label: "Multiple endocrine neoplasia type 2 (MEN2)" },
        { id: "not-sure", label: "I'm not sure" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wm-pregnancy",
      prompt: "Are you pregnant, breastfeeding, or planning a pregnancy in the next 6 months?",
      kind: "single",
      showIf: { allOf: [{ not: { sex: "male" } }, { age: { lt: 56 } }] },
      options: [
        { id: "pregnant", label: "I am pregnant or might be" },
        { id: "breastfeeding", label: "I am breastfeeding" },
        { id: "planning", label: "I am planning a pregnancy" },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "wm-eating-now",
      prompt:
        "In the past 3 months, have you made yourself throw up, used laxatives to lose weight, or felt your eating was out of control?",
      kind: "single",
      options: [
        { id: "often", label: "Yes, often" },
        { id: "sometimes", label: "Sometimes" },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "wm-symptoms",
      prompt: "Do you have any of these right now?",
      kind: "multi",
      options: [
        {
          id: "belly-back-pain",
          label: "Severe pain in the upper belly that goes to the back, with throwing up",
        },
        { id: "high-sugar", label: "Very thirsty, peeing a lot, and feeling weak or confused" },
        { id: "faint-dizzy", label: "Feeling faint or dizzy when standing" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wm-related",
      prompt: "Do you have any of these health issues?",
      help: "These can improve with weight care and help the clinic plan your visit.",
      kind: "multi",
      options: [
        { id: "high-bp", label: "High blood pressure", score: { "wm-clinic": 1 } },
        { id: "sleep-apnea", label: "Sleep apnea or loud snoring", score: { "wm-clinic": 1 } },
        { id: "joint-pain", label: "Knee, hip or back pain", score: { "wm-clinic": 1 } },
        { id: "cholesterol", label: "High cholesterol", score: { "wm-clinic": 1 } },
        { id: "fatty-liver", label: "Fatty liver", score: { "wm-clinic": 1 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wm-tried",
      prompt: "What have you tried before?",
      kind: "multi",
      options: [
        { id: "diet-exercise", label: "Changing food or activity on my own" },
        { id: "program", label: "A structured program or coach" },
        { id: "medicine", label: "Weight-loss medicine" },
        { id: "surgery", label: "Weight-loss surgery" },
        { id: "nothing", label: "Nothing yet", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "wm-severe-abdominal",
      when: { q: "wm-symptoms", is: "belly-back-pain" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Severe upper belly pain that goes to your back, with throwing up, needs care right away. Go to the nearest emergency room. Call 911 if you feel faint.",
      clinicalLabel: "Severe epigastric pain radiating to back with vomiting",
    },
    {
      id: "wm-hyperglycemia",
      when: { q: "wm-symptoms", is: "high-sugar" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "Strong thirst, peeing a lot and feeling weak or confused should be checked today. If you are very confused or breathing fast, call 911.",
      clinicalLabel: "Symptoms of significant hyperglycemia",
    },
    {
      id: "wm-purging",
      when: {
        anyOf: [
          { q: "wm-eating-now", is: "often" },
          {
            allOf: [
              { q: "wm-eating-now", is: "sometimes" },
              { q: "wm-symptoms", is: "faint-dizzy" },
            ],
          },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Please talk with a clinician today",
      message:
        "What you described can strain your body. Please talk with a clinician today. You can also reach the ANAD helpline or call or text 988 any time.",
      clinicalLabel: "Frequent purging/loss-of-control eating",
    },
    {
      id: "wm-very-low-bmi",
      when: { bmi: { lt: 16 } },
      level: "urgent",
      action: "urgent-care-today",
      title: "Please talk with a clinician today",
      message:
        "Your height and weight suggest a very low body weight. Please talk with a clinician today.",
      clinicalLabel: "BMI under 16",
    },
  ],
  outcomes: [
    {
      id: "wm-clinic",
      specialty: "weight-management",
      urgency: "routine",
      title: "Book a weight-management visit",
      explanation:
        "Your answers fit a visit with a weight-management team. They will review your health history and talk through options that are safe for you.",
      prepare: [
        "Bring a list of all medicines and supplements you take.",
        "Bring any recent lab results.",
        "Think about your goals and what has or hasn't worked before.",
      ],
    },
    {
      id: "wm-review-first",
      specialty: "primary-care",
      urgency: "routine",
      title: "Talk with your primary care or specialist team first",
      explanation:
        "Some of your health history means a clinician who knows you should review which weight options are safe before you start a weight program.",
      prepare: ["Bring any records about the condition you selected."],
    },
    {
      id: "wm-endocrine",
      specialty: "endocrinology",
      urgency: "routine",
      title: "Talk with your diabetes (endocrinology) team",
      explanation:
        "With type 1 diabetes, weight care is best planned with the team that helps you manage your diabetes.",
    },
    {
      id: "wm-pregnancy",
      specialty: "obgyn",
      urgency: "routine",
      title: "Talk with your OB/GYN or pregnancy care team",
      explanation:
        "During pregnancy, breastfeeding, or while planning a pregnancy, weight care is different. Your OB/GYN team is the right place to start.",
    },
    {
      id: "wm-eating-support",
      specialty: "mental-health",
      urgency: "within-days",
      title: "Talk with an eating and mental health professional",
      explanation:
        "Your answers about eating suggest that support from a mental health professional who works with eating concerns should come first. You deserve care that is safe for you.",
      prepare: ["You can call or text 988 any time if you feel overwhelmed."],
    },
    {
      id: "primary-care-soon",
      specialty: "primary-care",
      urgency: "within-days",
      title: "See your primary care clinician soon",
      explanation:
        "Losing weight without trying should be checked by your primary care team soon, before any weight program.",
      prepare: ["Note how much weight was lost and over how long."],
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Fast weight gain without a clear reason is best checked by your primary care team first.",
    },
  ],
  routing: [
    {
      when: { q: "wm-pregnancy", any: ["pregnant", "breastfeeding", "planning"] },
      outcome: "wm-pregnancy",
      reason: "Pregnant, breastfeeding or planning pregnancy.",
    },
    {
      when: {
        anyOf: [
          { q: "wm-history", is: "eating-disorder" },
          { q: "wm-eating-now", any: ["often", "sometimes"] },
        ],
      },
      outcome: "wm-eating-support",
      reason: "Past or current eating-disorder concerns.",
    },
    {
      when: { bmi: { lt: 18.5 } },
      outcome: "wm-review-first",
      reason: "BMI under 18.5: weight-loss care is not the right starting point.",
    },
    {
      when: { q: "wm-goal", is: "unexplained-loss" },
      outcome: "primary-care-soon",
      reason: "Unintentional weight loss.",
    },
    {
      when: { q: "wm-history", is: "type1" },
      outcome: "wm-endocrine",
      reason: "Type 1 diabetes.",
    },
    {
      when: {
        anyOf: [
          { q: "wm-history", any: ["mtc", "men2", "pancreatitis"] },
          { q: "wm-family", any: ["mtc", "men2"] },
        ],
      },
      outcome: "wm-review-first",
      reason:
        "Personal or family history of medullary thyroid cancer or MEN2, or past pancreatitis.",
    },
    {
      when: { age: { lt: 18 } },
      outcome: "wm-review-first",
      reason: "Under 18: weight care should start with a pediatric or primary care team.",
    },
  ],
  fallbackOutcome: "wm-clinic",
});
