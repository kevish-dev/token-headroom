import { expect, it } from "vitest";
import { POST } from "./route";

const row = {
  id: "00000000-0000-4000-8000-000000000001",
  provider: "OpenAI", modelId: "gpt-6-luna", task: "chat", quality: "cheapest",
  monthlyRequests: 1, inputTokens: 1.2, outputTokens: 0, repeatedPrefix: 0, batchableShare: 0,
};

function request(body: string, type = "application/json") {
  return new Request("http://localhost/api/optimize", {
    method: "POST", body, headers: { "Content-Type": type },
  });
}

it("returns exact decimal strings and per-strategy totals", async () => {
  const res = await POST(request(JSON.stringify({ workloads: [row], options: { allowFullSwitch: false } })));
  expect(res.status).toBe(200);
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(await res.json()).toMatchObject({
    monthlyUsd: "1.2e-7", optimizedUsd: "1.2e-7",
    monthlySavings: "0", strategySavings: { committed: "2.4e-8" },
    withCommittedCapacity: { optimizedUsd: "9.6e-8", savingsPercent: "20" },
  });
});

it("distinguishes bad JSON, bad values, unsupported content and oversized bodies", async () => {
  expect((await POST(request("{"))).status).toBe(400);
  expect((await POST(request(JSON.stringify({ workloads: [row, row] })))).status).toBe(422);
  expect((await POST(request(JSON.stringify({ workloads: [{ ...row, inputTokens: "1" }] })))).status).toBe(422);
  expect((await POST(request("{}", "text/plain"))).status).toBe(415);
  expect((await POST(request(" ".repeat(16_385)))).status).toBe(413);
});
