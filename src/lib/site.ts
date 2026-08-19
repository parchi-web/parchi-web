function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");

  const productionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (productionUrl) return `https://${productionUrl.replace(/\/$/, "")}`;

  const deploymentUrl = process.env.VERCEL_URL?.trim();
  if (deploymentUrl) return `https://${deploymentUrl.replace(/\/$/, "")}`;

  return "http://localhost:3000";
}

export const siteUrl = resolveSiteUrl();

export const siteName = "Parchi";

export const tagline =
  "Photograph the folder you are already carrying. Parchi files every report, prescription and bill, then answers questions with the page it read attached.";

export const shortTagline = "Ten years of hospital paper, one search box.";

export const brand = {
  ink: "#16131f",
  drape: "#c3d3c9",
  paper: "#fcfbf8",
  marker: "#cdf525",
  flag: "#a93520",
} as const;
