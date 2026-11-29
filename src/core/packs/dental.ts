/**
 * Dental care navigation. Spreading facial or neck swelling (possible deep
 * neck space spread) and jaw injuries that change the bite go to the ER,
 * not the dentist, because they can threaten the airway or need imaging and
 * surgery. A knocked-out adult tooth is an urgent flag rather than a hard
 * stop: the person must act in minutes, but the right place is a dentist,
 * and the IADT guidance on what to do with the tooth is shown right away.
 */
import type { Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

export const dentalPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "dental",
  version: "1.0.0",
  title: "Teeth & mouth",
  specialty: "dental",
  tagline: "Toothache, swelling, a broken or knocked-out tooth, or a checkup: know how soon to go.",
  audience: "any",
  icon: SPECIALTIES.dental.icon,
  accent: SPECIALTIES.dental.color,
  demographics: [],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      { title: "American Dental Association (ADA): Dental emergencies and urgent dental care" },
      {
        title:
          "International Association of Dental Traumatology (IADT): Guidelines for the management of traumatic dental injuries (2020)",
      },
      { title: "American Association of Endodontists (AAE): Dental trauma and knocked-out teeth" },
      { title: "NIH MedlinePlus: Tooth disorders and mouth problems" },
    ],
  },
  questions: [
    {
      id: "dental-concern",
      prompt: "What is the main reason you (or the person you're helping) need dental care?",
      help: "Pick the one that fits best.",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "toothache",
          label: "Toothache or mouth pain",
          icon: "Frown",
          score: { "dental-soon": 4 },
        },
        {
          id: "swelling",
          label: "Swelling of the gums, cheek, jaw or face",
          icon: "TriangleAlert",
          score: { "dental-today": 4 },
        },
        {
          id: "injury",
          label: "An injury: a tooth knocked out, loose or broken, or a hit to the mouth or jaw",
          icon: "Zap",
          score: { "dental-today": 4 },
        },
        {
          id: "broken",
          label: "A chipped or broken tooth, or a lost filling or crown (no recent injury)",
          icon: "CircleSlash",
          score: { "dental-soon": 4 },
        },
        {
          id: "extraction",
          label: "A problem after a tooth was pulled or after mouth surgery",
          icon: "Droplet",
          score: { "dental-soon": 4 },
        },
        {
          id: "gums",
          label: "Sore gums, or gums that bleed when brushing or flossing",
          icon: "Droplets",
          score: { "dental-routine": 3, "dental-soon": 2 },
        },
        {
          id: "sensitivity",
          label: "Teeth that are sensitive to hot, cold or sweets",
          icon: "Snowflake",
          score: { "dental-routine": 4 },
        },
        {
          id: "mouth-sore",
          label: "A sore, lump or white or red patch in the mouth",
          icon: "CircleDot",
          score: { "mouth-sore": 4 },
        },
        {
          id: "dentures",
          label: "Dentures that don't fit well or rub",
          icon: "Smile",
          score: { "dental-routine": 4 },
        },
        {
          id: "braces",
          label: "Braces, aligners or straightening teeth",
          icon: "Ruler",
          score: { orthodontics: 5 },
        },
        {
          id: "cosmetic",
          label: "How my teeth look: color, shape or gaps",
          icon: "Sparkles",
          score: { "dental-cosmetic": 5 },
        },
        {
          id: "checkup",
          label: "A cleaning or checkup",
          icon: "CalendarDays",
          score: { "dental-routine": 5 },
        },
      ],
    },
    {
      id: "swelling-signs",
      prompt: "Is any of this happening right now?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: {
        q: "dental-concern",
        any: ["toothache", "swelling", "broken", "extraction", "gums"],
      },
      options: [
        {
          id: "trouble-breathing",
          label: "Trouble breathing, or noisy breathing",
        },
        {
          id: "spreading",
          label: "Swelling in the face or neck that is spreading or getting bigger",
          hint: "For example, swelling moving toward the eye, down the neck or under the chin",
        },
        { id: "trouble-swallowing", label: "Trouble swallowing, or drooling" },
        {
          id: "cant-open",
          label: "Can't open the mouth more than about the width of a finger",
        },
        { id: "face-swelling", label: "Swelling of the cheek or jaw that is not spreading" },
        { id: "fever", label: "Fever, chills, or feeling very unwell" },
        { id: "gum-bump", label: "A small bump or pimple on the gum" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "injury-type",
      prompt: "What happened? Choose all that apply.",
      kind: "multi",
      showIf: { q: "dental-concern", is: "injury" },
      options: [
        {
          id: "head",
          label: "Also hit the head, and passed out, threw up, or seems confused",
        },
        {
          id: "bite-off",
          label: "The teeth don't fit together the way they did, or the jaw is hard to move",
        },
        { id: "knocked-out", label: "A whole tooth was knocked out" },
        { id: "loose-moved", label: "A tooth is loose or pushed out of place" },
        { id: "broken", label: "A tooth is chipped or broken" },
        {
          id: "lip-cut",
          label: "A deep cut on the lip, tongue or inside the mouth that gapes open",
        },
        { id: "none", label: "Something else", exclusive: true },
      ],
    },
    {
      id: "tooth-type",
      prompt: "Was the knocked-out tooth a baby tooth or an adult tooth?",
      help: "Children usually start losing baby teeth around age 6. Adult teeth come in after.",
      kind: "single",
      showIf: { q: "injury-type", is: "knocked-out" },
      options: [
        { id: "adult", label: "An adult (permanent) tooth" },
        { id: "baby", label: "A baby tooth" },
        { id: "not-sure", label: "I'm not sure" },
      ],
    },
    {
      id: "post-extraction",
      prompt: "Since the tooth was pulled or the surgery, are any of these happening?",
      kind: "multi",
      showIf: { q: "dental-concern", is: "extraction" },
      options: [
        {
          id: "wont-stop",
          label: "Bleeding a lot, and it has not stopped after 30 minutes of firm pressure",
        },
        { id: "oozing", label: "Slow oozing that keeps coming back" },
        { id: "pain-worse", label: "Pain that is getting worse 2 or more days later" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "braces-issue",
      prompt: "Which fits best?",
      kind: "single",
      showIf: { q: "dental-concern", is: "braces" },
      options: [
        { id: "poking", label: "A wire or bracket is broken or poking the cheek or gums" },
        { id: "interested", label: "I'd like to learn about braces or clear aligners" },
        { id: "other", label: "A question or a regular adjustment" },
      ],
    },
    {
      id: "pain-level",
      prompt: "How bad is the pain right now?",
      kind: "single",
      display: "scale",
      showIf: {
        q: "dental-concern",
        any: ["toothache", "swelling", "injury", "broken", "extraction", "gums"],
      },
      options: [
        { id: "none", label: "No pain" },
        { id: "mild", label: "A little" },
        { id: "moderate", label: "Quite a bit" },
        { id: "severe", label: "Severe: hard to sleep, eat or think about anything else" },
      ],
    },
    {
      id: "duration",
      prompt: "How long has this been going on?",
      kind: "single",
      showIf: {
        q: "dental-concern",
        any: ["toothache", "gums", "sensitivity", "mouth-sore", "dentures"],
      },
      options: [
        { id: "under-week", label: "Less than a week" },
        { id: "1-2-weeks", label: "1 to 2 weeks" },
        { id: "over-2-weeks", label: "More than 2 weeks" },
      ],
    },
    {
      id: "dental-health-risks",
      prompt: "Do any of these apply?",
      kind: "multi",
      showIf: {
        q: "dental-concern",
        any: ["toothache", "swelling", "injury", "broken", "extraction", "gums"],
      },
      options: [
        {
          id: "weak-immune",
          label: "Diabetes, or a weak immune system (for example from cancer treatment)",
        },
        { id: "blood-thinner", label: "Takes a blood thinner" },
        { id: "pregnant", label: "Pregnant" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
  ],
  redFlags: [
    {
      id: "dental-airway",
      when: { q: "swelling-signs", is: "trouble-breathing" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Mouth or face swelling with trouble breathing needs emergency care right away. Call 911. Sit up and lean forward if that makes breathing easier.",
      clinicalLabel: "Oro-facial swelling with airway compromise",
    },
    {
      id: "dental-spreading-swelling",
      when: { q: "swelling-signs", any: ["spreading", "trouble-swallowing", "cant-open"] },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Swelling that is spreading, or swelling with trouble swallowing or opening the mouth, needs care in an emergency room today, not just a dental visit. Go now. Call 911 if breathing gets hard.",
      clinicalLabel: "Spreading facial/neck swelling, dysphagia or trismus",
    },
    {
      id: "dental-head-injury",
      when: { q: "injury-type", is: "head" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A hit to the head with passing out, throwing up or confusion needs emergency care first. The teeth can be checked after. Call 911 if the person is hard to wake or has a seizure.",
      clinicalLabel: "Head injury with LOC, vomiting or confusion",
    },
    {
      id: "dental-jaw-injury",
      when: { q: "injury-type", is: "bite-off" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "After a hit to the jaw, teeth that no longer fit together or a jaw that is hard to move need to be checked in an emergency room. Bring any broken tooth pieces with you.",
      clinicalLabel: "Jaw injury with malocclusion or restricted movement",
    },
    {
      id: "dental-extraction-bleeding",
      when: { q: "post-extraction", is: "wont-stop" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Bleeding that keeps going after 30 minutes of firm pressure needs care now. Keep biting firmly on clean, folded gauze on the way. Call your dentist or surgeon too. Call 911 if you feel faint.",
      clinicalLabel: "Uncontrolled post-extraction bleeding",
    },
    {
      id: "dental-knocked-out-adult",
      when: {
        allOf: [
          { q: "injury-type", is: "knocked-out" },
          { q: "tooth-type", is: "adult" },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "See a dentist right away: minutes matter",
      message:
        "Hold the tooth by the top, not the root. If dirty, rinse it quickly in milk or cold water. If you can, gently push it back into place and bite on a clean cloth. If not, keep it in cold milk. See a dentist now: within 30 minutes is best. If no dentist is open, go to the ER.",
      clinicalLabel: "Avulsed permanent tooth",
    },
    {
      id: "dental-knocked-out-unsure",
      when: {
        allOf: [
          { q: "injury-type", is: "knocked-out" },
          { q: "tooth-type", is: "not-sure" },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "See a dentist right away: minutes matter",
      message:
        "Hold the tooth by the top, not the root, and keep it in cold milk. Do not push it back in if it might be a baby tooth. Call or see a dentist now: within 30 minutes is best. If no dentist is open, go to the ER.",
      clinicalLabel: "Avulsed tooth, primary vs permanent unknown",
    },
    {
      id: "dental-knocked-out-baby",
      when: {
        allOf: [
          { q: "injury-type", is: "knocked-out" },
          { q: "tooth-type", is: "baby" },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "See a dentist today",
      message:
        "Do not put a baby tooth back in. Keep the tooth to show the dentist, and have the mouth checked today to make sure the adult tooth underneath is okay.",
      clinicalLabel: "Avulsed primary tooth",
    },
    {
      id: "dental-broken-severe-pain",
      when: {
        allOf: [
          { q: "pain-level", is: "severe" },
          {
            anyOf: [
              { q: "dental-concern", is: "broken" },
              { q: "injury-type", is: "broken" },
            ],
          },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "See a dentist today",
      message:
        "A broken tooth with severe pain should be seen today. Keep any pieces and bring them. If the face starts to swell or swallowing gets hard, go to the ER.",
      clinicalLabel: "Fractured tooth with severe pain",
    },
    {
      id: "dental-swelling-fever",
      when: { q: "swelling-signs", is: "fever" },
      level: "urgent",
      action: "urgent-care-today",
      title: "See a dentist today",
      message:
        "Mouth pain or swelling with a fever should be checked today. If no dentist can see you today, go to urgent care. If swelling spreads or swallowing or breathing gets hard, go to the ER.",
      clinicalLabel: "Dental pain or swelling with fever",
    },
    {
      id: "dental-lip-cut",
      when: { q: "injury-type", is: "lip-cut" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today for the cut",
      message:
        "A deep or gaping cut in or around the mouth may need stitches, which work best within hours. Press on it with a clean cloth. If bleeding won't stop after 10 minutes of firm pressure, go to the ER.",
      clinicalLabel: "Deep oral or lip laceration",
    },
  ],
  outcomes: [
    {
      id: "dental-today",
      specialty: "dental",
      urgency: "same-day",
      title: "See a dentist today",
      explanation:
        "Your answers point to a problem that a dentist should check today. Call your dentist and say it is urgent. Many offices keep same-day spots. If no dentist can see you today and things get worse, go to urgent care or the ER.",
      prepare: [
        "Bring any tooth or broken pieces, kept in milk.",
        "Note when the pain or swelling started.",
        "Bring a list of the medicines you take.",
      ],
    },
    {
      id: "dental-soon",
      specialty: "dental",
      urgency: "within-days",
      title: "See a dentist in the next few days",
      explanation:
        "This should be checked by a dentist soon, within a few days. Call your dentist and describe what is going on. If swelling starts, a fever starts, or the pain becomes severe, call again and ask to be seen the same day.",
      prepare: [
        "Note which tooth or area hurts, and what makes it worse.",
        "Bring a list of the medicines you take.",
      ],
    },
    {
      id: "dental-routine",
      specialty: "dental",
      urgency: "routine",
      title: "Book a routine dental visit",
      explanation:
        "This sounds like something a regular dental visit can take care of. Book an appointment with your dentist or a dental clinic. Most people should have a checkup and cleaning at least once a year.",
      prepare: ["Write down any questions you'd like to ask."],
    },
    {
      id: "mouth-sore",
      specialty: "dental",
      urgency: "routine",
      title: "Have a dentist check the sore or patch",
      explanation:
        "A dentist can look at sores, lumps and patches in the mouth. Many go away on their own within 2 weeks. If it lasts longer than 2 weeks, keeps coming back, or bleeds easily, book a visit soon.",
      prepare: ["Note when you first noticed it and whether it has changed."],
    },
    {
      id: "orthodontics",
      specialty: "dental",
      urgency: "routine",
      title: "See your orthodontist or dentist",
      explanation:
        "An orthodontist (a dentist who straightens teeth) or your regular dentist can help with braces and aligners. If a wire or bracket is poking you, call them for a repair visit.",
    },
    {
      id: "dental-cosmetic",
      specialty: "dental",
      urgency: "routine",
      title: "Talk with a dentist about how your teeth look",
      explanation:
        "A dentist can talk you through options for tooth color, shape and gaps that are safe for your teeth and gums. Book a routine visit and ask about cosmetic dentistry.",
    },
    {
      id: "cut-care",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today at urgent care",
      explanation:
        "A deep cut in or around the mouth should be checked today, because stitches work best when done within hours. Urgent care can check it. See a dentist afterward if any teeth were hit.",
      continueWith: "urgent-care",
    },
  ],
  routing: [
    {
      // A cut alone goes to urgent care; any tooth injury keeps the dentist first.
      when: {
        allOf: [
          { q: "injury-type", is: "lip-cut" },
          { not: { q: "injury-type", any: ["knocked-out", "loose-moved", "broken"] } },
        ],
      },
      outcome: "cut-care",
      reason: "Deep mouth or lip cut without a tooth injury.",
    },
    {
      when: {
        anyOf: [
          { q: "pain-level", is: "severe" },
          { q: "swelling-signs", any: ["face-swelling", "fever"] },
          { q: "post-extraction", is: "pain-worse" },
          { q: "dental-concern", is: "injury" },
        ],
      },
      outcome: "dental-today",
      urgencyAtLeast: "same-day",
      reason:
        "Severe pain, facial swelling, fever, a tooth injury or worsening pain after an extraction.",
    },
    {
      when: {
        allOf: [
          { q: "post-extraction", is: "oozing" },
          { q: "dental-health-risks", is: "blood-thinner" },
        ],
      },
      outcome: "dental-today",
      urgencyAtLeast: "same-day",
      reason: "Recurrent bleeding after an extraction while taking a blood thinner.",
    },
    {
      when: {
        allOf: [
          { q: "dental-health-risks", any: ["weak-immune", "pregnant"] },
          { q: "swelling-signs", any: ["gum-bump", "face-swelling"] },
        ],
      },
      outcome: "dental-today",
      urgencyAtLeast: "same-day",
      reason: "Dental swelling with diabetes, a weak immune system or pregnancy.",
    },
    {
      when: {
        anyOf: [
          { q: "pain-level", is: "moderate" },
          { q: "swelling-signs", is: "gum-bump" },
          { q: "post-extraction", is: "oozing" },
        ],
      },
      outcome: "dental-soon",
      urgencyAtLeast: "within-days",
      reason: "Moderate pain, a gum bump, or oozing after an extraction.",
    },
    {
      when: { q: "braces-issue", is: "poking" },
      urgencyAtLeast: "within-days",
      reason: "Broken or poking orthodontic wire or bracket.",
    },
    {
      when: {
        allOf: [
          { q: "dental-concern", any: ["gums", "dentures"] },
          { q: "duration", is: "over-2-weeks" },
        ],
      },
      outcome: "dental-soon",
      urgencyAtLeast: "within-days",
      reason: "Gum or denture problem lasting more than 2 weeks.",
    },
    {
      when: {
        allOf: [
          { q: "dental-concern", is: "mouth-sore" },
          { q: "duration", is: "over-2-weeks" },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Mouth sore or patch lasting more than 2 weeks.",
    },
  ],
  fallbackOutcome: "dental-routine",
});
