import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";
import { saveLead } from "@/lib/save-lead";
import { allowLead } from "@/lib/lead-limits";

vi.mock("@/lib/save-lead", () => ({ saveLead: vi.fn() }));
vi.mock("@/lib/lead-limits", () => ({ allowLead: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(allowLead).mockResolvedValue(true);
});

const payload = {
  email: " Reader@example.test ",
  reportId: "9b5e2c6f-7b4d-4f5e-8a6b-9d2e6f5b5cc1",
  company: "  Acme  ", role: "Engineer", spendBand: "100-999",
};
function request(body: unknown, site = "same-origin") {
  return new Request("http://localhost/api/report-interest", {
    method: "POST", headers: { "Content-Type": "application/json", "Sec-Fetch-Site": site },
    body: JSON.stringify(body),
  });
}

it("rejects invalid and cross-site input before storing a lead", async () => {
  expect((await POST(request({ ...payload, note: "anything else" }))).status).toBe(422);
  expect((await POST(request({ ...payload, email: "bad" }))).status).toBe(422);
  expect((await POST(request({ ...payload, company: "x".repeat(2200) }))).status).toBe(413);
  expect((await POST(request(payload, "cross-site"))).status).toBe(403);
  expect(saveLead).not.toHaveBeenCalled();
});

it("normalizes input and distinguishes delivery from a saved request awaiting email", async () => {
  vi.mocked(saveLead).mockResolvedValueOnce("pending").mockResolvedValueOnce("sent");
  expect((await POST(request(payload))).status).toBe(202);
  expect(saveLead).toHaveBeenCalledWith({ ...payload, email: "reader@example.test", company: "Acme" });
  expect(await (await POST(request(payload))).json()).toMatchObject({ delivery: "sent" });
});

it("handles unavailable storage, a missing report and throttling", async () => {
  vi.mocked(saveLead).mockResolvedValueOnce("missing").mockRejectedValueOnce(new Error("private details"));
  expect((await POST(request(payload))).status).toBe(404);
  const unavailable = await POST(request(payload));
  expect(unavailable.status).toBe(503);
  expect(await unavailable.text()).not.toContain("private details");
  vi.mocked(allowLead).mockResolvedValue(false);
  const limited = await POST(request(payload));
  expect(limited.status).toBe(429);
  expect(limited.headers.get("Retry-After")).toBe("600");
  expect(saveLead).toHaveBeenCalledTimes(2);
});

it("fails closed if the shared limiter is unavailable", async () => {
  vi.mocked(allowLead).mockRejectedValueOnce(new Error("database unavailable"));
  expect((await POST(request(payload))).status).toBe(503);
  expect(saveLead).not.toHaveBeenCalled();
});
