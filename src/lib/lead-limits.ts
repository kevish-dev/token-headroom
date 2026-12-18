import { isIP } from "node:net";

const windowMs = 10 * 60_000;

export function createLeadLimiter() {
  let window = -1;
  let total = 0;
  const clients = new Map<string, number>();

  return function allow(request: Request, now = Date.now()) {
    const current = Math.floor(now / windowMs);
    if (current !== window) {
      window = current;
      total = 0;
      clients.clear();
    }
    const ip = request.headers.get("x-real-ip")?.trim();
    const key = process.env.INTAKE_TRUST_PROXY === "true" && ip && isIP(ip) ? ip : "local";
    const count = clients.get(key) ?? 0;
    if (count >= 5 || total >= 30) return false;
    clients.set(key, count + 1);
    total++;
    return true;
  };
}

export const allowLead = createLeadLimiter();
