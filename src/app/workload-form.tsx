"use client";

import { useEffect, useState } from "react";
import { FormProvider, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useStore } from "zustand";
import { extractionToDraft, type IntakeResult } from "@/lib/intake";
import { createDraftStore } from "@/lib/workload-store";
import {
  duplicateWorkload, emptyWorkload, isEmptyWorkload, maxWorkloads,
  worksheetSchema, type Workload, type WorkloadDraft,
} from "@/lib/workloads";
import { PlainEnglishIntake } from "./plain-english-intake";
import { WorkloadFields } from "./workload-fields";

function examples(): WorkloadDraft[] {
  return [
    {
      ...emptyWorkload(crypto.randomUUID()), provider: "OpenAI", modelId: "gpt-6.2-sol",
      monthlyRequests: "40000", inputTokens: "1500", outputTokens: "500", repeatedPrefix: "35",
    },
    {
      ...emptyWorkload(crypto.randomUUID()), provider: "Anthropic", modelId: "claude-sonnet-5-5",
      task: "classification", quality: "cheapest", monthlyRequests: "200000",
      inputTokens: "350", outputTokens: "50", batchableShare: "100",
    },
  ];
}

type WorkloadFormProps = {
  onEstimate: (workloads: Workload[]) => void;
  onEdit: () => void;
  initialRows?: WorkloadDraft[];
  calculating?: boolean;
};

export function WorkloadForm({ onEstimate, onEdit, initialRows, calculating }: WorkloadFormProps) {
  const [drafts] = useState(() => createDraftStore());
  const canSave = useStore(drafts, (state) => state.canSave);
  const form = useForm({
    defaultValues: { workloads: initialRows ?? drafts.getInitialState().workloads },
    resolver: zodResolver(worksheetSchema),
  });
  const { control, getValues, handleSubmit, reset, formState: { errors } } = form;
  const { fields, append, insert, remove } = useFieldArray({ control, name: "workloads", keyName: "formKey" });
  const rows = useWatch({ control, name: "workloads" });
  const blank = rows.length === 1 && isEmptyWorkload(rows[0]);
  const full = fields.length >= maxWorkloads;

  useEffect(() => {
    drafts.getState().save(rows);
    onEdit();
  }, [rows, drafts, onEdit]);

  function addExtraction(result: IntakeResult) {
    // The user can continue editing while Groq is running. Check the latest rows on arrival.
    const current = getValues("workloads");
    const replaceBlank = current.length === 1 && isEmptyWorkload(current[0]);
    if (!replaceBlank && current.length + result.workloads.length > maxWorkloads) return false;
    const added = result.workloads.map((line) => extractionToDraft(line, crypto.randomUUID()));
    if (replaceBlank) reset({ workloads: added });
    else append(added);
    return true;
  }

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={handleSubmit(({ workloads }) => onEstimate(workloads))} aria-labelledby="workload-heading">
        <div className="section-heading">
          <h2 id="workload-heading" tabIndex={-1}>Workloads</h2>
          {blank
            ? <button className="text-button" type="button" onClick={() => reset({ workloads: examples() })}>Load example</button>
            : <span className="draft-note">{fields.length} of {maxWorkloads} workloads{canSave && ". Saved on this device."}</span>}
        </div>
        <PlainEnglishIntake full={full} onApply={addExtraction} />
        {/* On insert, the watched array can still be in its old order for one render. */}
        {fields.map((item, index) => (
          <WorkloadFields key={item.formKey} row={rows[index]?.id === item.id ? rows[index] : item} index={index}
            onDuplicate={full ? undefined : () => insert(index + 1, duplicateWorkload(getValues(`workloads.${index}`)))}
            onDelete={() => fields.length === 1
              ? reset({ workloads: [emptyWorkload(crypto.randomUUID())] })
              : remove(index)} />
        ))}
        {errors.workloads && <p className="field-error form-error" role="alert">Check the highlighted fields and try again.</p>}
        {!canSave && <p className="form-error" role="status">Draft storage is unavailable. Edits will be lost on reload.</p>}
        <div className="form-actions">
          <button className="button secondary" type="button" disabled={full}
            onClick={() => append(emptyWorkload(crypto.randomUUID()))}>+ Add workload</button>
          <button className="button primary" type="submit" disabled={calculating}>{calculating ? "Calculating…" : "Calculate spend"}</button>
        </div>
        <p className="draft-note mt-2">Calculating saves a snapshot of the workload figures. Anyone with its report link can view them.</p>
      </form>
    </FormProvider>
  );
}
