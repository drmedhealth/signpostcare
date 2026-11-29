/**
 * Urgent care navigation for minor injuries and common illnesses. The job is
 * to separate what urgent care handles well (stitches, x-rays for sprains,
 * strep and urine tests) from what needs an ER (deep wounds, major burns,
 * deformed limbs, head injuries with warning signs, fever with a stiff neck)
 * and from what can wait for primary care or be watched at home.
 */
import type { Condition, Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

/** Illness (not injury) concerns: these get the fever and illness questions. */
const ILLNESS = [
  "cold-flu",
  "sore-throat",
  "earache",
  "urinary",
  "rash",
  "eye",
  "stomach",
  "other",
];

const hasFever: Condition = { q: "fever-q", any: ["yes", "high"] };

/** Everything that should be seen today; used by the urgent flags and routing. */
const SEE_TODAY: Condition = {
  anyOf: [
    { q: "cut-detail", any: ["needs-stitches", "dirty-bite", "red-streak"] },
    { q: "burn-detail", is: "blisters" },
    { q: "injury-detail", any: ["cant-bear", "swelling-bruise"] },
    { q: "fever-q", is: "high" },
    { q: "illness-signs", any: ["dehydrated", "behind-ear"] },
    { q: "urinary-detail", any: ["fever-back", "pregnant"] },
    { q: "rash-detail", any: ["spreading", "red-warm"] },
    { q: "stomach-detail", is: "severe-pain" },
    { q: "severity", is: "severe" },
    { allOf: [hasFever, { q: "health-risks", is: "weak-immune" }] },
    { allOf: [hasFever, { age: { gte: 65 } }] },
    { allOf: [hasFever, { age: { lt: 1 } }] },
    { allOf: [{ q: "uc-concern", is: "head-bump" }, { age: { gte: 65 } }] },
    { allOf: [{ q: "uc-concern", is: "head-bump" }, { age: { lt: 1 } }] },
  ],
};

export const urgentCarePack: Pack = withEmergencyScreen({
  schema: 1,
  id: "urgent-care",
  version: "1.0.0",
  title: "Urgent care",
  specialty: "urgent-care",
  tagline:
    "Cuts, sprains, burns, fevers, sore throats and more: urgent care, ER, or your own clinic?",
  audience: "any",
  icon: SPECIALTIES["urgent-care"].icon,
  accent: SPECIALTIES["urgent-care"].color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      { title: "ACEP: When to go to the emergency department (EmergencyPhysicians.org)" },
      { title: "American Burn Association: Burn center referral criteria" },
      { title: "Ottawa Ankle Rules (Stiell et al.) for ankle and foot injuries" },
      { title: "NICE NG232: Head injury: assessment and early management" },
      {
        title: "NICE NG143: Fever in under 5s: assessment and initial management",
        url: "https://www.nice.org.uk/guidance/ng143",
      },
      { title: "NIH MedlinePlus: Cuts and puncture wounds; Burns; Sprains and strains" },
    ],
  },
  questions: [
    {
      id: "infant-age",
      prompt: "How old is the baby?",
      kind: "single",
      showIf: { age: { lt: 1 } },
      options: [
        { id: "under-3-months", label: "Under 3 months old" },
        { id: "3-12-months", label: "3 to 12 months old" },
      ],
    },
    {
      id: "uc-concern",
      prompt: "What brings you (or the person you're helping) in today?",
      help: "Pick the one that fits best.",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "cut",
          label: "A cut, scrape or puncture",
          icon: "Bandage",
          score: { "uc-today": 2 },
        },
        { id: "burn", label: "A burn", icon: "Flame", score: { "uc-today": 2 } },
        {
          id: "sprain",
          label: "A twisted ankle, sprain, or a hurt arm, leg, hand or foot",
          icon: "Bone",
          score: { "uc-today": 2 },
        },
        {
          id: "head-bump",
          label: "A bump or hit to the head",
          icon: "Brain",
          score: { "head-watch": 4 },
        },
        {
          id: "cold-flu",
          label: "Cold, flu, cough or fever",
          icon: "Thermometer",
          score: { "primary-routine": 3, "uc-today": 2 },
        },
        {
          id: "sore-throat",
          label: "Sore throat",
          icon: "Stethoscope",
          score: { "uc-today": 3, "primary-soon": 2 },
        },
        {
          id: "earache",
          label: "Earache",
          icon: "Ear",
          score: { "uc-today": 3, "primary-soon": 2 },
        },
        {
          id: "urinary",
          label: "Burning or pain when peeing",
          icon: "Droplets",
          score: { "uc-today": 3, "primary-soon": 2 },
        },
        {
          id: "rash",
          label: "A rash, bug bite or skin irritation",
          icon: "Bug",
          score: { derm: 3, "uc-today": 1 },
        },
        {
          id: "eye",
          label: "Red, itchy or irritated eye",
          icon: "Eye",
          score: { "primary-soon": 3, "uc-today": 2 },
        },
        {
          id: "stomach",
          label: "Upset stomach, throwing up or diarrhea",
          icon: "Soup",
          score: { "primary-routine": 3, "uc-today": 2 },
        },
        { id: "other", label: "Something else", icon: "CircleHelp", score: { "primary-soon": 3 } },
      ],
    },
    {
      id: "cut-detail",
      prompt: "Which of these describe the cut?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uc-concern", is: "cut" },
      options: [
        {
          id: "deep",
          label: "Deep or gaping wide open, or you can see fat, muscle or bone",
        },
        {
          id: "soaking",
          label: "Bleeding soaks through a cloth after 10 minutes of firm pressure",
        },
        {
          id: "numb",
          label: "Numb past the cut, or a finger or toe won't move normally",
        },
        {
          id: "needs-stitches",
          label: "Longer than about half an inch (1 cm), or the edges don't stay together",
        },
        {
          id: "dirty-bite",
          label: "From an animal or human bite, rusty metal, or a deep puncture",
        },
        {
          id: "red-streak",
          label: "Getting more red, warm or swollen, with red streaks, pus, or a fever",
        },
        { id: "none", label: "None of these: it's small and shallow", exclusive: true },
      ],
    },
    {
      id: "burn-detail",
      prompt: "Which of these describe the burn?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uc-concern", is: "burn" },
      options: [
        { id: "smoke", label: "Breathed in smoke, or has a hoarse voice or burned nose hairs" },
        { id: "large", label: "Bigger than the palm of the person's hand" },
        {
          id: "location",
          label: "On the face, hands, feet, genitals, or over a major joint",
        },
        {
          id: "deep",
          label: "White, leathery, brown or charred skin, or the burned spot is numb",
        },
        { id: "cause", label: "From electricity, a chemical or an explosion" },
        { id: "blisters", label: "Blisters, but smaller than the palm" },
        {
          id: "none",
          label: "None of these: red and sore, smaller than the palm",
          exclusive: true,
        },
      ],
    },
    {
      id: "injury-detail",
      prompt: "Which of these describe the injury?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uc-concern", is: "sprain" },
      options: [
        { id: "bone-out", label: "Bone poking through the skin" },
        { id: "deformed", label: "Bent, twisted or out of its normal shape" },
        { id: "cold-numb", label: "Cold, pale, blue or numb past the injury" },
        {
          id: "cant-bear",
          label: "Can't put weight on it or take 4 steps, or can't use the arm or hand",
        },
        {
          id: "swelling-bruise",
          label: "A lot of swelling or bruising, or pain right on the bone",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "head-detail",
      prompt: "Since the hit to the head, has any of this happened?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uc-concern", is: "head-bump" },
      options: [
        {
          id: "passed-out",
          label: "Passed out, even for a moment, or can't remember what happened",
        },
        { id: "vomit", label: "Threw up" },
        { id: "confused", label: "Confused, acting strange, or very sleepy" },
        { id: "worse-headache", label: "A headache that keeps getting worse" },
        { id: "fluid", label: "Clear fluid or blood coming from the nose or ears" },
        { id: "blood-thinner", label: "Takes a blood thinner" },
        { id: "none", label: "None of these: just a bump or a mild headache", exclusive: true },
      ],
    },
    {
      id: "eye-detail",
      prompt: "Is any of this happening with the eye?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uc-concern", is: "eye" },
      options: [
        { id: "chemical", label: "A chemical splashed in the eye" },
        { id: "vision", label: "Vision is blurry or changed and doesn't clear with blinking" },
        { id: "pain-light", label: "Strong eye pain, or light hurts a lot" },
        { id: "scratch", label: "Something hit, scratched or got stuck in the eye" },
        { id: "contacts", label: "Wears contact lenses" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "urinary-detail",
      prompt: "Are any of these happening too?",
      kind: "multi",
      showIf: { q: "uc-concern", is: "urinary" },
      options: [
        { id: "fever-back", label: "Fever, chills, or pain in the back or side" },
        { id: "pregnant", label: "Pregnant or might be" },
        { id: "blood", label: "Blood in the pee" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "rash-detail",
      prompt: "Is any of this happening with the rash?",
      kind: "multi",
      showIf: { q: "uc-concern", is: "rash" },
      options: [
        {
          id: "blisters-mouth",
          label: "Blisters or peeling skin, or sores in the mouth, eyes or genitals",
        },
        { id: "spreading", label: "Spreading quickly over hours" },
        { id: "red-warm", label: "A red, warm, swollen, painful area of skin" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "stomach-detail",
      prompt: "Is any of this happening?",
      kind: "multi",
      showIf: { q: "uc-concern", is: "stomach" },
      options: [
        { id: "blood", label: "Blood in the throw-up or poop, or black, tarry poop" },
        { id: "severe-pain", label: "Severe belly pain, or pain that keeps getting worse" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "fever-q",
      prompt: "Is there a fever?",
      kind: "single",
      showIf: { q: "uc-concern", any: ILLNESS },
      options: [
        { id: "high", label: "Yes, 104°F (40°C) or higher" },
        { id: "yes", label: "Yes, 100.4°F (38°C) to 103.9°F" },
        { id: "no", label: "No" },
        { id: "unknown", label: "Feels hot, but I haven't checked" },
      ],
    },
    {
      id: "illness-signs",
      prompt: "Are any of these happening along with it?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "uc-concern", any: ILLNESS },
      options: [
        { id: "stiff-neck", label: "Stiff neck: hard or painful to touch the chin to the chest" },
        {
          id: "purple-rash",
          label: "A rash of tiny purple or red spots that don't fade when pressed",
        },
        {
          id: "breathing-hard",
          label: "Working hard to breathe: ribs pulling in, or can't say a full sentence",
        },
        { id: "drooling", label: "Can't swallow, drooling, or can't open the mouth fully" },
        {
          id: "dehydrated",
          label: "Can't keep fluids down, or hasn't peed in 8 hours (6 hours for a baby)",
        },
        { id: "behind-ear", label: "Swelling, redness or pain behind the ear" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "duration",
      prompt: "How long has this been going on?",
      kind: "single",
      showIf: { q: "uc-concern", any: ILLNESS },
      options: [
        { id: "today", label: "Started today" },
        { id: "1-3-days", label: "1 to 3 days" },
        { id: "4-10-days", label: "4 to 10 days" },
        { id: "over-10-days", label: "More than 10 days" },
      ],
    },
    {
      id: "severity",
      prompt: "How much is it bothering you (or them) right now?",
      kind: "single",
      display: "scale",
      options: [
        { id: "mild", label: "A little", score: { "primary-routine": 2 } },
        { id: "moderate", label: "Quite a bit", score: { "primary-soon": 4, "uc-today": 1 } },
        { id: "severe", label: "A lot: hard to do normal things", score: { "uc-today": 5 } },
      ],
    },
    {
      id: "health-risks",
      prompt: "Do any of these apply?",
      kind: "multi",
      options: [
        {
          id: "weak-immune",
          label:
            "Weak immune system (for example cancer treatment, a transplant, or steroid pills)",
        },
        { id: "chronic", label: "Long-term heart, lung or kidney disease, or diabetes" },
        { id: "pregnant", label: "Pregnant" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "uc-smoke",
      when: { q: "burn-detail", is: "smoke" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Breathing in smoke can swell the airway over the next few hours, even if breathing seems okay now. Call 911. Move to fresh air.",
      clinicalLabel: "Possible inhalation injury",
    },
    {
      id: "uc-bone-out",
      when: { q: "injury-detail", is: "bone-out" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Call 911. Cover the wound loosely with a clean cloth and keep the limb still. Do not try to push the bone back in.",
      clinicalLabel: "Open fracture",
    },
    {
      id: "uc-wound",
      when: { q: "cut-detail", any: ["deep", "soaking", "numb"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A deep or gaping cut, bleeding that won't slow down, or numbness past a cut needs an emergency room. Press firmly on the cut with a clean cloth on the way. If bleeding is heavy, call 911.",
      clinicalLabel: "Deep/gaping wound, uncontrolled bleeding or neurovascular deficit",
    },
    {
      id: "uc-major-burn",
      when: { q: "burn-detail", any: ["large", "location", "deep", "cause"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "This kind of burn needs emergency care. Cool it under cool (not ice-cold) running water for up to 20 minutes, unless it is very large. Cover it loosely with clean plastic wrap or a clean cloth. Remove rings or tight items near it. Call 911 if it is large or from electricity.",
      clinicalLabel: "Major burn (size, site, depth or mechanism)",
    },
    {
      id: "uc-deformed-limb",
      when: { q: "injury-detail", any: ["deformed", "cold-numb"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A limb that looks out of shape, or is cold, pale or numb, needs emergency care. Keep it still and supported. Don't try to straighten it. Call 911 if you can't move the person safely.",
      clinicalLabel: "Deformity or neurovascular compromise of a limb",
    },
    {
      id: "uc-head-injury",
      when: {
        q: "head-detail",
        any: ["passed-out", "vomit", "confused", "worse-headache", "fluid", "blood-thinner"],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "After a hit to the head, these signs need emergency care. Don't drive yourself. Call 911 if the person is hard to wake, has a seizure, or keeps throwing up.",
      clinicalLabel: "Head injury with high-risk features",
    },
    {
      id: "uc-chemical-eye",
      when: { q: "eye-detail", is: "chemical" },
      level: "emergency",
      action: "go-to-er",
      title: "Rinse the eye, then go to the ER",
      message:
        "Rinse the eye with clean, lukewarm water for at least 15 minutes, holding the eye open. Then go to the emergency room. Bring the chemical's label if you can. Call 911 if you can't get there safely.",
      clinicalLabel: "Chemical eye exposure",
    },
    {
      id: "uc-infant-fever",
      when: { allOf: [{ q: "infant-age", is: "under-3-months" }, hasFever] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A baby under 3 months with a temperature of 100.4°F (38°C) or higher needs to be checked in an emergency room now, even if the baby seems okay.",
      clinicalLabel: "Fever in an infant under 3 months",
    },
    {
      id: "uc-meningism",
      when: {
        anyOf: [
          { q: "illness-signs", is: "purple-rash" },
          {
            allOf: [
              { q: "illness-signs", is: "stiff-neck" },
              { q: "fever-q", any: ["yes", "high", "unknown"] },
            ],
          },
        ],
      },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A fever with a stiff neck, or a rash of spots that don't fade when pressed, needs emergency care right away. Go now. Call 911 if the person is very sleepy or confused.",
      clinicalLabel: "Fever with neck stiffness, or non-blanching rash",
    },
    {
      id: "uc-airway-breathing",
      when: { q: "illness-signs", any: ["breathing-hard", "drooling"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Working hard to breathe, or not being able to swallow, needs emergency care. Go now and keep the person sitting up. Call 911 if breathing gets worse or lips look blue or gray.",
      clinicalLabel: "Respiratory distress, drooling or trismus",
    },
    {
      id: "uc-rash-blisters",
      when: { q: "rash-detail", is: "blisters-mouth" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A rash with blisters or peeling skin, or sores in the mouth, eyes or genitals, needs emergency care. Bring a list of any new medicines from the last 8 weeks.",
      clinicalLabel: "Blistering rash or mucosal involvement",
    },
    {
      id: "uc-gi-bleed",
      when: { q: "stomach-detail", is: "blood" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Blood in throw-up or poop, or black, tarry poop, needs care right away. Go to the nearest emergency room. Call 911 if you feel faint.",
      clinicalLabel: "Hematemesis or melena/hematochezia",
    },
    {
      id: "uc-eye-today",
      when: { q: "eye-detail", any: ["vision", "pain-light", "scratch", "contacts"] },
      level: "urgent",
      action: "urgent-care-today",
      title: "See an eye doctor today",
      message:
        "A red eye with vision change, strong pain, an injury, or in a contact lens wearer should be checked by an eye doctor today. Take contact lenses out. If no eye doctor can see you today, go to the ER.",
      clinicalLabel: "Red eye with vision change, pain, trauma or contact lens wear",
    },
    {
      id: "uc-see-today",
      when: SEE_TODAY,
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "Your answers suggest this should be checked today, at urgent care or a same-day visit with your own clinic. Go to the ER if it gets much worse.",
      clinicalLabel:
        "Same-day features (stitches, bite, x-ray need, high fever, dehydration, risk factors)",
    },
  ],
  outcomes: [
    {
      id: "uc-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Go to urgent care today",
      explanation:
        "Urgent care is the right place for this today. They can clean and close cuts, take x-rays, and run quick tests like a strep or urine test. A same-day visit with your own clinic is fine too. Go to the ER if things get much worse.",
      prepare: [
        "Bring a list of the medicines you take and any allergies.",
        "Know the date of your last tetanus shot, if you can.",
        "Note when this started.",
      ],
    },
    {
      id: "eye-today",
      specialty: "ophthalmology",
      urgency: "same-day",
      title: "See an eye doctor today",
      explanation:
        "An eye doctor (ophthalmologist or optometrist) should look at this today. Call and say it is urgent. If you can't be seen today, go to the ER. Don't wear contact lenses until the eye has been checked.",
      prepare: ["Bring your glasses or contact lens case."],
      continueWith: "ophthalmology",
    },
    {
      id: "primary-soon",
      specialty: "primary-care",
      urgency: "within-days",
      title: "See your primary care clinician in the next few days",
      explanation:
        "This doesn't sound like it needs urgent care today, but it should be checked soon. Book a visit with your primary care clinic in the next few days. If it gets worse or new symptoms start, go to urgent care.",
      prepare: ["Note when it started and whether it is getting better or worse."],
    },
    {
      id: "ortho-soon",
      specialty: "orthopedics",
      urgency: "within-days",
      title: "Have the injury checked in the next few days",
      explanation:
        "The injury doesn't show signs that need urgent care right now. Rest it and keep it raised. If it isn't getting better in a few days, see primary care or a bone and joint (orthopedics) clinic. If you can't put weight on it, go to urgent care.",
      continueWith: "orthopedics",
    },
    {
      id: "derm",
      specialty: "dermatology",
      urgency: "routine",
      title: "See primary care or a skin (dermatology) clinician",
      explanation:
        "This doesn't sound urgent. A routine visit with primary care or a dermatology team can look at the rash. If it spreads fast, becomes painful, or a fever starts, go to urgent care.",
      continueWith: "dermatology",
    },
    {
      id: "head-watch",
      specialty: "primary-care",
      urgency: "routine",
      title: "Watch closely at home for the next day",
      explanation:
        "With none of the warning signs, a bump to the head can often be watched at home. Have someone stay with the person for the next 24 hours. Go to the ER right away for throwing up, confusion, a headache that gets worse, or being hard to wake.",
    },
    {
      id: "primary-routine",
      specialty: "primary-care",
      urgency: "routine",
      title: "This can usually be watched at home",
      explanation:
        "Your answers don't show signs that need urgent care. Rest and drink plenty of fluids. Book a routine visit with primary care if it isn't getting better in about a week, and go to urgent care if it gets worse.",
      continueWith: "general",
    },
  ],
  routing: [
    {
      when: { q: "eye-detail", any: ["vision", "pain-light", "scratch", "contacts"] },
      outcome: "eye-today",
      urgencyAtLeast: "same-day",
      reason: "Red eye with vision change, pain, trauma or contact lens wear.",
    },
    {
      when: SEE_TODAY,
      outcome: "uc-today",
      urgencyAtLeast: "same-day",
      reason: "Same-day features reported.",
    },
    {
      when: {
        allOf: [{ q: "uc-concern", is: "sprain" }, { not: { q: "severity", is: "severe" } }],
      },
      outcome: "ortho-soon",
      reason: "Sprain or strain without warning signs.",
    },
    {
      when: {
        allOf: [
          { q: "uc-concern", is: "cut" },
          { q: "cut-detail", is: "none" },
        ],
      },
      outcome: "primary-routine",
      reason: "Small, shallow cut.",
    },
    {
      when: {
        allOf: [
          { q: "uc-concern", is: "burn" },
          { q: "burn-detail", is: "none" },
        ],
      },
      outcome: "primary-routine",
      reason: "Small, superficial burn.",
    },
    {
      // Only concerns that would otherwise score "watch at home"; sore throat,
      // earache, urinary and eye concerns already score urgent or primary care.
      when: {
        allOf: [
          { q: "uc-concern", any: ["cold-flu", "stomach", "rash", "other"] },
          {
            anyOf: [
              { q: "duration", is: "over-10-days" },
              hasFever,
              { allOf: [{ q: "fever-q", is: "unknown" }, { age: { lt: 5 } }] },
              { q: "health-risks", any: ["weak-immune", "chronic", "pregnant"] },
            ],
          },
        ],
      },
      outcome: "primary-soon",
      urgencyAtLeast: "within-days",
      reason: "Illness lasting over 10 days, with fever, or with a health risk.",
    },
  ],
  fallbackOutcome: "primary-routine",
});
