import { afterEach, expect, it, vi } from "vitest";
import { createLeadLimiter } from "./lead-limits";

const request = (ip: string) => new Request("http://localhost", { headers: { "X-Real-IP": ip } });
afterEach(() => vi.unstubAllEnvs());

it("limits each trusted IP and resets on the next window", () => {
  vi.stubEnv("INTAKE_TRUST_PROXY", "true");
  const allow = createLeadLimiter();
  for (let i = 0; i < 5; i++) expect(allow(request("192.0.2.2"), 0)).toBe(true);
  expect(allow(request("192.0.2.2"), 0)).toBe(false);
  expect(allow(request("192.0.2.3"), 0)).toBe(true);
  expect(allow(request("192.0.2.2"), 600_000)).toBe(true);
});

it("does not trust forwarded IPs on a standalone server", () => {
  vi.stubEnv("INTAKE_TRUST_PROXY", "false");
  const allow = createLeadLimiter();
  for (let i = 1; i <= 5; i++) expect(allow(request(`192.0.2.${i}`), 0)).toBe(true);
  expect(allow(request("192.0.2.6"), 0)).toBe(false);
});

it("caps aggregate sends even when the client IP changes", () => {
  vi.stubEnv("INTAKE_TRUST_PROXY", "true");
  const allow = createLeadLimiter();
  for (let i = 1; i <= 30; i++) expect(allow(request(`192.0.2.${i}`), 0)).toBe(true);
  expect(allow(request("192.0.2.31"), 0)).toBe(false);
});
