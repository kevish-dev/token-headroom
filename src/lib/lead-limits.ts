import { requestClient } from "./request-client";
import { allowSharedLead } from "./shared-limits";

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
    const key = requestClient(request);
    const count = clients.get(key) ?? 0;
    if (count >= 5 || total >= 30) return false;
    clients.set(key, count + 1);
    total++;
    return true;
  };
}

const allowLocalLead = createLeadLimiter();

export async function allowLead(request: Request) {
  return process.env.VERCEL === "1" ? allowSharedLead(requestClient(request)) : allowLocalLead(request);
}
