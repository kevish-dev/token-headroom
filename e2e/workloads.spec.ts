import { expect, test, type Page } from "@playwright/test";
import { optimizeWorkloads } from "../src/lib/optimizer";
import { workloadsSchema } from "../src/lib/workloads";

test.beforeEach(async ({ page }) => {
  // Browser rendering uses a real quote with a synthetic saved ID. Database
  // persistence is exercised separately against a disposable PostgreSQL instance.
  await page.route("**/api/optimize", async (route) => {
    const workloads = workloadsSchema.parse(route.request().postDataJSON().workloads);
    await route.fulfill({ status: 201, body: JSON.stringify({
      ...optimizeWorkloads(workloads),
      reportIdentity: { id: crypto.randomUUID(), registryVersion: "sha256:" + "0".repeat(64), createdAt: new Date().toISOString() },
    }), contentType: "application/json" });
  });
});

const workload = (page: Page, number: number) =>
  page.getByRole("group", { name: `Workload ${number}`, exact: true });
const calculate = (page: Page) => page.getByRole("button", { name: /Calculate spend/ }).click();
const report = (page: Page) => page.getByRole("complementary");

async function extract(page: Page, status: number, json: object) {
  const description = "GPT-6.2 Sol for 40k chats a month, 1500 input and 500 output tokens.";
  await page.route("**/api/workload/extract", async (route) => {
    expect(route.request().method()).toBe("POST");
    expect(route.request().postDataJSON()).toEqual({ description });
    await route.fulfill({ status, json });
  });
  await page.getByText("Describe with AI", { exact: true }).click();
  await page.locator("#intake-description").fill(description);
  await page.getByRole("button", { name: /Extract workloads/ }).click();
}

test("mobile edits invalidate estimates and independent copies survive a reload", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: /Load example/ }).click();
  await calculate(page);
  await expect(report(page)).toContainText("$560.00");
  const first = workload(page, 1);
  const second = workload(page, 2);
  await first.getByLabel("Requests per month").fill("30000");
  await expect(report(page)).not.toContainText("Current monthly spend");
  await second.getByRole("button", { name: /Delete workload 2/ }).click();
  await expect(second).toHaveCount(0);
  await first.getByRole("button", { name: /Duplicate workload 1/ }).click();
  await expect(second.getByLabel("Requests per month")).toHaveValue("30000");
  await second.getByLabel("Requests per month").fill("5000");
  await page.reload();
  await expect(first.getByLabel("Requests per month")).toHaveValue("30000");
  await expect(second.getByLabel("Requests per month")).toHaveValue("5000");
  await page.getByRole("button", { name: /Add workload/ }).click();
  const third = workload(page, 3);
  await third.getByLabel("Provider").selectOption({ label: "Groq" });
  await third.getByLabel("Current model").selectOption("groq-gpt-oss-20b");
  await third.getByLabel("Provider").selectOption({ label: "OpenAI" });
  await expect(third.getByLabel("Current model")).toHaveValue("");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("extracted drafts keep unknowns blank and require explicit review after reload", async ({ page }) => {
  await page.goto("/");
  await extract(page, 200, {
    workloads: [{
      provider: "OpenAI", modelId: "gpt-6.2-sol", monthlyRequests: 40000, inputTokens: 1500,
      outputTokens: 500, task: "chat", quality: "adequate", repeatedPrefix: null,
      batchableShare: 0, inferredFields: ["monthlyRequests"],
    }],
  });
  const row = workload(page, 1);
  const inferred = row.getByText("Inferred", { exact: true });
  await expect(inferred).toBeVisible();
  await expect(row.getByLabel("Repeated input prefix")).toHaveValue("");
  await expect(row.getByLabel("Requests that can wait 24h")).toHaveValue("0");
  await row.getByLabel("Requests per month").fill("50000");
  await expect(inferred).toHaveCount(0);
  await row.getByLabel("Repeated input prefix").fill("0");
  await page.reload();
  const review = page.getByRole("checkbox", { name: /I reviewed/ });
  await expect(review).not.toBeChecked();
  await calculate(page);
  await expect(report(page)).not.toContainText("Current monthly spend");
  await review.check();
  await calculate(page);
  await expect(report(page)).toContainText("$400.00");
});

test("extraction failure leaves the manual worksheet usable", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Load example/ }).click();
  const message = "Extraction unavailable. Continue manually.";
  await extract(page, 503, { message });
  await expect(page.getByText(message, { exact: true })).toBeVisible();
  await calculate(page);
  await expect(report(page)).toContainText("$560.00");
});

test("a late two-row extraction preserves manual edits and each copy requires review", async ({ page }) => {
  await page.goto("/");
  const pending = Promise.withResolvers<void>();
  const line = {
    provider: "OpenAI", modelId: "gpt-6.2-sol", monthlyRequests: 40000, inputTokens: 1500,
    outputTokens: 500, task: "chat", quality: "adequate", repeatedPrefix: 0, batchableShare: 0,
    inferredFields: [],
  };
  await page.route("**/api/workload/extract", async (route) => {
    await pending.promise;
    await route.fulfill({ json: { workloads: [
      line, { ...line, provider: "Groq", modelId: "groq-gpt-oss-20b" },
    ] } });
  });
  await page.getByText("Describe with AI", { exact: true }).click();
  await page.locator("#intake-description").fill("Two chat workloads");
  await page.getByRole("button", { name: /Extract workloads/ }).click();
  const first = workload(page, 1);
  const second = workload(page, 2);
  const third = workload(page, 3);
  await first.getByLabel("Requests per month").fill("42");
  pending.resolve();
  await expect(third.getByLabel("Current model")).toHaveValue("groq-gpt-oss-20b");
  await expect(first.getByLabel("Requests per month")).toHaveValue("42");
  await expect(first.getByRole("checkbox")).toHaveCount(0);
  await second.getByRole("checkbox").check();
  await second.getByLabel("Average input tokens").fill("1000");
  await expect(second.getByRole("checkbox")).not.toBeChecked();
  await second.getByRole("checkbox").check();
  await second.getByRole("button", { name: /Duplicate/ }).click();
  await expect(third.getByRole("checkbox")).not.toBeChecked();
  await expect(third.getByLabel("Current model")).toHaveValue("gpt-6.2-sol");
  await expect(workload(page, 4).getByLabel("Current model")).toHaveValue("groq-gpt-oss-20b");
  await first.getByRole("button", { name: /Delete/ }).click();
  await expect(first.getByRole("checkbox")).toBeChecked();
  await expect(second.getByRole("checkbox")).not.toBeChecked();
  await second.getByRole("checkbox").check();
  await third.getByRole("checkbox").check();
  await calculate(page);
  await expect(report(page)).toContainText("Current monthly spend");
});

test("manual entry works against the real disabled route, including deleting the last row", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Describe with AI", { exact: true }).click();
  await page.locator("#intake-description").fill("1,000 support requests");
  await page.getByRole("button", { name: /Extract workloads/ }).click();
  await expect(page.getByRole("status")).toContainText("manually");
  const row = workload(page, 1);
  await row.getByLabel("Provider").selectOption("OpenAI");
  await row.getByLabel("Current model").selectOption("gpt-6.2-sol");
  await row.getByLabel("Requests per month").fill("40000");
  await row.getByLabel("Average input tokens").fill("1500");
  await row.getByLabel("Average output tokens").fill("500");
  await row.getByLabel("Repeated input prefix").fill("101");
  await calculate(page);
  await expect(row.getByText(/Enter a percentage/)).toBeVisible();
  await row.getByLabel("Repeated input prefix").fill("0");
  await calculate(page);
  await expect(report(page)).toContainText("$320.00");
  await row.getByRole("button", { name: /Delete/ }).click();
  await expect(row.getByLabel("Provider")).toHaveValue("");
  await expect(page.getByRole("button", { name: /Load example/ })).toBeVisible();
  await expect(report(page)).not.toContainText("Current monthly spend");
});

test("a report can be shared and the lead form can retry email without losing contact details", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/report-interest", async (route) => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ email: "reviewer@example.test", company: "Example Studio" });
    expect(input.reportId).toMatch(/^[a-f0-9-]{36}$/);
    attempts++;
    await route.fulfill({
      status: attempts === 1 ? 202 : 200,
      json: { ok: true, delivery: attempts === 1 ? "pending" : "sent" },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Load example/ }).click();
  await calculate(page);
  await page.getByRole("button", { name: "Share report" }).click();
  await expect(page.getByRole("textbox", { name: "Share link" })).toHaveValue(/\/report\/[a-f0-9-]{36}$/);
  await expect(page.getByRole("link", { name: /Share on LinkedIn/ })).toHaveAttribute("href", /linkedin\.com/);
  const form = page.getByRole("region", { name: "Get a follow-up" });
  await form.getByLabel("Email address").fill("reviewer@example.test");
  await form.getByText("Add company details (optional)", { exact: true }).click();
  await form.getByLabel("Company").fill("Example Studio");
  await form.getByRole("button", { name: "Request follow-up" }).click();
  await expect(form.getByRole("status")).toContainText("Request saved");
  await form.getByRole("button", { name: "Retry report email" }).click();
  await expect(form.getByRole("status")).toContainText("Your report link was sent by email");
  expect(attempts).toBe(2);
});
