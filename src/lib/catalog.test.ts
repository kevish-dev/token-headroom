import { describe, expect, it } from "vitest";
import { catalog, findModel, fitsModel, providers } from "./catalog";

describe("model registry", () => {
  it("offers at least six providers with three distinct models each", () => {
    expect(new Set(providers).size).toBeGreaterThanOrEqual(6);
    expect(new Set(catalog.map((model) => model.id)).size).toBe(catalog.length);
    for (const provider of providers) {
      const models = catalog.filter((model) => model.provider === provider);
      expect(new Set(models.map((model) => model.name)).size, provider).toBeGreaterThanOrEqual(3);
    }
  });

  it("identifies the V3.2 host and enforces its own output and context limits", () => {
    const model = findModel("deepseek-v3.2-deepinfra")!;
    expect(model.name).toContain("DeepInfra");
    expect(new URL(model.pricingUrl).hostname).toBe("deepinfra.com");
    expect(fitsModel(model, 16_384, 147_456)).toBe(true);
    expect(fitsModel(model, 16_385, 147_456)).toBe(false);
    expect(fitsModel(model, 1, 147_457)).toBe(false);
  });
});
