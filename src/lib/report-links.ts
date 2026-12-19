import type { ReportIdentity } from "./report-snapshot";

export function reportPath(identity: ReportIdentity) {
  return `/report/${identity.id}`;
}

export function publicOrigin() {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const origin = new URL(process.env.APP_ORIGIN || (domain ? `https://${domain}` : "http://localhost:3000"));
  if (!["http:", "https:"].includes(origin.protocol) || origin.username || origin.password ||
      origin.pathname !== "/" || origin.search || origin.hash) {
    throw new Error("APP_ORIGIN must be an HTTP(S) origin.");
  }
  return origin.origin;
}

export function socialLinks(url: string) {
  return {
    linkedIn: `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`,
    x: `https://twitter.com/intent/tweet?${new URLSearchParams({ url, text: "TokenHeadroom cost estimate" })}`,
  };
}
