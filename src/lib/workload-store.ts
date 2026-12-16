import { createStore } from "zustand/vanilla";
import { findModel } from "./catalog";
import { emptyWorkload, workloadDraftsSchema, type WorkloadDraft } from "./workloads";

const key = "token-headroom:workload-draft:v1";
type DraftStorage = Pick<Storage, "getItem" | "setItem">;

function restore(storage: DraftStorage) {
  const saved = storage.getItem(key);
  if (!saved) return;
  const rows: unknown = JSON.parse(saved);
  if (!Array.isArray(rows)) return;

  // Older drafts had one combined model selector and only AI rows had inferredFields.
  const migrated = rows.map((row) => {
    if (!row || typeof row !== "object" || "source" in row) return row;
    return {
      ...row,
      provider: findModel(row.modelId)?.provider ?? "",
      source: row.inferredFields ? "ai" : "manual",
      inferredFields: row.inferredFields ?? [],
      reviewed: false,
    };
  });
  const result = workloadDraftsSchema.safeParse(migrated);
  return result.success ? result.data : undefined;
}

type DraftState = {
  workloads: WorkloadDraft[];
  canSave: boolean;
  save: (workloads: WorkloadDraft[]) => void;
};

export function createDraftStore(storage?: DraftStorage) {
  let initial: WorkloadDraft[] | undefined;
  try {
    storage ??= window.localStorage;
    initial = restore(storage);
  } catch {
    // A corrupted draft or unavailable browser storage must not block manual entry.
  }

  return createStore<DraftState>((set) => ({
    workloads: initial ?? [emptyWorkload("00000000-0000-4000-8000-000000000001")],
    canSave: Boolean(storage),
    save(workloads) {
      try {
        storage?.setItem(key, JSON.stringify(workloads));
        set({ workloads, canSave: Boolean(storage) });
      } catch {
        set({ workloads, canSave: false });
      }
    },
  }));
}
