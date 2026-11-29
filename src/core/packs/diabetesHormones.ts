/**
 * Diabetes & hormones intake. Emergencies first, described by what the
 * person notices rather than by name: very high sugar with vomiting, belly
 * pain or deep fast breathing, or with confusion; moderate or large ketones;
 * low sugar that won't come up or with passing out; neck swelling with
 * trouble swallowing or breathing; adrenal or pituitary problems with
 * vomiting or collapse; and a racing heart with fever or agitation. Same-day
 * patterns follow the ADA Standards of Care (readings over about 300 mg/dL,
 * a severe low in the past month, an infected foot wound, sick days with
 * vomiting). Sugar ranges appear only in option labels, in both mg/dL and
 * mmol/L, so outcome text never carries numbers that read like doses.
 */
import type { Condition, Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

const DIABETES_REASON: Condition = {
  q: "dh-reason",
  any: ["diabetes-known", "sugar-check"],
};

/**
 * Same-day patterns, shared by the urgent red flags and the routing rule that
 * picks the "be seen today" outcome, so the title matches the urgency.
 */
const SAME_DAY: Condition = {
  anyOf: [
    { q: "sugar-reading", is: "over-300" },
    { q: "sugar-lows", is: "needed-help" },
    { q: "sugar-symptoms", any: ["vomiting", "foot-wound"] },
  ],
};

export const diabetesHormonesPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "diabetes-hormones",
  version: "1.0.0",
  title: "Diabetes & hormones",
  specialty: "endocrinology",
  tagline:
    "Blood sugar, thyroid, weight or hormone changes: find the right care and how soon to go.",
  audience: "adult",
  icon: "Activity",
  accent: SPECIALTIES.endocrinology.color,
  demographics: ["age", "sex", "height", "weight"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      { title: "American Diabetes Association: Standards of Care in Diabetes (current edition)" },
      {
        title:
          "ADA/EASD/JDRF/AACE/ESE/DTS Consensus Report: Hyperglycemic Crises in Adult Patients With Diabetes (Diabetes Care 2024)",
      },
      {
        title:
          "Endocrine Society Clinical Practice Guideline: Management of Hypoglycemia in Diabetes at High Risk (2023)",
      },
      { title: "American Thyroid Association: Thyroid nodules and goiter patient information" },
      { title: "NIDDK: Diabetes, thyroid and endocrine disease patient education" },
    ],
  },
  questions: [
    {
      id: "dh-now",
      prompt: "Right now or today, are you having any of these?",
      help: "Choose all that apply.",
      kind: "multi",
      display: "cards",
      options: [
        {
          id: "high-sick",
          label: "A very high sugar reading with throwing up, belly pain or deep, fast breathing",
          hint: "Or a fruity smell on the breath",
          icon: "TrendingUp",
        },
        {
          id: "high-confused",
          label: "A very high sugar reading with confusion or being very sleepy",
          icon: "TrendingUp",
        },
        {
          id: "low-not-better",
          label: "A low sugar reading that won't come up, even after having sugar",
          icon: "TrendingDown",
        },
        {
          id: "low-passed-out",
          label: "Passed out, or needed someone else's help, because of a low sugar",
          icon: "TrendingDown",
        },
        {
          id: "neck-swelling",
          label: "Swelling in the neck with trouble swallowing or breathing",
          icon: "TriangleAlert",
        },
        {
          id: "adrenal",
          label:
            "I have an adrenal or pituitary problem (or take daily steroid pills) and I'm throwing up, very weak or faint",
          icon: "Pill",
        },
        {
          id: "racing-fever",
          label: "A racing heartbeat with a high fever, or with feeling very agitated",
          icon: "HeartPulse",
        },
        { id: "none", label: "None of these", exclusive: true, icon: "Check" },
      ],
    },
    {
      id: "dh-reason",
      prompt: "What is the main reason for your visit?",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "diabetes-known",
          label: "I have diabetes and my sugars are out of range",
          icon: "Droplet",
          score: { "endo-soon": 2, "primary-care": 1 },
        },
        {
          id: "sugar-check",
          label: "I think my blood sugar may be high, or I want to be checked",
          icon: "Droplet",
          score: { "primary-care": 3 },
        },
        {
          id: "prediabetes",
          label: "I was told my sugar is a little high (prediabetes)",
          icon: "Gauge",
          score: { "primary-care": 3 },
        },
        {
          id: "thyroid",
          label: "Thyroid concerns, or a lump or swelling in the neck",
          icon: "CircleDot",
          score: { "endo-routine": 3 },
        },
        {
          id: "weight",
          label: "Weight changes I think could be hormone-related",
          icon: "Scale",
          score: { "primary-care": 2, "weight-management": 1 },
        },
        {
          id: "periods-hair",
          label: "Irregular periods, extra face or body hair, or adult acne",
          icon: "Flower2",
          score: { "womens-health": 2, "endo-routine": 1 },
        },
        {
          id: "sex-hormones",
          label: "Low sex drive, erection problems, or low energy",
          icon: "Activity",
          score: { "primary-care": 2, "endo-routine": 1 },
        },
        {
          id: "bones",
          label: "Thin bones, or a broken bone from a small fall",
          icon: "Bone",
          score: { "endo-routine": 3 },
        },
        {
          id: "abnormal-test",
          label: "An abnormal hormone, calcium or adrenal test, or a referral",
          icon: "FlaskConical",
          score: { "endo-soon": 3 },
        },
        {
          id: "follow-up",
          label: "Follow-up for a known hormone condition",
          icon: "ClipboardList",
          score: { "endo-routine": 4 },
        },
      ],
    },
    // --- blood sugar ------------------------------------------------------
    {
      id: "sugar-reading",
      prompt: "What have your blood sugar readings been lately?",
      help: "Use your meter, sensor or a recent clinic test. Choose the closest range.",
      kind: "single",
      showIf: DIABETES_REASON,
      options: [
        {
          id: "over-300",
          label: "Often over 300 mg/dL (16.7 mmol/L), or my meter says HI",
        },
        {
          id: "250-300",
          label: "Mostly 250 to 300 mg/dL (13.9 to 16.7 mmol/L)",
          score: { "endo-soon": 3 },
        },
        {
          id: "180-250",
          label: "Mostly 180 to 250 mg/dL (10 to 13.9 mmol/L)",
          score: { "endo-soon": 1, "primary-care": 1 },
        },
        {
          id: "in-range",
          label: "Mostly in the range my care team set",
          score: { "primary-care": 2 },
        },
        { id: "no", label: "I don't check, or I don't know" },
      ],
    },
    {
      id: "sugar-lows",
      prompt:
        "In the past month, have you had low sugars (under 70 mg/dL or 3.9 mmol/L), or felt shaky, sweaty and confused?",
      kind: "single",
      showIf: { q: "dh-reason", is: "diabetes-known" },
      options: [
        { id: "no", label: "No lows" },
        { id: "few", label: "Once or twice, and I handled it myself", score: { "endo-soon": 1 } },
        { id: "weekly", label: "Every week, or with no warning signs", score: { "endo-soon": 4 } },
        { id: "needed-help", label: "I needed someone's help, or passed out" },
      ],
    },
    {
      id: "sugar-symptoms",
      prompt: "Do you have any of these?",
      kind: "multi",
      showIf: DIABETES_REASON,
      options: [
        {
          id: "ketones",
          label: "A home ketone test that shows moderate or large ketones",
        },
        { id: "vomiting", label: "Throwing up, or can't keep fluids down" },
        {
          id: "foot-wound",
          label: "A sore on the foot that is red, warm, swollen, draining or smells",
        },
        {
          id: "thirst",
          label: "Very thirsty and peeing a lot",
          score: { "endo-soon": 1, "primary-care": 1 },
        },
        {
          id: "weight-loss",
          label: "Losing weight without trying",
          score: { "endo-soon": 2 },
        },
        { id: "blurry", label: "Blurry vision", score: { "primary-care": 1 } },
        {
          id: "foot-numb",
          label: "Numb, tingling or burning feet",
          score: { "primary-care": 1 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "diabetes-care",
      prompt: "How is your diabetes cared for now?",
      kind: "single",
      showIf: { q: "dh-reason", is: "diabetes-known" },
      options: [
        {
          id: "insulin",
          label: "I use insulin shots or an insulin pump",
          score: { "endo-soon": 1 },
        },
        { id: "other-meds", label: "I take other diabetes medicines" },
        { id: "lifestyle", label: "Food and activity only" },
        {
          id: "new",
          label: "I was told I have diabetes in the last 3 months",
          score: { "endo-soon": 1 },
        },
      ],
    },
    // --- thyroid ----------------------------------------------------------
    {
      id: "thyroid-detail",
      prompt: "Do any of these fit?",
      kind: "multi",
      showIf: { q: "dh-reason", is: "thyroid" },
      options: [
        {
          id: "lump-growing",
          label: "A lump or swelling in the neck that is growing quickly",
          score: { "endo-soon": 4 },
        },
        {
          id: "hoarse",
          label: "A hoarse voice for more than 3 weeks",
          score: { "endo-soon": 3 },
        },
        {
          id: "tight-lying",
          label: "My neck feels tight when I swallow or lie flat",
          score: { "endo-soon": 3 },
        },
        {
          id: "racing-shaky",
          label: "Racing heart, shaky hands, feeling hot, or losing weight",
          score: { "endo-soon": 3 },
        },
        {
          id: "eyes",
          label: "Eyes bulging, gritty or red, or double vision",
          score: { "endo-soon": 3 },
        },
        {
          id: "slow-tired",
          label: "Tired, feeling cold, dry skin, constipation, or gaining weight",
          score: { "primary-care": 1 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "thyroid-test",
      prompt: "Have you had a thyroid blood test or neck scan?",
      kind: "single",
      showIf: { q: "dh-reason", is: "thyroid" },
      options: [
        { id: "abnormal", label: "Yes, and it was not normal", score: { "endo-soon": 2 } },
        { id: "normal", label: "Yes, and it was normal", score: { "primary-care": 2 } },
        { id: "no", label: "No, or I don't know", score: { "primary-care": 2 } },
      ],
    },
    // --- other hormones ---------------------------------------------------
    {
      id: "hormone-signs",
      prompt: "Have you noticed any of these?",
      kind: "multi",
      showIf: {
        q: "dh-reason",
        any: ["weight", "periods-hair", "sex-hormones", "abnormal-test", "follow-up"],
      },
      options: [
        {
          id: "side-vision",
          label: "Losing side vision, or new headaches that keep coming back",
          score: { "endo-soon": 4 },
        },
        {
          id: "nipple-fluid",
          label: "Milky fluid from the nipples when not breastfeeding",
          score: { "endo-soon": 4 },
        },
        {
          id: "stretch-bruise",
          label: "New purple stretch marks, a rounder face, or bruising easily",
          score: { "endo-soon": 4 },
        },
        {
          id: "spells",
          label: "Spells of pounding heart, sweating and headache",
          score: { "endo-soon": 4 },
        },
        {
          id: "salt-dizzy",
          label: "Craving salt, darker skin, and feeling dizzy when standing",
          score: { "endo-soon": 4 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "dh-pregnant",
      prompt: "Are you pregnant, or could you be?",
      kind: "single",
      showIf: { allOf: [{ sex: "female" }, { age: { lt: 55 } }] },
      options: [
        { id: "yes", label: "Yes, or I might be" },
        { id: "no", label: "No" },
        { id: "planning", label: "No, but I'm planning a pregnancy" },
      ],
    },
    {
      id: "dh-history",
      prompt: "Do any of these apply to you?",
      kind: "multi",
      options: [
        { id: "family-diabetes", label: "A parent, brother or sister with diabetes" },
        { id: "high-bp", label: "High blood pressure" },
        { id: "past-pregnancy-sugar", label: "High blood sugar during a past pregnancy" },
        { id: "heart-disease", label: "Heart disease or a past stroke" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "dh-high-confused",
      when: { q: "dh-now", is: "high-confused" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "A very high sugar with confusion or being very sleepy needs emergency care right now. Call 911. Do not drive.",
      clinicalLabel: "Severe hyperglycemia with altered mental status",
    },
    {
      id: "dh-low-severe",
      when: { q: "dh-now", any: ["low-not-better", "low-passed-out"] },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "A low sugar that won't come up, or one that caused passing out, needs emergency care. Call 911 now. Stay with someone, and do not drive.",
      clinicalLabel: "Severe or refractory hypoglycemia",
    },
    {
      id: "dh-neck-airway",
      when: { q: "dh-now", is: "neck-swelling" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Neck swelling with trouble swallowing or breathing needs to be checked in an emergency room now. Call 911 if breathing is hard or getting worse.",
      clinicalLabel: "Neck mass/goiter with dysphagia or airway symptoms",
    },
    {
      id: "dh-high-sick",
      when: {
        anyOf: [
          { q: "dh-now", is: "high-sick" },
          { q: "sugar-symptoms", is: "ketones" },
          {
            allOf: [
              { q: "sugar-reading", is: "over-300" },
              { q: "sugar-symptoms", is: "vomiting" },
            ],
          },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A very high sugar with throwing up, belly pain, fast breathing or ketones needs emergency care now. Go to the nearest emergency room. Call 911 if very sleepy or confused. Do not drive yourself.",
      clinicalLabel: "Hyperglycemia with vomiting/abdominal pain/Kussmaul breathing or ketones",
    },
    {
      id: "dh-adrenal",
      when: { q: "dh-now", is: "adrenal" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "With an adrenal or pituitary problem, or daily steroid pills, throwing up or feeling very weak or faint needs emergency care now. Bring your steroid emergency card if there is one. Call 911 if faint or confused.",
      clinicalLabel:
        "Possible adrenal crisis (vomiting/weakness with adrenal insufficiency or steroids)",
    },
    {
      id: "dh-racing-fever",
      when: { q: "dh-now", is: "racing-fever" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A racing heartbeat with a high fever or strong agitation needs to be checked in an emergency room now. Call 911 if confused, faint or short of breath.",
      clinicalLabel: "Tachycardia with fever or agitation (thyroid storm concern)",
    },
    {
      id: "dh-very-high",
      when: { q: "sugar-reading", is: "over-300" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "Very high readings on your meter should be checked today. Call your diabetes care team now. Go to an emergency room if you start throwing up, get belly pain or fast breathing.",
      clinicalLabel: "Glucose >300 mg/dL (16.7 mmol/L) or meter HI",
    },
    {
      id: "dh-recent-severe-low",
      when: { q: "sugar-lows", is: "needed-help" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A low sugar that needed someone's help or caused passing out should be talked through with your diabetes care team today. Please don't drive until then.",
      clinicalLabel: "Level 3 hypoglycemia in past month",
    },
    {
      id: "dh-sick-day",
      when: { q: "sugar-symptoms", is: "vomiting" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "Throwing up or not keeping fluids down with diabetes should be checked today. Call your diabetes care team now. Go to an emergency room if sugar readings are very high or breathing gets fast.",
      clinicalLabel: "Vomiting/unable to keep fluids down with diabetes",
    },
    {
      id: "dh-foot-infection",
      when: { q: "sugar-symptoms", is: "foot-wound" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be checked today",
      message:
        "A red, warm, swollen or draining sore on the foot should be checked today. Go to an emergency room if there is a fever or the redness is spreading fast.",
      clinicalLabel: "Diabetic foot wound with signs of infection",
    },
  ],
  outcomes: [
    {
      id: "endo-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today",
      explanation:
        "Your answers suggest this should be checked today, at urgent care, a same-day slot with your diabetes care team or an emergency room.",
      prepare: [
        "Bring your meter or sensor, and your recent readings.",
        "Bring a list of your medicines.",
        "Bring someone with you if you can. Please don't drive yourself if you feel unwell.",
      ],
    },
    {
      id: "endo-soon",
      specialty: "endocrinology",
      urgency: "within-days",
      title: "See a hormone and diabetes clinician within a few days",
      explanation:
        "Your answers suggest an endocrinology (hormone and diabetes) team should look at this soon. If you can't get an endocrinology visit quickly, start with primary care.",
      prepare: [
        "Bring your meter or sensor readings from the last 2 weeks, if you check.",
        "Bring a list of your medicines and supplements.",
        "Bring any recent blood test or scan results.",
      ],
    },
    {
      id: "endo-routine",
      specialty: "endocrinology",
      urgency: "routine",
      title: "Book an endocrinology visit",
      explanation:
        "Your answers fit a regular visit with an endocrinology (hormone and diabetes) team.",
      prepare: [
        "Bring past hormone blood tests, scans or bone density results, if any.",
        "Bring a list of your medicines and supplements.",
      ],
    },
    {
      id: "weight-management",
      specialty: "weight-management",
      urgency: "routine",
      title: "See a weight management team",
      explanation:
        "A weight management team can help with weight and blood sugar together, and works with your primary care team.",
      prepare: ["Note any weight changes over the last year."],
      continueWith: "weight-management",
    },
    {
      id: "womens-health",
      specialty: "obgyn",
      urgency: "routine",
      title: "See a women's health clinician",
      explanation:
        "Period changes, extra hair growth and acne are often looked at first by a women's health (OB/GYN) team, who can involve endocrinology if needed.",
      prepare: [
        "Track your periods for 2–3 months if you can: start dates and how long they last.",
      ],
      continueWith: "womens-health",
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Your primary care team is a good first stop. They can do blood tests and refer you to endocrinology if needed.",
      prepare: ["Bring a list of your medicines.", "Bring any recent blood test results."],
    },
  ],
  routing: [
    {
      when: SAME_DAY,
      outcome: "endo-today",
      urgencyAtLeast: "same-day",
      reason: "Blood sugar pattern or foot wound that needs a same-day check.",
    },
    {
      when: {
        allOf: [
          { q: "dh-pregnant", is: "yes" },
          { q: "dh-reason", any: ["diabetes-known", "sugar-check", "thyroid"] },
        ],
      },
      outcome: "endo-soon",
      urgencyAtLeast: "within-days",
      reason: "Blood sugar or thyroid concern during pregnancy.",
    },

    {
      when: { q: "sugar-reading", is: "250-300" },
      urgencyAtLeast: "within-days",
      reason: "Readings mostly 250–300 mg/dL (13.9–16.7 mmol/L).",
    },
    {
      when: { q: "sugar-lows", is: "weekly" },
      outcome: "endo-soon",
      urgencyAtLeast: "within-days",
      reason: "Frequent or unrecognized low blood sugar.",
    },
    {
      when: {
        allOf: [
          { q: "dh-reason", any: ["prediabetes", "weight"] },
          { bmi: { gte: 30 } },
          {
            not: {
              q: "hormone-signs",
              any: ["side-vision", "nipple-fluid", "stretch-bruise", "spells", "salt-dizzy"],
            },
          },
        ],
      },
      outcome: "weight-management",
      reason: "Prediabetes or weight concern with BMI 30 or more and no specific hormone signs.",
    },
    {
      when: { q: "sugar-symptoms", is: "weight-loss" },
      urgencyAtLeast: "within-days",
      reason: "Unintended weight loss with high blood sugar.",
    },
    {
      when: {
        allOf: [
          { q: "dh-reason", is: "sugar-check" },
          { q: "sugar-symptoms", any: ["thirst", "blurry"] },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Possible high blood sugar with symptoms, not yet tested.",
    },
  ],
  fallbackOutcome: "endo-soon",
});
