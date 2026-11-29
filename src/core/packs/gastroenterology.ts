/**
 * Gastroenterology (digestion) intake. Bleeding from the gut, a rigid or
 * severely painful belly, food stuck in the esophagus, dehydration that
 * can't be fixed by drinking, and yellow skin with pain or fever all stop
 * the flow, because each can need hospital care within hours. Alarm
 * features from the ACG and NICE referral guidance (weight loss, night
 * symptoms, low iron, new symptoms in midlife) raise urgency to a
 * gastroenterology visit within days.
 */
import type { Pack, RedFlag } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

// Same-day signs. Kept in one list so the routing rule that sends these
// cases to a same-day visit can never drift from the flags themselves.
const urgentFlags: RedFlag[] = [
  {
    id: "gi-pain-fever",
    when: {
      allOf: [
        { q: "gi-reason", is: "belly-pain" },
        { q: "gi-fever", is: "yes" },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Belly pain with a fever should be checked today. Go to the emergency room if the pain gets severe, your belly gets hard, or you can't keep fluids down.",
    clinicalLabel: "Abdominal pain with fever",
  },
  {
    id: "gi-pain-steady",
    when: { q: "pain-features", is: "steady-worse" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Belly pain that keeps getting worse over hours should be checked today. Go to the emergency room if it becomes severe or a fever starts.",
    clinicalLabel: "Progressive abdominal pain over hours",
  },
  {
    id: "gi-pain-pregnant",
    when: {
      allOf: [
        { q: "gi-reason", is: "belly-pain" },
        { q: "gi-history", is: "pregnant" },
      ],
    },
    level: "urgent",
    action: "go-to-er",
    title: "Be checked today",
    message:
      "Belly pain when you are or could be pregnant should be checked today. An emergency room is the safest place. Call 911 if the pain is severe, you are bleeding, or you feel faint.",
    clinicalLabel: "Abdominal pain with possible pregnancy",
  },
  {
    id: "gi-dehydration-risk",
    when: {
      q: "gi-fluids",
      any: ["cant-keep-fluids", "little-urine", "dizzy-standing", "very-weak"],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "These can be early signs of losing too much fluid. Please be checked today. Take small sips often. Go to the emergency room if you can't keep any fluids down.",
    clinicalLabel: "Signs of dehydration",
  },
  {
    id: "gi-bloody-diarrhea",
    when: {
      anyOf: [
        { q: "diarrhea-features", is: "blood" },
        {
          allOf: [
            { q: "gi-reason", is: "diarrhea" },
            { q: "gi-fever", is: "yes" },
          ],
        },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Diarrhea with blood or with a fever should be checked today. Drink fluids in small sips. Go to the emergency room if you feel faint or can't keep fluids down.",
    clinicalLabel: "Bloody or febrile diarrhea",
  },
  {
    id: "gi-dark-blood",
    when: { q: "bleed-detail", is: "mixed-dark" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Dark red blood mixed into the stool should be checked today. Call 911 if you pass a lot of blood or feel faint.",
    clinicalLabel: "Maroon or dark red blood mixed in stool",
  },
  {
    id: "gi-bleed-thinner",
    when: {
      allOf: [
        { q: "gi-reason", is: "rectal-bleeding" },
        { q: "gi-history", is: "blood-thinner" },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Bleeding from the bottom while taking a blood thinner should be checked today. Do not stop any medicine on your own. Call 911 if you pass a lot of blood or feel faint.",
    clinicalLabel: "Rectal bleeding on anticoagulant or antiplatelet",
  },
  {
    id: "gi-yellow-skin",
    when: {
      anyOf: [
        { q: "liver-detail", is: "yellow-skin" },
        { q: "pain-features", is: "yellow-skin" },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "New yellow skin or eyes should be checked today. Go to the emergency room if you get belly pain, a fever, or feel confused or very sleepy.",
    clinicalLabel: "New jaundice",
  },
  {
    id: "gi-after-procedure",
    when: {
      allOf: [
        { q: "gi-history", is: "recent-procedure" },
        {
          anyOf: [
            { q: "gi-reason", any: ["belly-pain", "rectal-bleeding", "nausea-vomiting"] },
            { q: "gi-fever", is: "yes" },
          ],
        },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Pain, bleeding, vomiting or fever within 2 weeks of a belly surgery or scope procedure should be checked today. Call the team that did the procedure first if you can.",
    clinicalLabel: "Symptoms within 2 weeks of abdominal surgery or endoscopy",
  },
  {
    id: "gi-fever-weak-immune",
    when: {
      allOf: [
        { q: "gi-history", is: "weak-immune" },
        { q: "gi-fever", is: "yes" },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "A fever with stomach or bowel symptoms when your immune system is weak should be checked today. Call your care team now.",
    clinicalLabel: "Fever with GI symptoms, immunocompromised",
  },
];

export const gastroenterologyPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "gastroenterology",
  version: "1.0.0",
  title: "Digestion & stomach",
  specialty: "gastroenterology",
  tagline:
    "Heartburn, belly pain, bowel changes, bleeding or swallowing trouble: find the right care and how soon.",
  audience: "adult",
  icon: SPECIALTIES.gastroenterology.icon,
  accent: SPECIALTIES.gastroenterology.color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title:
          "ACG Clinical Guideline: Upper Gastrointestinal and Ulcer Bleeding (Laine et al., Am J Gastroenterol 2021)",
      },
      {
        title:
          "ACG Clinical Guideline: Management of Patients With Acute Lower Gastrointestinal Bleeding (Sengupta et al., 2023)",
      },
      {
        title: "ACG and CAG Clinical Guideline: Management of Dyspepsia (Moayyedi et al., 2017)",
      },
      {
        title:
          "ACG Clinical Guidelines: Colorectal Cancer Screening 2021 and USPSTF Colorectal Cancer Screening Recommendation 2021",
      },
      {
        title:
          "NICE NG12: Suspected cancer: recognition and referral (lower and upper gastrointestinal sections)",
      },
      {
        title: "NIDDK: Digestive Diseases patient information (GI bleeding, dysphagia, diarrhea)",
      },
    ],
  },
  questions: [
    {
      id: "gi-now",
      prompt: "Right now or in the last day, have you had any of these?",
      help: "Choose all that apply.",
      kind: "multi",
      options: [
        {
          id: "vomit-blood",
          label: "Vomiting blood, or vomit that looks like coffee grounds",
        },
        {
          id: "heavy-blood",
          label: "A lot of blood from your bottom, or passing blood clots",
        },
        {
          id: "black-stool",
          label: "Black, tar-like or sticky stools",
        },
        { id: "severe-pain", label: "Severe belly pain that is constant and won't ease" },
        {
          id: "rigid-belly",
          label: "Belly feels hard, or hurts badly to move, cough or touch",
        },
        {
          id: "food-stuck",
          label: "Food stuck in your throat or chest, or can't swallow your own spit",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "gi-reason",
      prompt: "What is the main reason for your visit?",
      help: "Pick the one that bothers you most.",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "heartburn",
          label: "Heartburn, acid taste or upper belly burning",
          score: { "primary-care": 2, "gi-routine": 1 },
        },
        {
          id: "swallowing",
          label: "Trouble swallowing, or food feels like it sticks",
          score: { "gi-soon": 3 },
        },
        { id: "belly-pain", label: "Belly pain or cramping", score: { "gi-soon": 2 } },
        {
          id: "nausea-vomiting",
          label: "Nausea or vomiting",
          score: { "primary-care": 2, "gi-soon": 1 },
        },
        {
          id: "diarrhea",
          label: "Diarrhea (loose or watery stools)",
          score: { "primary-care": 2 },
        },
        {
          id: "constipation",
          label: "Constipation or hard stools",
          score: { "primary-care": 2, "gi-routine": 1 },
        },
        {
          id: "bowel-change",
          label: "A change in my bowel habits that has lasted weeks",
          hint: "Going more or less often, or stools that look different",
          score: { "gi-soon": 3 },
        },
        {
          id: "rectal-bleeding",
          label: "A small amount of blood when I wipe or on the stool",
          score: { "gi-soon": 3 },
        },
        {
          id: "bloating",
          label: "Bloating or gas",
          score: { "gi-routine": 2, "primary-care": 1 },
        },
        {
          id: "liver",
          label: "Yellow skin or eyes, or an abnormal liver test",
          score: { "gi-soon": 3 },
        },
        {
          id: "screening",
          label: "Colon screening (colonoscopy or a stool test)",
          score: { "gi-screening": 4 },
        },
        {
          id: "follow-up",
          label: "Follow-up for a known stomach, bowel or liver condition",
          score: { "gi-routine": 3 },
        },
      ],
    },
    {
      id: "gi-duration",
      prompt: "When did this start?",
      kind: "single",
      showIf: { not: { q: "gi-reason", any: ["screening", "follow-up"] } },
      options: [
        { id: "under-2-days", label: "In the last 2 days" },
        { id: "2-14-days", label: "2 days to 2 weeks ago" },
        { id: "2-8-weeks", label: "2 to 8 weeks ago" },
        {
          id: "over-2-months",
          label: "More than 2 months ago",
          score: { "gi-routine": 2 },
        },
      ],
    },
    {
      id: "gi-fever",
      prompt: "Do you have a fever of 100.4°F (38°C) or higher, or shaking chills?",
      kind: "single",
      showIf: {
        q: "gi-reason",
        any: ["belly-pain", "nausea-vomiting", "diarrhea", "liver", "rectal-bleeding"],
      },
      options: [
        { id: "yes", label: "Yes" },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "pain-features",
      prompt: "Tell us more about the belly pain.",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "gi-reason", is: "belly-pain" },
      options: [
        {
          id: "moved-right",
          label: "It started near the belly button and moved to the lower right side",
        },
        { id: "steady-worse", label: "It is steady and getting worse over hours" },
        {
          id: "right-upper",
          label: "Upper right belly pain after meals that lasts an hour or more",
        },
        { id: "yellow-skin", label: "My skin or the whites of my eyes look yellow" },
        {
          id: "eases-bowel",
          label: "Cramping that eases after a bowel movement",
          score: { "gi-routine": 2 },
        },
        {
          id: "upper-burning",
          label: "Burning in the upper belly, often before or after eating",
          score: { "primary-care": 1 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "gi-fluids",
      prompt: "Are any of these happening?",
      help: "These help us check whether you are losing too much fluid.",
      kind: "multi",
      showIf: { q: "gi-reason", any: ["nausea-vomiting", "diarrhea"] },
      options: [
        { id: "cant-keep-fluids", label: "I can't keep any fluids down" },
        { id: "little-urine", label: "Peeing much less than usual, or very dark pee" },
        { id: "dizzy-standing", label: "Dizzy or lightheaded when I stand up" },
        { id: "very-weak", label: "Very weak, or too tired to get out of bed" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "diarrhea-features",
      prompt: "Do any of these go with the diarrhea?",
      kind: "multi",
      showIf: { q: "gi-reason", is: "diarrhea" },
      options: [
        { id: "blood", label: "Blood in the diarrhea" },
        { id: "six-plus", label: "6 or more watery stools a day", score: { "gi-soon": 2 } },
        {
          id: "recent-antibiotics",
          label: "I took antibiotics or was in the hospital in the last 3 months",
          score: { "gi-soon": 3 },
        },
        {
          id: "travel",
          label: "It started during or after travel outside the country",
          score: { "primary-care": 1 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "swallow-detail",
      prompt: "Do any of these happen when you eat or drink?",
      kind: "multi",
      showIf: { q: "gi-reason", any: ["swallowing", "heartburn"] },
      options: [
        { id: "food-sticks", label: "Food sometimes feels stuck in my chest or throat" },
        { id: "getting-worse", label: "Swallowing is getting harder over weeks" },
        { id: "pain-swallow", label: "It hurts to swallow" },
        {
          id: "choke-cough",
          label: "I cough or choke when I swallow",
          score: { "gi-soon": 1 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "bleed-detail",
      prompt: "What does the blood look like?",
      kind: "single",
      showIf: { q: "gi-reason", is: "rectal-bleeding" },
      options: [
        {
          id: "streaks",
          label: "Bright red streaks on the paper or on the outside of the stool",
          score: { "gi-soon": 1 },
        },
        { id: "mixed-dark", label: "Dark red blood mixed into the stool" },
        { id: "dizzy", label: "Any bleeding, and I feel dizzy, faint or short of breath" },
      ],
    },
    {
      id: "liver-detail",
      prompt: "Which of these fit?",
      kind: "multi",
      showIf: { q: "gi-reason", is: "liver" },
      options: [
        { id: "yellow-skin", label: "My skin or the whites of my eyes look yellow now" },
        { id: "belly-pain", label: "Pain in the upper right belly" },
        { id: "confused", label: "Confused, very sleepy, or acting not like myself" },
        { id: "dark-urine", label: "Dark pee or pale, clay-colored stools" },
        {
          id: "test-only",
          label: "Only an abnormal liver blood test, and I feel well",
          score: { "gi-soon": 1 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "screening-detail",
      prompt: "Which best describes your screening question?",
      kind: "single",
      showIf: { q: "gi-reason", is: "screening" },
      options: [
        { id: "first", label: "I'm 45 or older and have never been screened" },
        { id: "repeat", label: "I'm due for a repeat after an earlier test" },
        {
          id: "family",
          label: "A parent, brother, sister or child had colon cancer or polyps",
        },
        { id: "positive-stool", label: "A home stool test came back positive" },
        { id: "not-sure", label: "I'm not sure when I should start" },
      ],
    },
    {
      id: "gi-alarm",
      prompt: "In the last few months, has any of this happened?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { not: { q: "gi-reason", any: ["screening", "follow-up"] } },
      options: [
        { id: "weight-loss", label: "Lost weight without trying" },
        { id: "night", label: "Symptoms wake me up at night" },
        { id: "low-iron", label: "A clinician told me my blood count or iron is low" },
        {
          id: "family-cancer",
          label: "A parent, brother, sister or child had colon, stomach or esophagus cancer",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "gi-history",
      prompt: "Do any of these apply to you?",
      help: "Choose all that apply.",
      kind: "multi",
      options: [
        { id: "ibd", label: "Crohn's disease or ulcerative colitis" },
        { id: "liver-disease", label: "Liver disease or cirrhosis" },
        {
          id: "recent-procedure",
          label: "Belly surgery, colonoscopy or another scope in the last 2 weeks",
        },
        { id: "blood-thinner", label: "I take a blood thinner" },
        { id: "weak-immune", label: "A weak immune system (for example transplant or chemo)" },
        { id: "pregnant", label: "I am or could be pregnant" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "gi-vomit-blood",
      when: { q: "gi-now", is: "vomit-blood" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Vomiting blood or coffee-ground material needs emergency care now. Call 911. Do not drive yourself. Do not eat or drink while you wait.",
      clinicalLabel: "Hematemesis or coffee-ground emesis",
    },
    {
      id: "gi-heavy-bleed",
      when: { q: "gi-now", is: "heavy-blood" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Passing a lot of blood or clots from the bottom needs emergency care now. Call 911. Lie down if you feel faint. Do not drive yourself.",
      clinicalLabel: "Large-volume hematochezia or clots",
    },
    {
      id: "gi-bleed-faint",
      when: { q: "bleed-detail", is: "dizzy" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Bleeding with dizziness, faintness or shortness of breath needs emergency care now. Call 911 and lie down while you wait.",
      clinicalLabel: "GI bleeding with presyncope or dyspnea",
    },
    {
      id: "gi-liver-confusion",
      when: { q: "liver-detail", is: "confused" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "New confusion or being very sleepy with a liver problem needs emergency care now. Call 911. Someone should stay with you.",
      clinicalLabel: "Altered mental status with liver symptoms",
    },
    {
      id: "gi-black-stool",
      when: { q: "gi-now", is: "black-stool" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Black, tar-like stools can mean bleeding higher up in the gut. Go to the nearest emergency room now. Have someone else drive. Call 911 if you feel faint or short of breath.",
      clinicalLabel: "Melena",
    },
    {
      id: "gi-severe-pain",
      when: { q: "gi-now", any: ["severe-pain", "rigid-belly"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Severe, constant belly pain or a hard, very tender belly needs emergency care now. Go to the nearest emergency room. Do not eat or drink until you are checked. Call 911 if you feel faint.",
      clinicalLabel: "Severe constant abdominal pain or peritoneal signs",
    },
    {
      id: "gi-food-stuck",
      when: { q: "gi-now", is: "food-stuck" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Food that is stuck, or not being able to swallow your own spit, needs care now. Go to the nearest emergency room. Do not try to force it down with more food. Call 911 if breathing becomes hard.",
      clinicalLabel: "Food bolus impaction / unable to handle secretions",
    },
    {
      id: "gi-appendix-pattern",
      when: { q: "pain-features", is: "moved-right" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Pain that starts near the belly button and moves to the lower right side should be checked in an emergency room now. Do not eat or drink until you are checked.",
      clinicalLabel: "Periumbilical pain migrating to right lower quadrant",
    },
    {
      id: "gi-pain-fever-worse",
      when: {
        allOf: [
          { q: "pain-features", any: ["steady-worse", "right-upper"] },
          { q: "gi-fever", is: "yes" },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Belly pain that is getting worse, or upper right belly pain, together with a fever needs to be checked in an emergency room now.",
      clinicalLabel: "Abdominal pain with fever (progressive or RUQ)",
    },
    {
      id: "gi-jaundice-pain-fever",
      when: {
        anyOf: [
          // Yellow skin reported from the belly-pain path already comes with pain.
          { q: "pain-features", is: "yellow-skin" },
          {
            allOf: [
              { q: "liver-detail", is: "yellow-skin" },
              {
                anyOf: [
                  { q: "liver-detail", is: "belly-pain" },
                  { q: "gi-fever", is: "yes" },
                ],
              },
            ],
          },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Yellow skin or eyes together with belly pain or a fever needs to be checked in an emergency room now.",
      clinicalLabel: "Jaundice with pain or fever",
    },
    {
      id: "gi-dehydration",
      when: {
        allOf: [
          { q: "gi-fluids", is: "cant-keep-fluids" },
          { q: "gi-fluids", any: ["little-urine", "dizzy-standing", "very-weak"] },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Not keeping any fluids down, with dizziness, weakness or very little pee, can mean your body is too dry. Go to the nearest emergency room now. Have someone else drive.",
      clinicalLabel: "Intractable vomiting/diarrhea with dehydration",
    },
    ...urgentFlags,
  ],
  outcomes: [
    {
      id: "gi-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today",
      explanation:
        "Your answers suggest this should be checked today. Call your gastroenterology or primary care office for a same-day visit, or go to urgent care. If things get worse, go to the emergency room.",
      prepare: [
        "Bring a list of all your medicines, including blood thinners and pain relievers.",
        "Note when the symptoms started and anything that makes them better or worse.",
        "If there was blood, note its color and about how much.",
      ],
    },
    {
      id: "gi-soon",
      specialty: "gastroenterology",
      urgency: "within-days",
      title: "See a gastroenterology clinician within a few days",
      explanation:
        "Your answers suggest a digestion specialist should look at this soon. If you can't get a gastroenterology visit within a few days, start with primary care so tests can begin.",
      prepare: [
        "Write down when symptoms started, how often they happen and what you were eating.",
        "Bring a list of your medicines.",
        "Note any weight change and any family history of stomach, bowel or liver problems.",
        "Bring any recent blood test, scan or scope results.",
      ],
    },
    {
      id: "gi-routine",
      specialty: "gastroenterology",
      urgency: "routine",
      title: "Book a gastroenterology visit",
      explanation:
        "Your answers fit a regular appointment with a digestion specialist. Some clinics ask for a referral from primary care first.",
      prepare: [
        "Keep a 1 to 2 week diary of meals, symptoms and bowel movements.",
        "Bring a list of your medicines and any past scope or test results.",
      ],
    },
    {
      id: "gi-screening",
      specialty: "gastroenterology",
      urgency: "routine",
      title: "Ask about colon screening",
      explanation:
        "Colon screening is planned care. A gastroenterology office or your primary care clinician can help choose the test and timing that fit you, based on your age and family history.",
      prepare: [
        "Find out which relatives had colon cancer or polyps, and at what age.",
        "Bring the date and result of any earlier colonoscopy or stool test.",
        "Bring a list of your medicines, including blood thinners.",
      ],
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Primary care is a good first stop for these symptoms. They can check you, start simple tests and refer you to gastroenterology if needed. If symptoms get worse or new ones start, book sooner.",
      prepare: [
        "Note how long this has been going on and what seems to trigger it.",
        "Bring a list of your medicines and supplements.",
      ],
    },
  ],
  routing: [
    {
      when: { anyOf: urgentFlags.map((f) => f.when) },
      outcome: "gi-today",
      urgencyAtLeast: "same-day",
      reason: "Same-day warning sign reported.",
    },
    {
      when: { q: "gi-alarm", any: ["weight-loss", "night", "low-iron"] },
      outcome: "gi-soon",
      urgencyAtLeast: "within-days",
      reason: "Alarm feature: weight loss, night symptoms or low blood count/iron.",
    },
    {
      when: { q: "swallow-detail", any: ["food-sticks", "getting-worse", "pain-swallow"] },
      outcome: "gi-soon",
      urgencyAtLeast: "within-days",
      reason: "Dysphagia or odynophagia.",
    },
    {
      when: { q: "screening-detail", is: "positive-stool" },
      outcome: "gi-soon",
      urgencyAtLeast: "within-days",
      reason: "Positive stool-based screening test needs follow-up colonoscopy.",
    },
    {
      when: {
        allOf: [
          { age: { gte: 45 } },
          { q: "gi-reason", any: ["bowel-change", "rectal-bleeding", "swallowing"] },
        ],
      },
      outcome: "gi-soon",
      urgencyAtLeast: "within-days",
      reason: "Bowel change, rectal bleeding or swallowing trouble at age 45 or older.",
    },
    {
      when: {
        allOf: [
          { age: { gte: 60 } },
          { q: "gi-reason", any: ["heartburn", "belly-pain", "nausea-vomiting"] },
          { q: "gi-duration", any: ["2-14-days", "2-8-weeks"] },
        ],
      },
      outcome: "gi-soon",
      urgencyAtLeast: "within-days",
      reason: "New upper GI symptoms at age 60 or older.",
    },
    {
      when: {
        allOf: [
          { q: "gi-alarm", is: "family-cancer" },
          { q: "gi-reason", any: ["bowel-change", "rectal-bleeding", "swallowing", "heartburn"] },
        ],
      },
      outcome: "gi-soon",
      urgencyAtLeast: "within-days",
      reason: "Symptoms with a first-degree relative with GI cancer.",
    },
    {
      when: {
        allOf: [
          { q: "gi-history", is: "ibd" },
          { q: "gi-reason", any: ["diarrhea", "belly-pain", "rectal-bleeding"] },
        ],
      },
      outcome: "gi-soon",
      urgencyAtLeast: "within-days",
      reason: "Possible flare of known inflammatory bowel disease.",
    },
    {
      when: {
        allOf: [
          { q: "gi-history", is: "liver-disease" },
          { not: { q: "gi-reason", any: ["screening", "follow-up"] } },
        ],
      },
      outcome: "gi-soon",
      urgencyAtLeast: "within-days",
      reason: "New symptoms with known liver disease.",
    },
    {
      when: { q: "liver-detail", any: ["dark-urine", "belly-pain"] },
      urgencyAtLeast: "within-days",
      reason: "Liver-related symptoms.",
    },
    {
      when: { q: "pain-features", is: "right-upper" },
      urgencyAtLeast: "within-days",
      reason: "Postprandial right upper quadrant pain.",
    },
    {
      when: { q: "screening-detail", any: ["first", "repeat", "family", "not-sure"] },
      outcome: "gi-screening",
      reason: "Average- or increased-risk screening request.",
    },
  ],
  fallbackOutcome: "gi-soon",
});
