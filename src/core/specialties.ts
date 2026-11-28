import type { SpecialtyId } from "./schema";

export interface SpecialtyMeta {
  id: SpecialtyId;
  /** Patient-facing name. */
  name: string;
  /** Lucide icon name. */
  icon: string;
  /** Hex hue used for the specialty in 3D and UI. */
  color: string;
}

export const SPECIALTIES: Record<SpecialtyId, SpecialtyMeta> = {
  "primary-care": {
    id: "primary-care",
    name: "Primary care",
    icon: "Stethoscope",
    color: "#38bdf8",
  },
  dermatology: {
    id: "dermatology",
    name: "Dermatology (skin)",
    icon: "ScanFace",
    color: "#f472b6",
  },
  "weight-management": {
    id: "weight-management",
    name: "Weight management",
    icon: "Scale",
    color: "#a3e635",
  },
  orthopedics: {
    id: "orthopedics",
    name: "Orthopedics (bones & joints)",
    icon: "Bone",
    color: "#fbbf24",
  },
  cardiology: {
    id: "cardiology",
    name: "Cardiology (heart)",
    icon: "HeartPulse",
    color: "#fb7185",
  },
  gastroenterology: {
    id: "gastroenterology",
    name: "Gastroenterology (digestion)",
    icon: "Soup",
    color: "#fb923c",
  },
  neurology: {
    id: "neurology",
    name: "Neurology (brain & nerves)",
    icon: "Brain",
    color: "#c084fc",
  },
  ent: { id: "ent", name: "Ear, nose & throat", icon: "Ear", color: "#2dd4bf" },
  ophthalmology: { id: "ophthalmology", name: "Eye care", icon: "Eye", color: "#60a5fa" },
  dental: { id: "dental", name: "Dental", icon: "Smile", color: "#e2e8f0" },
  urology: { id: "urology", name: "Urology", icon: "Droplets", color: "#22d3ee" },
  obgyn: { id: "obgyn", name: "Women's health (OB/GYN)", icon: "Flower2", color: "#f0abfc" },
  "mental-health": {
    id: "mental-health",
    name: "Mental health",
    icon: "HeartHandshake",
    color: "#818cf8",
  },
  pediatrics: { id: "pediatrics", name: "Pediatrics", icon: "Baby", color: "#fde047" },
  pulmonology: { id: "pulmonology", name: "Lungs & breathing", icon: "Wind", color: "#7dd3fc" },
  endocrinology: {
    id: "endocrinology",
    name: "Hormones & diabetes",
    icon: "Activity",
    color: "#4ade80",
  },
  allergy: { id: "allergy", name: "Allergy", icon: "Flower", color: "#facc15" },
  "sleep-medicine": {
    id: "sleep-medicine",
    name: "Sleep medicine",
    icon: "Moon",
    color: "#a5b4fc",
  },
  "urgent-care": { id: "urgent-care", name: "Urgent care", icon: "Clock", color: "#f59e0b" },
  emergency: { id: "emergency", name: "Emergency", icon: "Siren", color: "#ef4444" },
};

export const URGENCY_COPY = {
  emergency: { label: "Emergency now", short: "Now" },
  "same-day": { label: "Today", short: "Today" },
  "within-days": { label: "Within a few days", short: "Few days" },
  routine: { label: "Routine appointment", short: "Routine" },
} as const;
