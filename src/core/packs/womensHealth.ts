/**
 * Women's health (OB/GYN) care navigation. Pregnancy status is asked first
 * because it changes what is dangerous: "maybe" and "prefer not to say" are
 * treated as possibly pregnant, so early-pregnancy warning signs (heavy
 * bleeding, one-sided or shoulder-tip pain, fainting) are always screened.
 * Later-pregnancy and post-birth warning signs follow ACOG and the AWHONN
 * POST-BIRTH list. The pack never asks about sex at birth: it is self-selected.
 */
import type { Condition, Pack, RedFlag, RoutingRule } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

/** "Maybe" and "prefer not to say" count as possibly pregnant (safer default). */
const POSSIBLY_PREGNANT: Condition = { q: "wh-pregnant", any: ["yes", "maybe", "prefer-not"] };

/** Pregnant and about 20 weeks or more, or unsure how far along. */
const LATER_PREGNANCY: Condition = {
  allOf: [
    { q: "wh-pregnant", is: "yes" },
    { q: "wh-weeks", any: ["20-36", "37-plus", "not-sure"] },
  ],
};

const WH_FLAGS: RedFlag[] = [
  {
    id: "wh-early-pregnancy-emergency",
    when: {
      allOf: [
        POSSIBLY_PREGNANT,
        {
          q: "wh-pregnancy-now",
          any: ["heavy-bleeding", "one-sided-pain", "shoulder-tip", "faint-dizzy"],
        },
      ],
    },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "In a possible pregnancy, these signs need care right away. Go to the nearest emergency room now. If you feel faint or the bleeding is very heavy, call 911. Do not drive yourself.",
    clinicalLabel:
      "Possible pregnancy with heavy bleeding, severe unilateral pain, shoulder-tip pain or presyncope",
  },
  {
    id: "wh-later-pregnancy-emergency",
    when: {
      allOf: [
        LATER_PREGNANCY,
        {
          q: "wh-later-pregnancy",
          any: [
            "bad-headache",
            "vision",
            "face-hand-swelling",
            "less-movement",
            "fluid",
            "any-bleeding",
            "belly-pain",
          ],
        },
      ],
    },
    level: "emergency",
    action: "go-to-er",
    title: "Go to labor and delivery or the emergency room now",
    message:
      "These signs in pregnancy need to be checked right away. Go to your hospital's labor and delivery unit or the nearest emergency room now. You can call them on the way. If the bleeding is heavy or you feel faint, call 911.",
    clinicalLabel:
      "Pregnancy ≥20 wk: headache, visual change, edema, reduced movement, fluid leak, bleeding or pain",
  },
  {
    id: "wh-preterm-contractions",
    when: {
      allOf: [
        { q: "wh-pregnant", is: "yes" },
        { q: "wh-weeks", any: ["20-36", "not-sure"] },
        { q: "wh-later-pregnancy", is: "contractions" },
      ],
    },
    level: "emergency",
    action: "go-to-er",
    title: "Go to labor and delivery now",
    message:
      "Regular tightening before 37 weeks needs to be checked right away. Go to your hospital's labor and delivery unit or the nearest emergency room now. Call them on the way if you can.",
    clinicalLabel: "Possible preterm labor (<37 wk, regular contractions)",
  },
  {
    id: "wh-postpartum-harm",
    when: { q: "wh-after-birth", is: "harm-thoughts" },
    level: "emergency",
    action: "call-911",
    title: "Please get help right now",
    message:
      "Thank you for telling us. These thoughts can happen after a pregnancy, and help works. Call 911 now, or have someone take you to the emergency room. If you can, make sure the baby is with another safe adult. You can also call or text 988 any time.",
    clinicalLabel: "Postpartum thoughts of harming self or infant",
  },
  {
    id: "wh-postpartum-emergency",
    when: {
      q: "wh-after-birth",
      any: ["heavy-bleeding", "fever", "headache-vision", "confused-seeing"],
    },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "In the weeks after a birth or pregnancy loss, these signs need care right away. Go to the nearest emergency room now and tell them about the recent pregnancy. If the bleeding is very heavy or you feel faint, call 911.",
    clinicalLabel:
      "Postpartum (≤6 wk): hemorrhage, fever, severe headache/visual change, or confusion/hallucinations",
  },
  {
    id: "wh-heavy-bleeding",
    when: { q: "wh-bleeding", is: "soaking" },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "Soaking a pad or tampon every hour for 2 hours or more is too much blood loss to wait on. Go to the nearest emergency room now. If you feel faint, call 911. Do not drive yourself.",
    clinicalLabel: "Heavy vaginal bleeding (≥1 pad/hour for ≥2 hours)",
  },
  {
    id: "wh-sudden-pelvic-pain",
    when: { q: "wh-pain", is: "sudden-severe" },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "Sudden, severe pain in the lower belly needs to be checked right away. Go to the nearest emergency room now. If the pain is unbearable or you feel faint, call 911.",
    clinicalLabel: "Sudden severe pelvic pain",
  },
  {
    id: "wh-term-contractions",
    when: {
      allOf: [
        { q: "wh-weeks", is: "37-plus" },
        { q: "wh-later-pregnancy", is: "contractions" },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Call your labor and delivery unit now",
    message:
      "Regular tightening at 37 weeks or more can mean labor is starting. Call your labor and delivery unit or pregnancy care team now. They will tell you when to come in.",
    clinicalLabel: "Term pregnancy with regular contractions",
  },
  {
    id: "wh-pregnancy-same-day",
    when: {
      allOf: [POSSIBLY_PREGNANT, { q: "wh-pregnancy-now", any: ["spotting", "vomiting", "fever"] }],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "In a possible pregnancy, spotting, a fever or not keeping fluids down should be checked today. Call your pregnancy care team or OB/GYN today. If the bleeding gets heavy or you get bad pain, go to the emergency room.",
    clinicalLabel: "Possible pregnancy with spotting, fever or intractable vomiting",
  },
  {
    id: "wh-postpartum-same-day",
    when: { q: "wh-after-birth", any: ["one-leg", "wound"] },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "A painful, swollen leg or a wound that is red or opening should be checked today. If you get chest pain or trouble breathing, call 911.",
    clinicalLabel: "Postpartum unilateral leg swelling or wound concern",
  },
  {
    id: "wh-pelvic-fever",
    when: {
      anyOf: [
        { q: "wh-pain", is: "fever" },
        { q: "wh-discharge", is: "fever-pain" },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Fever with pain in the lower belly should be checked today, at your OB/GYN office, a clinic or urgent care. If the pain gets severe or you feel faint, go to the emergency room.",
    clinicalLabel: "Pelvic pain with fever",
  },
  {
    id: "wh-bleeding-symptoms",
    when: { q: "wh-bleeding", is: "dizzy-weak" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Feeling dizzy, weak or short of breath while bleeding should be checked today. If you faint or the bleeding gets heavier, call 911.",
    clinicalLabel: "Vaginal bleeding with dizziness, weakness or dyspnea",
  },
  {
    id: "wh-breast-infection",
    when: { q: "wh-breast-detail", is: "red-hot-fever" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message: "A red, hot, painful area on the breast with fever should be checked today.",
    clinicalLabel: "Breast erythema with fever",
  },
];

/**
 * Every urgent flag also forces the same-day outcome, so the outcome the
 * person sees ("today") always matches the raised urgency.
 */
const SAME_DAY_ROUTE: RoutingRule = {
  when: { anyOf: WH_FLAGS.filter((f) => f.level === "urgent").map((f) => f.when) },
  outcome: "wh-today",
  reason: "A same-day warning sign was reported.",
};

export const womensHealthPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "womens-health",
  version: "1.0.0",
  title: "Women's health",
  specialty: "obgyn",
  tagline:
    "Periods, pregnancy, birth control, menopause and checkups: find the right care and how soon.",
  audience: "adult",
  icon: SPECIALTIES.obgyn.icon,
  accent: SPECIALTIES.obgyn.color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      { title: "ACOG patient guidance: Bleeding during pregnancy; Ectopic pregnancy" },
      { title: "ACOG patient guidance: Preeclampsia and high blood pressure during pregnancy" },
      { title: "ACOG patient guidance: Preterm labor and birth; How to tell when labor begins" },
      { title: "ACOG patient guidance: Heavy menstrual bleeding; Bleeding after menopause" },
      { title: "AWHONN POST-BIRTH warning signs (postpartum maternal warning signs)" },
      { title: "MedlinePlus: Women's health and pregnancy topics", url: "https://medlineplus.gov" },
    ],
  },
  questions: [
    {
      id: "wh-pregnant",
      prompt: "Could you be pregnant right now?",
      help: "If you are not sure, choose “Maybe”. This helps us check for signs that need care fast.",
      kind: "single",
      options: [
        { id: "yes", label: "Yes", score: { "wh-prenatal": 2 } },
        { id: "maybe", label: "Maybe, or I'm not sure", score: { "wh-prenatal": 1 } },
        { id: "no", label: "No" },
        { id: "prefer-not", label: "I'd rather not say" },
      ],
    },
    {
      id: "wh-recent-birth",
      prompt: "In the last 6 weeks, have you given birth or had a pregnancy end?",
      help: "This includes a miscarriage or an abortion.",
      kind: "single",
      showIf: { not: { q: "wh-pregnant", is: "yes" } },
      options: [
        { id: "gave-birth", label: "Yes, I gave birth", score: { "wh-soon": 2 } },
        {
          id: "pregnancy-ended",
          label: "Yes, a pregnancy ended (miscarriage or abortion)",
          score: { "wh-soon": 2 },
        },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "wh-weeks",
      prompt: "About how far along is your pregnancy?",
      kind: "single",
      showIf: { q: "wh-pregnant", is: "yes" },
      options: [
        { id: "under-12", label: "Less than 12 weeks (first 3 months)" },
        { id: "12-19", label: "12 to 19 weeks" },
        { id: "20-36", label: "20 to 36 weeks" },
        { id: "37-plus", label: "37 weeks or more" },
        { id: "not-sure", label: "I'm not sure" },
      ],
    },
    {
      id: "wh-pregnancy-now",
      prompt: "Right now, do you have any of these?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: POSSIBLY_PREGNANT,
      options: [
        {
          id: "heavy-bleeding",
          label: "Heavy bleeding from the vagina",
          hint: "Soaking a pad in an hour or less, or passing large clots",
        },
        { id: "one-sided-pain", label: "Severe pain on one side of the lower belly" },
        { id: "shoulder-tip", label: "Pain at the tip of the shoulder that is new" },
        { id: "faint-dizzy", label: "Feeling like you might faint, or very dizzy" },
        { id: "spotting", label: "Light bleeding or spotting" },
        {
          id: "vomiting",
          label: "Throwing up so much that you can't keep any fluids down",
        },
        { id: "fever", label: "Fever of 100.4°F (38°C) or higher" },
        { id: "mild-cramps", label: "Mild cramps that come and go" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wh-later-pregnancy",
      prompt: "Do you have any of these right now?",
      help: "These signs matter most after about 20 weeks of pregnancy.",
      kind: "multi",
      showIf: LATER_PREGNANCY,
      options: [
        { id: "bad-headache", label: "A bad headache that won't go away" },
        { id: "vision", label: "Blurry vision, seeing spots or flashing lights" },
        { id: "face-hand-swelling", label: "New swelling of the face or hands" },
        {
          id: "less-movement",
          label: "The baby is moving less than usual",
          hint: "Most important after about 24 weeks",
        },
        { id: "fluid", label: "Fluid leaking or gushing from the vagina" },
        { id: "any-bleeding", label: "Any bleeding from the vagina" },
        { id: "belly-pain", label: "Strong belly pain that does not go away between tightenings" },
        {
          id: "contractions",
          label: "Regular tightening or cramps, 4 or more in an hour",
          hint: "Or a steady low backache or pelvic pressure",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wh-after-birth",
      prompt: "Since the birth or pregnancy ended, have you had any of these?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "wh-recent-birth", any: ["gave-birth", "pregnancy-ended"] },
      options: [
        {
          id: "heavy-bleeding",
          label: "Heavy bleeding",
          hint: "Soaking a pad in an hour or less, or clots the size of an egg or bigger",
        },
        { id: "fever", label: "Fever of 100.4°F (38°C) or higher" },
        {
          id: "headache-vision",
          label: "A bad headache that won't go away, or vision changes",
        },
        { id: "harm-thoughts", label: "Thoughts of hurting yourself or your baby" },
        {
          id: "confused-seeing",
          label: "Feeling very confused, or seeing or hearing things others don't",
        },
        { id: "one-leg", label: "One leg that is red, swollen, warm or painful" },
        {
          id: "wound",
          label: "A cut or stitches that are red, leaking or opening",
          hint: "Such as a C-section cut or a tear",
        },
        {
          id: "low-mood",
          label: "Feeling very sad, worried or not like yourself",
          score: { "wh-mood": 4 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wh-reason",
      prompt: "What is the main reason for your visit?",
      help: "Pick the one that fits best. You can bring up other things at your visit.",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "bleeding",
          label: "Bleeding or periods that are not normal for me",
          score: { "wh-soon": 3 },
        },
        { id: "pelvic-pain", label: "Pain in the lower belly or pelvis", score: { "wh-soon": 3 } },
        {
          id: "discharge",
          label: "Vaginal discharge, itching, odor, or worry about an STI",
          hint: "STI means sexually transmitted infection",
          score: { "wh-soon": 3 },
        },
        {
          id: "pregnancy-care",
          label: "Pregnancy care or a pregnancy test",
          score: { "wh-prenatal": 4 },
        },
        {
          id: "contraception",
          label: "Birth control or preventing pregnancy",
          score: { "wh-contraception": 4 },
        },
        {
          id: "fertility",
          label: "Planning a pregnancy or trouble getting pregnant",
          score: { "wh-fertility": 4 },
        },
        {
          id: "menopause",
          label: "Hot flashes, menopause or midlife changes",
          score: { "wh-menopause": 4 },
        },
        {
          id: "checkup",
          label: "A checkup or screening, like a Pap test",
          score: { "wh-checkup": 4 },
        },
        { id: "breast", label: "A breast change or concern", score: { "wh-soon": 3 } },
        {
          id: "bladder-pelvic",
          label: "Leaking urine, or a feeling of pressure or bulging in the vagina",
          score: { "wh-pelvic-floor": 4 },
        },
        { id: "other", label: "Something else", score: { "wh-routine": 1 } },
      ],
    },
    {
      id: "wh-bleeding",
      prompt: "Which of these describe the bleeding?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "wh-reason", is: "bleeding" },
      options: [
        {
          id: "soaking",
          label: "Soaking through a pad or tampon every hour, for 2 hours or more in a row",
        },
        {
          id: "dizzy-weak",
          label: "Feeling dizzy, weak or short of breath with the bleeding",
        },
        {
          id: "after-menopause",
          label: "Bleeding after 12 months or more with no period",
          score: { "wh-soon": 3 },
        },
        {
          id: "heavy-periods",
          label: "Periods that are very heavy or last more than 7 days",
          score: { "wh-soon": 2 },
        },
        {
          id: "between-after-sex",
          label: "Bleeding between periods or after sex",
          score: { "wh-soon": 2 },
        },
        {
          id: "irregular",
          label: "Periods that are irregular, missing or very far apart",
          score: { "wh-routine": 3 },
        },
        { id: "painful", label: "Very painful periods", score: { "wh-routine": 3 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wh-pain",
      prompt: "Tell us about the pain.",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "wh-reason", is: "pelvic-pain" },
      options: [
        {
          id: "sudden-severe",
          label: "It started suddenly and is severe",
          hint: "Especially with throwing up",
        },
        { id: "fever", label: "Fever, chills or feeling very unwell with the pain" },
        {
          id: "getting-worse",
          label: "It is getting worse over hours or days",
          score: { "wh-soon": 2 },
        },
        { id: "with-sex", label: "Pain during or after sex", score: { "wh-routine": 2 } },
        {
          id: "with-periods",
          label: "Mostly with my periods",
          score: { "wh-routine": 2 },
        },
        {
          id: "months",
          label: "It has come and gone for months",
          score: { "wh-routine": 2 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wh-discharge",
      prompt: "Do any of these apply?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "wh-reason", is: "discharge" },
      options: [
        { id: "fever-pain", label: "Fever or pain in the lower belly" },
        {
          id: "sores",
          label: "Sores, blisters or bumps in the genital area",
          score: { "wh-soon": 2 },
        },
        { id: "partner-sti", label: "A partner has an STI", score: { "wh-soon": 2 } },
        { id: "itch-odor", label: "Itching, burning or a strong odor", score: { "wh-soon": 1 } },
        {
          id: "want-testing",
          label: "No symptoms, but I'd like STI testing",
          score: { "wh-checkup": 5 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wh-birth-control",
      prompt: "What would help most with birth control?",
      kind: "single",
      showIf: { q: "wh-reason", is: "contraception" },
      options: [
        {
          id: "recent-unprotected",
          label: "I had sex without protection, or my method failed, in the last 5 days",
          hint: "Some options to prevent pregnancy work best the sooner they are used",
        },
        { id: "start", label: "Starting a method for the first time" },
        { id: "change", label: "Changing or stopping my method" },
        {
          id: "problem",
          label: "A problem or side effect with my method",
          score: { "wh-soon": 5 },
        },
        { id: "permanent", label: "Learning about permanent options" },
      ],
    },
    {
      id: "wh-midlife",
      prompt: "Which of these are bothering you?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "wh-reason", is: "menopause" },
      options: [
        { id: "hot-flashes", label: "Hot flashes or night sweats" },
        { id: "sleep-mood", label: "Trouble sleeping, or mood changes" },
        { id: "dryness", label: "Vaginal dryness or pain with sex" },
        { id: "bone-heart", label: "Questions about bone or heart health" },
        {
          id: "bleeding-after",
          label: "Any bleeding after 12 months or more with no period",
          score: { "wh-soon": 6 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "wh-fertility-detail",
      prompt: "Which fits best?",
      kind: "single",
      showIf: { q: "wh-reason", is: "fertility" },
      options: [
        { id: "planning", label: "Planning a future pregnancy" },
        {
          id: "trying-short",
          label: "Trying for less than 12 months (or less than 6 months if 35 or older)",
        },
        {
          id: "trying-long",
          label: "Trying for 12 months or more (or 6 months or more if 35 or older)",
        },
        { id: "losses", label: "I have had 2 or more pregnancy losses" },
      ],
    },
    {
      id: "wh-breast-detail",
      prompt: "What have you noticed?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "wh-reason", is: "breast" },
      options: [
        { id: "red-hot-fever", label: "A red, hot, painful area with fever or chills" },
        { id: "lump", label: "A new lump or thick area", score: { "wh-soon": 3 } },
        {
          id: "skin-nipple",
          label: "Skin dimpling, or a nipple that has turned inward or changed",
          score: { "wh-soon": 3 },
        },
        {
          id: "nipple-fluid",
          label: "Fluid from the nipple, especially if bloody",
          score: { "wh-soon": 3 },
        },
        { id: "pain-only", label: "Pain or tenderness only", score: { "wh-routine": 2 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: WH_FLAGS,
  outcomes: [
    {
      id: "wh-today",
      specialty: "obgyn",
      urgency: "same-day",
      title: "Get women's health care today",
      explanation:
        "Your answers suggest this should be checked today. Call your OB/GYN or women's health clinic for a same-day visit, or go to urgent care. For birth control after unprotected sex, a pharmacy or clinic can also help today.",
      prepare: ["Note the date of your last period.", "Bring a list of any medicines you take."],
    },
    {
      id: "wh-prenatal",
      specialty: "obgyn",
      urgency: "within-days",
      title: "Contact a pregnancy care team within a few days",
      explanation:
        "Your answers point to pregnancy care. An OB/GYN, midwife or family clinic can confirm the pregnancy and start care. Early visits help keep you and the pregnancy healthy.",
      prepare: [
        "Note the first day of your last period.",
        "Write down any questions or worries.",
        "Bring a list of any medicines or supplements you take.",
      ],
    },
    {
      id: "wh-soon",
      specialty: "obgyn",
      urgency: "within-days",
      title: "See an OB/GYN clinician within a few days",
      explanation:
        "Your answers suggest this should be checked soon by an OB/GYN or women's health clinician. If you can't get an appointment quickly, primary care can also help.",
      prepare: [
        "Note the date of your last period.",
        "Write down when this started and what makes it better or worse.",
      ],
    },
    {
      id: "wh-mood",
      specialty: "obgyn",
      urgency: "within-days",
      title: "Talk with your pregnancy care team within a few days",
      explanation:
        "Many people feel this way after a pregnancy, and support helps. Your OB/GYN, midwife or a mental health clinician can help you feel more like yourself. You can call or text 988 any time if things feel too heavy.",
      continueWith: "mental-health",
    },
    {
      id: "wh-contraception",
      specialty: "obgyn",
      urgency: "routine",
      title: "Book a birth control visit",
      explanation:
        "A women's health or primary care clinician can talk through all the options and help you pick what fits your life and health.",
      prepare: [
        "Think about how long you want to prevent pregnancy.",
        "Note any methods you've tried before and how they went.",
      ],
    },
    {
      id: "wh-fertility",
      specialty: "obgyn",
      urgency: "routine",
      title: "Book a pregnancy planning visit",
      explanation:
        "An OB/GYN can help you plan a healthy pregnancy and check if more testing would help. They can refer you to a fertility specialist if needed.",
      prepare: [
        "Track your periods for a few months, if you can.",
        "Note how long you've been trying, if you are.",
      ],
    },
    {
      id: "wh-menopause",
      specialty: "obgyn",
      urgency: "routine",
      title: "Book a menopause and midlife visit",
      explanation:
        "An OB/GYN or primary care clinician can talk through your symptoms and the choices that may help.",
      prepare: [
        "Note the date of your last period.",
        "Keep a short note of symptoms and how often they happen.",
      ],
    },
    {
      id: "wh-checkup",
      specialty: "obgyn",
      urgency: "routine",
      title: "Book a well-woman checkup",
      explanation:
        "Your answers fit a regular checkup. This can include screening tests, like a Pap test or STI testing, and time for any questions.",
      prepare: ["Note the date of your last Pap test, if you know it."],
    },
    {
      id: "wh-pelvic-floor",
      specialty: "obgyn",
      urgency: "routine",
      title: "Book an OB/GYN or bladder visit",
      explanation:
        "An OB/GYN can check leaking or pelvic pressure. A urology or pelvic floor team may also help.",
      continueWith: "urology",
    },
    {
      id: "wh-routine",
      specialty: "obgyn",
      urgency: "routine",
      title: "Book an OB/GYN visit",
      explanation: "Your answers fit a regular women's health appointment.",
      prepare: ["Note the date of your last period."],
    },
  ],
  routing: [
    {
      when: { q: "wh-birth-control", is: "recent-unprotected" },
      outcome: "wh-today",
      urgencyAtLeast: "same-day",
      reason: "Unprotected sex or method failure in the last 5 days (time-sensitive).",
    },
    SAME_DAY_ROUTE,
    {
      when: { q: "wh-after-birth", is: "low-mood" },
      outcome: "wh-mood",
      reason: "Low mood or worry after a recent pregnancy.",
    },
    {
      when: { allOf: [POSSIBLY_PREGNANT, { q: "wh-reason", is: "pregnancy-care" }] },
      outcome: "wh-prenatal",
      reason: "Possible pregnancy seeking pregnancy care.",
    },
    {
      when: { q: "wh-pregnant", is: "yes" },
      urgencyAtLeast: "within-days",
      reason: "Symptoms during pregnancy are checked sooner.",
    },
    {
      when: { q: "wh-pregnancy-now", is: "mild-cramps" },
      urgencyAtLeast: "within-days",
      reason: "Cramping in a possible pregnancy.",
    },
    {
      when: { q: "wh-recent-birth", any: ["gave-birth", "pregnancy-ended"] },
      urgencyAtLeast: "within-days",
      reason: "Within 6 weeks of a birth or pregnancy ending.",
    },
    {
      when: { q: "wh-fertility-detail", any: ["trying-long", "losses"] },
      outcome: "wh-fertility",
      reason: "Longer time trying, or repeated pregnancy loss.",
    },
  ],
  fallbackOutcome: "wh-routine",
});
