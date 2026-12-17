import { afterEach, expect, it, vi } from "vitest";
import { POST } from "./route";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function request(payload: unknown) {
  return new Request("http://localhost/api/report-interest", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
}

it("passes validated contact intent to the configured destination", async () => {
  vi.stubEnv("REPORT_INTEREST_WEBHOOK_URL", "https://crm.example.test/intake");
  vi.stubEnv("REPORT_INTEREST_WEBHOOK_TOKEN", "sample-token");
  const send = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", send);
  const payload = { email: "reader@example.test", intent: "price-alert" };
  expect((await POST(request(payload))).status).toBe(200);
  expect(send).toHaveBeenCalledWith(new URL("https://crm.example.test/intake"), expect.objectContaining({
    body: JSON.stringify(payload), headers: expect.objectContaining({ Authorization: "Bearer sample-token" }),
  }));
  expect((await POST(request({ ...payload, report: {} }))).status).toBe(422);
  expect(send).toHaveBeenCalledOnce();
});

it("reports missing configuration and failed delivery", async () => {
  const payload = { email: "reader@example.test", intent: "email" };
  vi.stubEnv("REPORT_INTEREST_WEBHOOK_URL", "");
  expect((await POST(request(payload))).status).toBe(503);
  vi.stubEnv("REPORT_INTEREST_WEBHOOK_URL", "https://crm.example.test/intake");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
  expect((await POST(request(payload))).status).toBe(502);
});
