/**
 * Pediatrics care navigation, answered by a parent or caregiver about a
 * child. The universal screen is worded in the first person ("are you
 * having"), so a child-specific emergency question follows straight after
 * age. Age is whole years, so 0 means "under 1"; babies get an extra
 * age-in-months question because a fever under 3 months is always an
 * emergency (NICE NG143 / AAP), and 3 to 5 months is same-day.
 */
import type { Condition, Pack, RedFlag, RoutingRule } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

/** A reported fever, measured or not. A caregiver's sense of fever counts (NICE NG143). */
const HAS_FEVER: Condition = { q: "peds-fever", any: ["high", "feels-hot"] };
const UNDER_3_MONTHS: Condition = { q: "peds-months", is: "under-3m" };

const PEDS_FLAGS: RedFlag[] = [
  // 911 first: airway, breathing, circulation and seizures.
  {
    id: "peds-unresponsive-breathing",
    when: { q: "peds-now", any: ["hard-to-wake", "breathing", "blue", "seizure"] },
    level: "emergency",
    action: "call-911",
    title: "Call 911 now",
    message:
      "These signs mean your child needs emergency help right now. Call 911. Stay with your child. If they are having a seizure, lay them on their side and do not put anything in their mouth.",
    clinicalLabel: "Child: reduced responsiveness, respiratory distress, cyanosis or seizure",
  },
  {
    id: "peds-infant-fever",
    when: {
      allOf: [UNDER_3_MONTHS, { q: "peds-fever", any: ["high", "feels-hot", "low"] }],
    },
    level: "emergency",
    action: "go-to-er",
    title: "Take your baby to the emergency room now",
    message:
      "A baby under 3 months with a temperature of 100.4°F (38°C) or higher, or a temperature that is too low, needs to be checked right away, even if they seem okay. Go to the nearest emergency room now. If you can't check, go anyway.",
    clinicalLabel: "Infant <3 months with fever ≥38°C (or reported fever / hypothermia)",
  },
  {
    id: "peds-emergency-signs",
    when: {
      q: "peds-now",
      any: ["rash-no-fade", "stiff-neck-fever", "dehydration", "head-injury"],
    },
    level: "emergency",
    action: "go-to-er",
    title: "Take your child to the emergency room now",
    message:
      "These signs need to be checked right away. Go to the nearest emergency room now. If your child gets harder to wake or has trouble breathing, call 911.",
    clinicalLabel:
      "Child: non-blanching rash, meningism with fever, dehydration signs or head injury with red flags",
  },
  {
    id: "peds-battery-magnet",
    when: { q: "peds-now", is: "battery-magnet" },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "A swallowed button battery or magnet can cause serious harm within hours, even if your child seems fine. Go to the nearest emergency room now. Do not wait for symptoms. Do not try to make your child throw up.",
    clinicalLabel: "Button battery or magnet ingestion",
  },
  {
    id: "peds-fever-high-risk",
    when: { allOf: [HAS_FEVER, { q: "peds-fever-signs", is: "health-condition" }] },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "For a child with sickle cell disease, on cancer treatment, or with a weak immune system, a fever needs to be checked right away. Go to the emergency room now, or call your child's care team on the way.",
    clinicalLabel: "Fever in sickle cell disease, chemotherapy or immunocompromise",
  },
  {
    id: "peds-tummy-emergency",
    when: { q: "peds-tummy", any: ["green-vomit", "jelly-poop"] },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "Green throw-up, blood in the throw-up, or poop that looks like red jelly needs to be checked right away. Go to the nearest emergency room now.",
    clinicalLabel: "Bilious vomiting, hematemesis or red-currant-jelly stool",
  },
  {
    id: "peds-airway",
    when: {
      anyOf: [
        { q: "peds-breathing", any: ["noisy-at-rest", "drooling"] },
        { q: "peds-ear-throat", is: "cant-swallow" },
      ],
    },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "Noisy breathing at rest, drooling or trouble swallowing can mean the airway is swelling. Go to the nearest emergency room now. Keep your child calm and upright. If breathing gets harder or lips look blue, call 911.",
    clinicalLabel: "Stridor at rest, drooling or inability to swallow",
  },
  {
    id: "peds-skin-emergency",
    when: { q: "peds-rash", is: "blisters-peeling" },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "Blistering or peeling skin, or sores in the mouth or eyes, needs to be checked right away. Go to the nearest emergency room now.",
    clinicalLabel: "Blistering/desquamating rash or mucosal involvement",
  },
  {
    id: "peds-injury-emergency",
    when: { q: "peds-injury", any: ["bent-bone", "eye"] },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "A limb that looks bent or out of place, or an eye injury, needs care right away. Go to the nearest emergency room now. Keep the injured part still. If there is heavy bleeding, press on it firmly and call 911.",
    clinicalLabel: "Deformed limb / open fracture or eye injury",
  },
  {
    id: "peds-groin",
    when: { q: "peds-pee", is: "groin-pain" },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "Sudden pain or swelling in the testicles or groin needs to be checked right away, within hours. Go to the nearest emergency room now.",
    clinicalLabel: "Acute scrotal/groin pain or swelling",
  },
  {
    id: "peds-suicidal-recent",
    when: { q: "peds-mood-safety", is: "yes-recent" },
    level: "emergency",
    action: "call-988",
    title: "Get support for your child right now",
    message:
      "Thank you for telling us. Call or text 988 now to reach the Suicide & Crisis Lifeline, day or night. Stay with your child and move anything they could use to hurt themselves out of reach. If your child is in danger now or has already hurt themselves, call 911.",
    clinicalLabel: "Child/teen with recent suicidal thoughts or self-harm talk",
  },
  // Poison control last: a poisoning with breathing trouble or a seizure got 911 above.
  {
    id: "peds-poison",
    when: { q: "peds-now", is: "poison" },
    level: "emergency",
    action: "poison-control",
    title: "Call Poison Control now",
    message:
      "Call Poison Control at 1-800-222-1222 now. They will tell you exactly what to do. If your child is hard to wake, has trouble breathing or has a seizure, call 911 instead.",
    clinicalLabel: "Possible poisoning or ingestion",
  },
  // Urgent: be seen today.
  {
    id: "peds-fever-3-5-months",
    when: { allOf: [{ q: "peds-months", is: "3-5m" }, HAS_FEVER] },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your baby checked today",
    message:
      "A baby 3 to 5 months old with a fever should be checked by a doctor today. Call your child's doctor now. If your baby gets hard to wake, breathes fast or won't feed, go to the emergency room.",
    clinicalLabel: "Fever in infant 3–5 months",
  },
  {
    id: "peds-fever-long",
    when: { allOf: [HAS_FEVER, { q: "peds-fever-days", is: "over-5" }] },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your child checked today",
    message: "A fever that has lasted more than 5 days should be checked by a doctor today.",
    clinicalLabel: "Fever > 5 days",
  },
  {
    id: "peds-fever-signs-urgent",
    when: {
      allOf: [HAS_FEVER, { q: "peds-fever-signs", any: ["ear-pain", "pee-pain", "drinking-less"] }],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your child checked today",
    message:
      "A fever with ear pain, pain when peeing, or drinking much less than usual should be checked today. Watch for fewer wet diapers or less pee.",
    clinicalLabel: "Fever with otalgia, dysuria or reduced intake",
  },
  {
    id: "peds-tummy-urgent",
    when: { q: "peds-tummy", any: ["severe-pain", "cant-keep-fluids", "blood-poop"] },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your child checked today",
    message:
      "Ongoing tummy pain, not keeping fluids down, or blood in the poop should be checked today. If the pain gets very bad or your child stops peeing, go to the emergency room.",
    clinicalLabel: "Persistent/RLQ abdominal pain, intractable vomiting or blood in stool",
  },
  {
    id: "peds-breathing-urgent",
    when: { q: "peds-breathing", any: ["wheeze", "barky"] },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your child checked today",
    message:
      "Wheezing or a barky cough should be checked today. If your child struggles to breathe, the ribs pull in, or the lips look blue, call 911.",
    clinicalLabel: "Wheeze or croup-like cough",
  },
  {
    id: "peds-ear-urgent",
    when: { q: "peds-ear-throat", is: "behind-ear" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your child checked today",
    message: "A red, swollen area behind the ear should be checked today.",
    clinicalLabel: "Postauricular swelling/erythema",
  },
  {
    id: "peds-pee-urgent",
    when: { q: "peds-pee", any: ["pain", "blood", "thirsty"] },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your child checked today",
    message:
      "Pain when peeing, colored pee, or being very thirsty and peeing a lot should be checked today. If your child is also throwing up, breathing fast or very sleepy, go to the emergency room.",
    clinicalLabel: "Dysuria, hematuria, or polyuria/polydipsia",
  },
  {
    id: "peds-skin-urgent",
    when: { q: "peds-rash", is: "spreading-red" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your child checked today",
    message: "A red, warm, painful area that is spreading should be checked today.",
    clinicalLabel: "Spreading erythema",
  },
  {
    id: "peds-injury-urgent",
    when: { q: "peds-injury", any: ["wont-use", "deep-cut"] },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your child checked today",
    message:
      "Not using an arm or leg, or a deep cut, should be checked today at urgent care or the emergency room. Press firmly on a cut that is bleeding.",
    clinicalLabel: "Non-weight-bearing / limb disuse or laceration",
  },
  {
    id: "peds-young-baby-feeding",
    when: {
      allOf: [
        { q: "peds-months", any: ["under-3m", "3-5m"] },
        { q: "peds-feeding", is: "feeding-less" },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your baby checked today",
    message:
      "A young baby who is feeding much less than usual should be checked today. Count wet diapers. If there has been no wet diaper for 8 hours, go to the emergency room.",
    clinicalLabel: "Poor feeding in infant <6 months",
  },
  {
    id: "peds-very-unwell",
    when: { q: "peds-overall", is: "very-unwell" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Have your child checked today",
    message:
      "You know your child best. If they are not acting like themselves, they should be checked today. If they get hard to wake or have trouble breathing, call 911.",
    clinicalLabel: "Caregiver reports child acting very unwell",
  },
  {
    id: "peds-suicidal-past",
    when: { q: "peds-mood-safety", is: "yes-before" },
    level: "urgent",
    action: "call-988",
    title: "Get mental health support today",
    message:
      "Thank you for sharing this. Please contact your child's doctor or a mental health clinician today. You or your child can call or text 988 any time, day or night. If your child is in danger, call 911.",
    clinicalLabel: "Child/teen with past suicidal thoughts",
  },
];

/**
 * Every urgent flag also forces the same-day outcome, so the outcome the
 * person sees ("today") always matches the raised urgency.
 */
const SAME_DAY_ROUTE: RoutingRule = {
  when: { anyOf: PEDS_FLAGS.filter((f) => f.level === "urgent").map((f) => f.when) },
  outcome: "peds-today",
  reason: "A same-day warning sign was reported.",
};

export const pediatricsPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "pediatrics",
  version: "1.0.0",
  title: "Child health",
  specialty: "pediatrics",
  tagline:
    "For parents and caregivers: fever, coughs, tummy troubles, rashes and checkups. Find the right care.",
  audience: "caregiver-of-child",
  icon: SPECIALTIES.pediatrics.icon,
  accent: SPECIALTIES.pediatrics.color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title: "NICE NG143: Fever in under 5s: assessment and initial management",
        url: "https://www.nice.org.uk/guidance/ng143",
      },
      {
        title: "AAP / HealthyChildren.org: Fever and your baby; When to call the pediatrician",
        url: "https://www.healthychildren.org",
      },
      { title: "AAP: Button battery and magnet ingestion safety guidance" },
      { title: "Poison Help line (America's Poison Centers): 1-800-222-1222" },
      { title: "988 Suicide & Crisis Lifeline", url: "https://988lifeline.org" },
    ],
  },
  questions: [
    {
      id: "peds-months",
      prompt: "How old is your baby?",
      help: "Very young babies need care faster when they are sick.",
      kind: "single",
      showIf: { age: { lt: 1 } },
      options: [
        { id: "under-3m", label: "Under 3 months (0 to 12 weeks old)" },
        { id: "3-5m", label: "3 to 5 months" },
        { id: "6-11m", label: "6 to 11 months" },
      ],
    },
    {
      id: "peds-now",
      prompt: "Is your child having any of these right now?",
      help: "Choose all that apply. If none of these are happening, choose “None of these”.",
      kind: "multi",
      display: "cards",
      options: [
        {
          id: "hard-to-wake",
          label: "Very hard to wake, unusually floppy, or not responding like normal",
          icon: "Bed",
        },
        {
          id: "breathing",
          label: "Breathing very fast or working hard to breathe",
          hint: "The skin between or under the ribs pulls in with each breath",
          icon: "Wind",
        },
        { id: "blue", label: "Blue, grey or very pale lips, tongue or skin", icon: "Droplet" },
        {
          id: "seizure",
          label: "A seizure: shaking or jerking, or staring and not responding",
          icon: "Zap",
        },
        {
          id: "rash-no-fade",
          label: "A rash of small red or purple spots that does not fade when pressed",
          hint: "Press a clear glass on the rash. If you can still see the spots, choose this.",
        },
        {
          id: "stiff-neck-fever",
          label: "A stiff neck with fever, or pain when bending the head forward",
        },
        {
          id: "dehydration",
          label: "Signs of being dried out",
          hint: "No wet diaper or pee for 8 hours or more, no tears when crying, or a sunken soft spot",
        },
        {
          id: "battery-magnet",
          label: "Swallowed, or may have swallowed, a button battery or a magnet",
        },
        {
          id: "head-injury",
          label: "Hit their head and is now throwing up, very sleepy or acting strangely",
        },
        {
          id: "poison",
          label: "Swallowed or got into medicine, a chemical or a cleaning product",
          icon: "FlaskConical",
        },
        { id: "none", label: "None of these", exclusive: true, icon: "Check" },
      ],
    },
    {
      id: "peds-fever",
      prompt: "Does your child have a fever?",
      help: "A fever is 100.4°F (38°C) or higher. For babies, a temperature taken in the bottom (rectal) is most accurate.",
      kind: "single",
      options: [
        { id: "high", label: "Yes, 100.4°F (38°C) or higher", score: { "peds-soon": 2 } },
        {
          id: "feels-hot",
          label: "They feel hot, but I haven't checked with a thermometer",
          score: { "peds-soon": 2 },
        },
        {
          id: "low",
          label: "Their temperature is low: under 97.5°F (36.4°C)",
          hint: "This matters most for babies under 3 months",
        },
        { id: "no", label: "No fever" },
      ],
    },
    {
      id: "peds-fever-days",
      prompt: "How long has the fever lasted?",
      kind: "single",
      showIf: HAS_FEVER,
      options: [
        { id: "under-1", label: "Less than 1 day" },
        { id: "1-2", label: "1 to 2 days" },
        { id: "3-5", label: "3 to 5 days" },
        { id: "over-5", label: "More than 5 days" },
      ],
    },
    {
      id: "peds-fever-signs",
      prompt: "Along with the fever, does any of this apply?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: HAS_FEVER,
      options: [
        {
          id: "health-condition",
          label:
            "Has sickle cell disease, is getting cancer treatment, or has a weak immune system",
        },
        { id: "ear-pain", label: "Ear pain, or pulling at the ear" },
        { id: "pee-pain", label: "Pain, burning or crying when peeing" },
        { id: "drinking-less", label: "Drinking much less than usual" },
        { id: "sore-throat", label: "Sore throat", score: { "peds-soon": 1 } },
        { id: "cough-cold", label: "Cough or runny nose", score: { "peds-soon": 1 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "peds-reason",
      prompt: "What is the main concern today?",
      help: "Pick the one that fits best.",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "illness",
          label: "Fever, cold or flu-like illness",
          icon: "Thermometer",
          score: { "peds-soon": 2 },
        },
        {
          id: "breathing-cough",
          label: "Cough, wheezing or noisy breathing",
          icon: "Wind",
          score: { "peds-soon": 3 },
        },
        {
          id: "tummy",
          label: "Throwing up, diarrhea or tummy pain",
          icon: "Soup",
          score: { "peds-soon": 3 },
        },
        {
          id: "ear-throat",
          label: "Ear pain or sore throat",
          icon: "Ear",
          score: { "peds-soon": 3 },
        },
        {
          id: "pee",
          label: "Pain or problems when peeing",
          icon: "Droplets",
          score: { "peds-soon": 3 },
        },
        { id: "rash", label: "Rash or skin problem", icon: "ScanFace", score: { "peds-soon": 2 } },
        {
          id: "injury",
          label: "A fall, bump or injury",
          icon: "Bandage",
          score: { "peds-soon": 3 },
        },
        {
          id: "feeding",
          label: "Feeding, growth or weight",
          icon: "Apple",
          score: { "peds-routine": 3 },
        },
        {
          id: "development",
          label: "Development, speech, learning or behavior",
          icon: "Brain",
          score: { "peds-development": 4 },
        },
        {
          id: "mood",
          label: "Mood, worry, stress or feeling down",
          icon: "HeartHandshake",
          score: { "peds-mental-health": 4 },
        },
        {
          id: "checkup",
          label: "Checkup, vaccines or school or sports forms",
          icon: "ClipboardList",
          score: { "peds-routine": 4 },
        },
        { id: "other", label: "Something else", score: { "peds-routine": 1 } },
      ],
    },
    {
      id: "peds-tummy",
      prompt: "Which of these are happening?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "peds-reason", is: "tummy" },
      options: [
        { id: "green-vomit", label: "Throwing up green or yellow-green fluid" },
        {
          id: "jelly-poop",
          label: "Poop that looks like red jelly, or blood in the throw-up",
        },
        {
          id: "severe-pain",
          label: "Bad tummy pain that won't go away, or pain low on the right side",
          hint: "Or it hurts to walk, jump or cough",
        },
        { id: "cant-keep-fluids", label: "Can't keep any fluids down for 8 hours or more" },
        { id: "blood-poop", label: "Some blood in the poop" },
        { id: "diarrhea-week", label: "Diarrhea for more than a week", score: { "peds-soon": 2 } },
        { id: "constipation", label: "Hard or painful poops", score: { "peds-routine": 3 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "peds-breathing",
      prompt: "Which of these describe the breathing or cough?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "peds-reason", is: "breathing-cough" },
      options: [
        {
          id: "noisy-at-rest",
          label: "A harsh, high-pitched sound when breathing in, even while resting",
        },
        {
          id: "drooling",
          label: "Drooling, trouble swallowing, or wants to sit up and lean forward to breathe",
        },
        { id: "wheeze", label: "Wheezing or a whistling sound when breathing out" },
        { id: "barky", label: "A barky cough, like a seal" },
        {
          id: "long-cough",
          label: "A cough that has lasted more than 3 weeks",
          score: { "peds-soon": 2 },
        },
        { id: "mild-cough", label: "A mild cough with a cold", score: { "peds-routine": 2 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "peds-ear-throat",
      prompt: "Which of these are happening?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "peds-reason", is: "ear-throat" },
      options: [
        {
          id: "cant-swallow",
          label: "Can't swallow, is drooling, or can't open the mouth all the way",
        },
        { id: "behind-ear", label: "Red, swollen or sore area behind the ear" },
        { id: "ear-fluid", label: "Fluid or pus coming from the ear", score: { "peds-soon": 2 } },
        { id: "ear-pain", label: "Ear pain", score: { "peds-soon": 2 } },
        { id: "sore-throat", label: "Sore throat", score: { "peds-soon": 2 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "peds-pee",
      prompt: "Which of these are happening?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "peds-reason", is: "pee" },
      options: [
        { id: "pain", label: "Pain, burning or crying when peeing" },
        { id: "blood", label: "Pink, red or cola-colored pee" },
        { id: "thirsty", label: "Very thirsty and peeing much more than usual" },
        { id: "groin-pain", label: "Sudden pain or swelling in the testicles or groin" },
        {
          id: "accidents",
          label: "New bedwetting or accidents after being potty trained",
          score: { "peds-soon": 2 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "peds-rash",
      prompt: "What does the skin look like?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "peds-reason", is: "rash" },
      options: [
        {
          id: "blisters-peeling",
          label: "Blisters or peeling skin, or sores in the mouth or eyes",
        },
        { id: "spreading-red", label: "A red, warm, painful area that is spreading" },
        { id: "hives", label: "Hives: raised, itchy welts", score: { "peds-soon": 2 } },
        { id: "itchy-dry", label: "Dry, itchy or scaly patches", score: { "peds-routine": 3 } },
        {
          id: "spots-other",
          label: "Spots, bumps or a rash that fades when pressed",
          score: { "peds-soon": 1 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "peds-injury",
      prompt: "Tell us about the injury.",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "peds-reason", is: "injury" },
      options: [
        { id: "bent-bone", label: "An arm or leg looks bent or out of place, or bone shows" },
        {
          id: "wont-use",
          label: "Won't use an arm or leg, or can't put weight on it",
        },
        { id: "deep-cut", label: "A deep cut, or a cut that keeps bleeding or gapes open" },
        { id: "eye", label: "An injury to the eye" },
        {
          id: "head-bump-ok",
          label: "A bump on the head, but acting normally",
          score: { "peds-soon": 2 },
        },
        { id: "minor", label: "Bruises, scrapes or minor pain", score: { "peds-routine": 2 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "peds-feeding",
      prompt: "Which of these fit best?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "peds-reason", is: "feeding" },
      options: [
        { id: "feeding-less", label: "Feeding or drinking much less than usual" },
        {
          id: "weight-loss",
          label: "Losing weight or not gaining weight",
          score: { "peds-soon": 3 },
        },
        {
          id: "spit-up",
          label: "Spitting up a lot, but otherwise well",
          score: { "peds-routine": 2 },
        },
        { id: "picky", label: "Picky eating", score: { "peds-routine": 2 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "peds-mood-safety",
      prompt: "Has your child talked about wanting to die or about hurting themselves?",
      help: "This is a hard question. Asking about it does not put the idea in their head, and it helps us find the right support.",
      kind: "single",
      showIf: { q: "peds-reason", is: "mood" },
      options: [
        { id: "yes-recent", label: "Yes, in the past 2 weeks or right now" },
        { id: "yes-before", label: "Yes, but not in the past 2 weeks" },
        { id: "not-sure", label: "I'm not sure" },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "peds-overall",
      prompt: "How is your child acting overall?",
      kind: "single",
      options: [
        { id: "usual", label: "Mostly like usual: playing, eating and sleeping okay" },
        { id: "fussy", label: "Tired or fussy, but wakes up, plays some and can be comforted" },
        {
          id: "very-unwell",
          label: "Much less active, hard to comfort, or just not like themselves",
        },
      ],
    },
  ],
  redFlags: PEDS_FLAGS,
  outcomes: [
    {
      id: "peds-today",
      specialty: "pediatrics",
      urgency: "same-day",
      title: "Have your child seen today",
      explanation:
        "Your answers suggest your child should be seen today. Call your child's doctor for a same-day visit, or go to a pediatric urgent care.",
      prepare: [
        "Write down your child's temperatures and the times you took them.",
        "Note how much they are drinking and how many wet diapers or pees today.",
        "Bring a list of any medicines your child takes.",
      ],
    },
    {
      id: "peds-soon",
      specialty: "pediatrics",
      urgency: "within-days",
      title: "See your child's doctor within a few days",
      explanation:
        "Your answers suggest your child's doctor should check this soon. Many offices have a nurse line that can help you decide on timing. Call sooner if your child gets worse.",
      prepare: [
        "Note when the problem started and how it has changed.",
        "Write down your child's temperatures, if any.",
      ],
    },
    {
      id: "peds-routine",
      specialty: "pediatrics",
      urgency: "routine",
      title: "Book a visit with your child's doctor",
      explanation:
        "Your answers fit a regular pediatric visit. This is also a good time for checkups, vaccines and forms.",
      prepare: ["Bring your child's vaccine record.", "Bring any forms that need to be filled in."],
    },
    {
      id: "peds-development",
      specialty: "pediatrics",
      urgency: "routine",
      title: "Book a development visit",
      explanation:
        "Your child's doctor can check how your child is growing, talking, learning and playing, and connect you with specialists or early help programs if needed. Early support makes a real difference.",
      prepare: [
        "Write down what you've noticed, with examples.",
        "Bring notes from school or daycare, if any.",
      ],
    },
    {
      id: "peds-mental-health",
      specialty: "mental-health",
      urgency: "within-days",
      title: "Get mental health support for your child within a few days",
      explanation:
        "Your child's doctor, a school counselor or a child and teen mental health clinician can help. Reaching out is a caring step. If things get worse, you or your child can call or text 988 any time.",
      prepare: ["Note what changes you've noticed and when they started."],
    },
  ],
  routing: [
    {
      // Mood concerns stay with mental health support even when a same-day sign is reported.
      when: { q: "peds-reason", is: "mood" },
      outcome: "peds-mental-health",
      reason: "Mood or emotional concern.",
    },
    SAME_DAY_ROUTE,
    {
      when: { q: "peds-mood-safety", is: "not-sure" },
      urgencyAtLeast: "within-days",
      reason: "Caregiver unsure about suicidal thoughts in a child with mood concerns.",
    },
    {
      when: HAS_FEVER,
      urgencyAtLeast: "within-days",
      reason: "Fever reported.",
    },
    {
      when: { allOf: [HAS_FEVER, { q: "peds-fever-days", is: "3-5" }] },
      outcome: "peds-today",
      urgencyAtLeast: "same-day",
      reason: "Fever for 3 to 5 days.",
    },
    {
      when: { q: "peds-overall", is: "fussy" },
      urgencyAtLeast: "within-days",
      reason: "Child tired or fussy.",
    },
  ],
  fallbackOutcome: "peds-soon",
});
