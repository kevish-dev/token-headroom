import { describe, expect, it } from "vitest";
import { createDraftStore } from "./workload-store";
import { duplicateWorkload, emptyWorkload } from "./workloads";

const legacy = {
  id: "00000000-0000-4000-8000-000000000001", modelId: "gpt-6.2-sol",
  monthlyRequests: "3000", inputTokens: "30", outputTokens: "0",
  task: "classification", quality: "cheapest", repeatedPrefix: "30", batchableShare: "0",
};

function storage(value: string | null) {
  return {
    getItem: () => value,
    setItem: (_key: string, payload: string) => { value = payload; },
  };
}

describe("Zustand draft storage", () => {
  it("upgrades old drafts, requires review for AI rows and preserves incomplete edits", () => {
    const saved = storage(JSON.stringify([legacy, { ...legacy, id: crypto.randomUUID(), inferredFields: [] }]));
    const state = createDraftStore(saved).getState();
    expect(state.workloads[0]).toMatchObject({ provider: "OpenAI", source: "manual", ...legacy });
    expect(state.workloads[1]).toMatchObject({ source: "ai", reviewed: false });
    const copy = duplicateWorkload(state.workloads[0]);
    copy.monthlyRequests = "";
    state.save([copy]);
    expect(createDraftStore(saved).getState().workloads).toEqual([copy]);
  });

  it.each(["not JSON", "[]", JSON.stringify([legacy, legacy])])("recovers from corrupt or duplicated data", (value) => {
    const { workloads } = createDraftStore(storage(value)).getState();
    expect(workloads).toHaveLength(1);
    expect(workloads[0]).toMatchObject({ modelId: "", source: "manual" });
  });

  it("keeps in-memory edits when browser storage is blocked", () => {
    const fail = () => { throw new Error("Storage unavailable"); };
    const store = createDraftStore({ getItem: fail, setItem: fail });
    const draft = { ...emptyWorkload(crypto.randomUUID()), inputTokens: "55" };
    store.getState().save([draft]);
    expect(store.getState()).toMatchObject({ workloads: [draft], canSave: false });
  });
});
