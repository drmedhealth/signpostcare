/**
 * Mental health care navigation. Self-harm and harm to others right now are
 * already caught by the universal screen (988 / 911). This pack adds a gentle
 * past-2-weeks question about thoughts that life isn't worth living (C-SSRS
 * style: passive thoughts vs. a plan or intent), same-day signs (new unusual
 * experiences with fear or no sleep, not eating, unable to care for self) and
 * alcohol or drug withdrawal (ER). PHQ-2 and GAD-2 style frequency items only
 * steer routing; a score is never shown to the person or used as a label.
 */
import type { Condition, Pack, RedFlag, RoutingRule } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

const FREQUENCY_OPTIONS = [
  { id: "not-at-all", label: "Not at all" },
  { id: "several-days", label: "Several days", score: { "mh-therapy": 1 } },
  { id: "more-than-half", label: "More than half the days", score: { "mh-therapy": 1 } },
  { id: "nearly-every-day", label: "Nearly every day", score: { "mh-therapy": 1 } },
];

const AT_LEAST_HALF = ["more-than-half", "nearly-every-day"];
const ANY_DAYS = ["several-days", ...AT_LEAST_HALF];

/**
 * True when two 0-3 frequency items add up to 3 or more (the usual PHQ-2 /
 * GAD-2 cut-off): either item "nearly every day", or one item at least "more
 * than half the days" with the other at least "several days".
 */
const pairAtLeast3 = (a: string, b: string): Condition => ({
  anyOf: [
    { q: a, is: "nearly-every-day" },
    { q: b, is: "nearly-every-day" },
    {
      allOf: [
        { q: a, any: AT_LEAST_HALF },
        { q: b, any: ANY_DAYS },
      ],
    },
    {
      allOf: [
        { q: b, any: AT_LEAST_HALF },
        { q: a, any: ANY_DAYS },
      ],
    },
  ],
});

const MH_FLAGS: RedFlag[] = [
  // Withdrawal first: with a plan as well, the ER handles both.
  {
    id: "mh-withdrawal",
    when: { q: "mh-recent", is: "withdrawal" },
    level: "emergency",
    action: "go-to-er",
    title: "Go to the emergency room now",
    message:
      "Shaking, sweating, confusion or seeing things after cutting down on alcohol or drugs can become dangerous quickly. Go to the nearest emergency room now. Do not drive yourself. If someone has a seizure or is hard to wake, call 911.",
    clinicalLabel: "Possible alcohol/substance withdrawal (tremor, diaphoresis, confusion)",
  },
  {
    id: "mh-suicide-plan",
    when: { q: "mh-life-thoughts", is: "plan" },
    level: "emergency",
    action: "call-988",
    title: "Thank you for telling us. Please reach out now.",
    message:
      "You don't have to carry this alone. Call or text 988 now to talk with someone, any time, day or night. If you are in immediate danger or have already hurt yourself, call 911. If you can, stay with someone you trust and move away from anything you could use to hurt yourself.",
    clinicalLabel: "Suicidal ideation with plan or intent (past 2 weeks)",
  },
  {
    id: "mh-recent-attempt",
    when: { q: "mh-life-thoughts", is: "attempt" },
    level: "emergency",
    action: "call-988",
    title: "Thank you for telling us. Please reach out now.",
    message:
      "You deserve care and support today. Call or text 988 now to talk with someone. Please also get checked today at an emergency room or crisis center. If you are hurt, took something, or are in danger right now, call 911.",
    clinicalLabel: "Self-harm or suicide attempt in the past 2 weeks",
  },
  {
    id: "mh-passive-thoughts",
    when: { q: "mh-life-thoughts", any: ["passive", "prefer-not"] },
    level: "urgent",
    action: "call-988",
    title: "Support is available today",
    message:
      "Thank you for sharing this. Many people have these thoughts, and talking with someone helps. Please contact a mental health clinician today. You can call or text 988 any time to talk with someone. If the thoughts get stronger or you start to make a plan, call 988 or 911 right away.",
    clinicalLabel: "Passive death wish (past 2 weeks), or declined to answer",
  },
  {
    id: "mh-unusual-experiences",
    when: {
      anyOf: [
        { q: "mh-recent", all: ["voices", "fear"] },
        { q: "mh-recent", all: ["voices", "no-sleep"] },
        { q: "mh-recent", all: ["fear", "no-sleep"] },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Get mental health care today",
    message:
      "These experiences can feel scary, and you deserve support today. Please contact a mental health clinician or crisis service today. You can call or text 988 any time. If you feel unsafe, call 911.",
    clinicalLabel:
      "Perceptual disturbance with fear, or reduced need for sleep with fear/perceptual change",
  },
  {
    id: "mh-basic-needs",
    when: {
      anyOf: [
        { q: "mh-recent", any: ["not-eating", "self-care"] },
        { q: "mh-impact", is: "cant-manage" },
      ],
    },
    level: "urgent",
    action: "urgent-care-today",
    title: "Get support today",
    message:
      "When it is hard to eat, drink or take care of yourself, it is time for extra support. Please contact a mental health clinician or crisis service today, or ask someone you trust to help you get there. You can call or text 988 any time.",
    clinicalLabel: "Not eating/drinking or unable to care for self",
  },
  {
    id: "mh-eating-physical",
    when: { q: "mh-eating-detail", is: "dizzy-faint" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Be checked today",
    message:
      "Feeling dizzy or faint, or a heartbeat that feels too fast or too slow, should be checked today in person. If you faint or get chest pain, call 911.",
    clinicalLabel: "Eating concern with presyncope or palpitations",
  },
  {
    id: "mh-home-safety",
    when: { q: "mh-home-safety", is: "yes" },
    level: "urgent",
    action: "urgent-care-today",
    title: "Your safety matters",
    message:
      "Thank you for telling us. You deserve to be safe. If you are in danger now, call 911. You can call the National Domestic Violence Hotline at 1-800-799-7233 any time to talk privately. A clinician can also help you make a safety plan.",
    clinicalLabel: "Reports being hurt, threatened or controlled by someone close",
  },
];

/**
 * Every urgent flag also forces the same-day outcome, so the outcome the
 * person sees ("today") always matches the raised urgency.
 */
const SAME_DAY_ROUTE: RoutingRule = {
  when: { anyOf: MH_FLAGS.filter((f) => f.level === "urgent").map((f) => f.when) },
  outcome: "mh-today",
  reason: "A same-day warning sign was reported.",
};

export const mentalHealthPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "mental-health",
  version: "1.0.0",
  title: "Mental health",
  specialty: "mental-health",
  tagline:
    "Mood, worry, stress, sleep or substance use: find support that fits, and how soon to reach out.",
  audience: "adult",
  icon: SPECIALTIES["mental-health"].icon,
  accent: SPECIALTIES["mental-health"].color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      { title: "988 Suicide & Crisis Lifeline", url: "https://988lifeline.org" },
      {
        title: "NIMH: Warning signs of suicide; Ask Suicide-Screening Questions (ASQ) toolkit",
        url: "https://www.nimh.nih.gov",
      },
      { title: "Columbia Suicide Severity Rating Scale (C-SSRS) screener" },
      {
        title:
          "Kroenke K, Spitzer RL, Williams JB. The Patient Health Questionnaire-2. Med Care. 2003",
      },
      {
        title: "Kroenke K, et al. Anxiety disorders in primary care (GAD-2). Ann Intern Med. 2007",
      },
      { title: "SAMHSA National Helpline: 1-800-662-4357" },
    ],
  },
  questions: [
    {
      id: "mh-life-thoughts",
      prompt:
        "In the past 2 weeks, have you had thoughts that life isn't worth living, or that you'd be better off dead?",
      help: "We ask everyone this. There is no wrong answer, and your answer helps us find the right support.",
      kind: "single",
      options: [
        { id: "no", label: "No" },
        {
          id: "passive",
          label: "Yes, but I don't have a plan and don't intend to act on them",
        },
        {
          id: "plan",
          label: "Yes, and I have thought about how, or I might act on them",
        },
        {
          id: "attempt",
          label: "I hurt myself on purpose or tried to end my life in the past 2 weeks",
        },
        { id: "prefer-not", label: "I'd rather not say" },
      ],
    },
    {
      id: "mh-recent",
      prompt: "In the past few days, has any of this been happening?",
      help: "Choose all that apply.",
      kind: "multi",
      options: [
        {
          id: "withdrawal",
          label:
            "Shaking, sweating, confusion or seeing things after cutting down on alcohol or drugs",
        },
        { id: "voices", label: "Hearing or seeing things that other people don't" },
        { id: "fear", label: "Feeling very afraid, or that someone is out to hurt you" },
        {
          id: "no-sleep",
          label: "Going 2 or more nights with little or no sleep, without feeling tired",
        },
        { id: "not-eating", label: "Not eating or drinking for a day or more" },
        {
          id: "self-care",
          label: "Not able to take care of basic needs, like washing, eating or staying safe",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "mh-reason",
      prompt: "What would you most like help with?",
      help: "Pick the one that fits best. You can talk about more at your visit.",
      kind: "single",
      display: "cards",
      options: [
        { id: "low-mood", label: "Feeling down, sad or empty", score: { "mh-therapy": 3 } },
        {
          id: "worry",
          label: "Worry, panic, or feeling on edge",
          score: { "mh-therapy": 3 },
        },
        {
          id: "stress",
          label: "Stress, grief or a big life change",
          score: { "mh-therapy": 3 },
        },
        {
          id: "trauma",
          label: "Upsetting memories of something that happened",
          score: { "mh-therapy": 3 },
        },
        { id: "sleep", label: "Trouble sleeping", score: { "mh-sleep": 4 } },
        {
          id: "substance",
          label: "Alcohol, drugs or another substance",
          score: { "mh-substance": 5 },
        },
        {
          id: "eating",
          label: "Eating, food or body image",
          score: { "mh-counselor": 4 },
        },
        {
          id: "focus",
          label: "Focus, attention or memory",
          score: { "mh-primary-care": 3 },
        },
        {
          id: "mood-swings",
          label: "Big mood swings, or times of very high energy",
          score: { "mh-counselor": 4 },
        },
        {
          id: "unusual",
          label: "Hearing or seeing things, or strong fears about others",
          score: { "mh-counselor": 5 },
        },
        {
          id: "relationships",
          label: "Relationships, family, school or work",
          score: { "mh-therapy": 3 },
        },
        {
          id: "follow-up",
          label: "Continuing care I already get",
          score: { "mh-therapy": 3 },
        },
        { id: "other", label: "Something else", score: { "mh-primary-care": 1 } },
      ],
    },
    {
      id: "mh-phq-interest",
      prompt:
        "Over the last 2 weeks, how often have you had little interest or pleasure in doing things?",
      kind: "single",
      display: "scale",
      options: FREQUENCY_OPTIONS,
    },
    {
      id: "mh-phq-down",
      prompt: "Over the last 2 weeks, how often have you felt down, depressed or hopeless?",
      kind: "single",
      display: "scale",
      options: FREQUENCY_OPTIONS,
    },
    {
      id: "mh-gad-nervous",
      prompt: "Over the last 2 weeks, how often have you felt nervous, anxious or on edge?",
      kind: "single",
      display: "scale",
      options: FREQUENCY_OPTIONS,
    },
    {
      id: "mh-gad-worry",
      prompt:
        "Over the last 2 weeks, how often have you not been able to stop or control worrying?",
      kind: "single",
      display: "scale",
      options: FREQUENCY_OPTIONS,
    },
    {
      id: "mh-substance-detail",
      prompt: "Do any of these apply to you?",
      help: "Choose all that apply. This stays private and is only used to point you to the right care.",
      kind: "multi",
      showIf: { q: "mh-reason", is: "substance" },
      options: [
        { id: "daily-alcohol", label: "Drinking alcohol every day or almost every day" },
        { id: "want-to-stop", label: "I want to cut down or stop" },
        {
          id: "pills-street",
          label: "Using pain pills not as prescribed, or street drugs",
        },
        { id: "overdose-before", label: "I have overdosed before, or come close" },
        { id: "needles", label: "Using needles to take drugs" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "mh-eating-detail",
      prompt: "Do any of these apply to you?",
      help: "Choose all that apply.",
      kind: "multi",
      showIf: { q: "mh-reason", is: "eating" },
      options: [
        {
          id: "dizzy-faint",
          label: "Feeling dizzy or faint, or a heartbeat that feels too fast or too slow",
        },
        { id: "fast-weight-loss", label: "Losing a lot of weight quickly" },
        { id: "throwing-up", label: "Making yourself throw up, or using pills to lose weight" },
        { id: "restricting", label: "Eating very little, or skipping meals on purpose" },
        { id: "binge", label: "Eating large amounts and feeling out of control" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "mh-impact",
      prompt: "How much are these feelings getting in the way of daily life?",
      help: "Like work, school, family, or looking after yourself.",
      kind: "single",
      options: [
        { id: "little", label: "A little" },
        { id: "some", label: "Some, but I'm managing" },
        { id: "a-lot", label: "A lot: it is hard to get through the day" },
        { id: "cant-manage", label: "I can't manage day to day right now" },
      ],
    },
    {
      id: "mh-home-safety",
      prompt: "Is someone you live with or are close to hurting, threatening or controlling you?",
      help: "You can choose “I'd rather not say”.",
      kind: "single",
      options: [
        { id: "no", label: "No" },
        { id: "yes", label: "Yes" },
        { id: "prefer-not", label: "I'd rather not say" },
      ],
    },
    {
      id: "mh-preference",
      prompt: "What kind of support sounds best to you right now?",
      kind: "single",
      options: [
        {
          id: "talk",
          label: "Talking with a counselor or therapist",
          score: { "mh-therapy": 2 },
        },
        {
          id: "primary-care",
          label: "Starting with my regular doctor or nurse",
          score: { "mh-primary-care": 4 },
        },
        { id: "not-sure", label: "I'm not sure yet" },
      ],
    },
  ],
  redFlags: MH_FLAGS,
  outcomes: [
    {
      id: "mh-today",
      specialty: "mental-health",
      urgency: "same-day",
      title: "Get mental health support today",
      explanation:
        "Thank you for sharing what's going on. Your answers suggest you should talk with someone today. Call your mental health or primary care clinic for a same-day visit, or go to a walk-in crisis center. You can call or text 988 any time, day or night.",
      prepare: [
        "If you can, ask someone you trust to come with you.",
        "Bring a list of any medicines you take.",
      ],
    },
    {
      id: "mh-counselor",
      specialty: "mental-health",
      urgency: "within-days",
      title: "See a counselor or therapist within a few days",
      explanation:
        "Thank you for sharing this. Your answers suggest it would help to talk with a mental health clinician soon. If you can't get a visit quickly, your primary care clinician can also help. You can call or text 988 any time if things get harder.",
      prepare: [
        "Write down what has been hardest lately and when it started.",
        "Note anything that has helped, even a little.",
        "Bring a list of any medicines you take.",
      ],
    },
    {
      id: "mh-substance",
      specialty: "mental-health",
      urgency: "within-days",
      title: "Talk with a substance use care team within a few days",
      explanation:
        "Reaching out is a strong step. A primary care clinician or substance use program can help you make a plan that fits you. If you drink every day, stopping all at once can be unsafe, so talk with a clinician first. The free SAMHSA Helpline (1-800-662-4357) can help you find care any time.",
      prepare: ["Note what you use, how often, and when you last used, if you're comfortable."],
    },
    {
      id: "mh-therapy",
      specialty: "mental-health",
      urgency: "routine",
      title: "Book a visit with a counselor or therapist",
      explanation:
        "Your answers fit a regular visit with a counselor, therapist or other mental health clinician. Talking with someone can really help. If things get harder before your visit, you can call or text 988 any time.",
      prepare: [
        "Write down what you'd like to work on.",
        "Check what your insurance covers, if any.",
      ],
    },
    {
      id: "mh-primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "Start with your primary care clinician",
      explanation:
        "A primary care clinician is a good first stop. They can check your overall health, talk through how you're feeling, and connect you with mental health care if it would help.",
      prepare: ["Write down what you've noticed and how long it has been going on."],
    },
    {
      id: "mh-sleep",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician about sleep",
      explanation:
        "Primary care can look at what may be affecting your sleep, including stress and mood, and refer you to sleep or mental health care if needed.",
      prepare: ["Keep a sleep diary for 1 to 2 weeks: bedtime, wake time and how rested you feel."],
      continueWith: "sleep-medicine",
    },
  ],
  routing: [
    SAME_DAY_ROUTE,
    {
      when: { q: "mh-reason", is: "substance" },
      outcome: "mh-substance",
      reason: "Substance use concern.",
    },
    {
      when: {
        anyOf: [
          pairAtLeast3("mh-phq-interest", "mh-phq-down"),
          pairAtLeast3("mh-gad-nervous", "mh-gad-worry"),
          { q: "mh-impact", is: "a-lot" },
          { q: "mh-recent", any: ["voices", "fear", "no-sleep"] },
        ],
      },
      outcome: "mh-counselor",
      urgencyAtLeast: "within-days",
      reason:
        "Frequent low mood, loss of interest or worry (PHQ-2/GAD-2 style items ≥3), high daily impact, or new unusual experiences.",
    },
    {
      when: { q: "mh-substance-detail", any: ["overdose-before", "needles"] },
      urgencyAtLeast: "within-days",
      reason: "Past overdose or injection drug use.",
    },
  ],
  fallbackOutcome: "mh-primary-care",
});
