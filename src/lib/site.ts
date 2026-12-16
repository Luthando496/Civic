/** Site-wide text and navigation. Edit links here, not in the header. */
export const SITE = {
  name: "CivicPulse",
  tagline: "A community service-issue register · Not a government or municipal website",
  description:
    "Report and track community infrastructure and service delivery problems.",
  disclaimer:
    "CivicPulse is an independent community platform and is not affiliated with any municipality or government department. Confirmations are community evidence, not official verification.",
};

export const NAV_LINKS = [
  { href: "/reports", label: "Reports" },
  { href: "/map", label: "Map" },
  { href: "/dashboard", label: "My reports" },
  { href: "/guidelines", label: "Guidelines" },
] as const;

export const CTA_LINK = { href: "/report/new", label: "Report an issue" } as const;
export const LOGIN_LINK = { href: "/login", label: "Log in" } as const;

export const FOOTER_LINKS = [
  { href: "/privacy", label: "Privacy notice" },
  { href: "/guidelines", label: "Reporting guidelines" },
] as const;
