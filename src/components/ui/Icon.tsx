/**
 * Lucide icons by name. Packs and specialties store a lucide icon name as a
 * string; this curated map keeps the bundle small (no `icons` barrel import).
 * Unknown names fall back to a stethoscope.
 */
import {
  Accessibility,
  Activity,
  ArrowRight,
  ArrowUpRight,
  Baby,
  BadgeCheck,
  Ban,
  Bone,
  BookOpen,
  Brain,
  Building2,
  Check,
  ChevronDown,
  CircleAlert,
  ClipboardList,
  Clock,
  Code,
  Command,
  Compass,
  Copy,
  Cpu,
  Database,
  Droplets,
  Ear,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  Filter,
  FlaskConical,
  Flower,
  Flower2,
  Gauge,
  Globe,
  Heart,
  HeartHandshake,
  HeartPulse,
  Info,
  KeyRound,
  Layers,
  Lock,
  Menu,
  MessageCircle,
  Monitor,
  Moon,
  MousePointerClick,
  Phone,
  Puzzle,
  Route,
  Scale,
  ScanFace,
  Search,
  Server,
  Shield,
  ShieldCheck,
  Siren,
  Smile,
  Soup,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  TriangleAlert,
  Users,
  Wind,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICONS = {
  Accessibility,
  Activity,
  ArrowRight,
  ArrowUpRight,
  Baby,
  BadgeCheck,
  Ban,
  Bone,
  BookOpen,
  Brain,
  Building2,
  Check,
  ChevronDown,
  CircleAlert,
  ClipboardList,
  Clock,
  Code,
  Command,
  Compass,
  Copy,
  Cpu,
  Database,
  Droplets,
  Ear,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  Filter,
  FlaskConical,
  Flower,
  Flower2,
  Gauge,
  Globe,
  Heart,
  HeartHandshake,
  HeartPulse,
  Info,
  KeyRound,
  Layers,
  Lock,
  Menu,
  MessageCircle,
  Monitor,
  Moon,
  MousePointerClick,
  Phone,
  Puzzle,
  Route,
  Scale,
  ScanFace,
  Search,
  Server,
  Shield,
  ShieldCheck,
  Siren,
  Smile,
  Soup,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  TriangleAlert,
  Users,
  Wind,
  X,
  Zap,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

function isIconName(name: string): name is IconName {
  return Object.hasOwn(ICONS, name);
}

/** Renders a lucide icon by name (decorative: always aria-hidden). */
export function Icon({
  name,
  size = 18,
  className,
  strokeWidth = 1.75,
}: {
  /** A curated name, or any pack/specialty lucide name (falls back to Stethoscope). */
  name: IconName | (string & Record<never, never>);
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  const Component = isIconName(name) ? ICONS[name] : Stethoscope;
  return <Component size={size} className={className} strokeWidth={strokeWidth} aria-hidden />;
}

/** GitHub mark (brand icons are not part of lucide). */
export function GitHubIcon({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}
