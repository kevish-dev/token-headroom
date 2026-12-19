import { isIP } from "node:net";

export function requestClient(request: Request) {
  const header = process.env.VERCEL === "1" ? "x-vercel-forwarded-for"
    : process.env.INTAKE_TRUST_PROXY === "true" ? "x-real-ip" : null;
  const ip = header && request.headers.get(header)?.trim();
  return ip && isIP(ip) ? ip : "local";
}
