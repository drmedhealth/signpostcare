/** Primary navigation, shared by the header, mobile menu, footer and command palette. */
export const PRIMARY_NAV = [
  { href: "/bots", label: "Bots" },
  { href: "/studio", label: "For clinics" },
  { href: "/safety", label: "Safety" },
  { href: "/developers", label: "Developers" },
] as const;

export const LEGAL_NAV = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
] as const;

export const SUPPORT_NAV = { href: "/support", label: "Support the project" } as const;
