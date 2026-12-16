"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { catalog } from "@/lib/catalog";
import { extractionToDraft } from "@/lib/intake";
import { PlainEnglishIntake } from "./plain-english-intake";
import {
  emptyWorkload, maxWorkloads, qualityRequirements, tasks, workloadDraftsSchema,
  workloadFields, workloadFormSchema, type Workload, type WorkloadDraft, type WorkloadField,
} from "@/lib/workloads";

const storageKey = "token-headroom:workload-draft:v1";
const initialDraft = [emptyWorkload("00000000-0000-4000-8000-000000000001")];
const providers = Array.from(new Set(catalog.map((model) => model.provider)));

function readDraft() {
  try {
    const value = localStorage.getItem(storageKey);
    const parsed = value && workloadDraftsSchema.safeParse(JSON.parse(value));
    return parsed && parsed.success ? parsed.data : initialDraft;
  } catch {
    return initialDraft;
  }
}

type Errors = Record<string, string>;

const volumeFields = [
  { name: "monthlyRequests", label: "Requests per month", placeholder: "40000", unit: "req", step: 1 },
  { name: "inputTokens", label: "Average input tokens", placeholder: "1500", unit: "tok", step: "any" },
  { name: "outputTokens", label: "Average output tokens", placeholder: "500", unit: "tok", step: "any" },
] as const;

const shareFields = [
  { name: "repeatedPrefix", label: "Repeated input prefix", placeholder: "0", unit: "%", step: "any" },
  { name: "batchableShare", label: "Requests that can wait 24h", placeholder: "0", unit: "%", step: "any" },
] as const;

type NumberField = (typeof volumeFields)[number] | (typeof shareFields)[number];

function Field({ id, label, error, inferred, children }: { id: string; label: string; error?: string; inferred?: boolean; children: ReactNode }) {
  return (
    <div className="field">
      <div className="field-label"><label htmlFor={id}>{label}</label>
        {inferred && <span className="inferred" id={`${id}-inferred`}>Inferred</span>}
      </div>
      {children}
      {error && <span id={`${id}-error`} className="field-error">{error}</span>}
    </div>
  );
}

function WorkloadFields({ row, index, errors, onChange, onRemove }: {
  row: WorkloadDraft;
  index: number;
  errors: Errors;
  onChange: (field: WorkloadField, value: string) => void;
  onRemove?: () => void;
}) {
  const idFor = (field: WorkloadField) => `${row.id}-${field}`;
  const inferred = (field: WorkloadField) => row.inferredFields?.includes(field) ?? false;
  const access = (field: WorkloadField) => {
    const id = idFor(field);
    const description = [inferred(field) && `${id}-inferred`, errors[id] && `${id}-error`].filter(Boolean).join(" ");
    return { id, "aria-invalid": Boolean(errors[id]), "aria-describedby": description || undefined };
  };

  function renderNumber(field: NumberField) {
    return (
      <Field key={field.name} id={idFor(field.name)} label={field.label} inferred={inferred(field.name)} error={errors[idFor(field.name)]}>
        <div className="unit-input">
          <input {...access(field.name)} type="number" inputMode={field.step === 1 ? "numeric" : "decimal"}
            min={0} step={field.step} value={row[field.name]} placeholder={field.placeholder}
            onChange={(event) => onChange(field.name, event.target.value)} required />
          <span aria-hidden="true">{field.unit}</span>
        </div>
      </Field>
    );
  }

  return (
    <fieldset className="workload" aria-labelledby={`${row.id}-heading`}>
      <div className="workload-heading">
        <h3 id={`${row.id}-heading`}>Workload {index + 1}</h3>
        {onRemove && <button className="text-button remove" type="button" aria-label={`Remove workload ${index + 1}`} onClick={onRemove}>Remove</button>}
      </div>
      <div className="workload-fields">
        <Field id={idFor("modelId")} label="Current model" inferred={inferred("modelId")} error={errors[idFor("modelId")]}>
          <select {...access("modelId")} value={row.modelId} onChange={(event) => onChange("modelId", event.target.value)} required>
            <option value="">Choose a model</option>
            {providers.map((provider) => (
              <optgroup key={provider} label={provider}>
                {catalog.filter((model) => model.provider === provider).map((model) => (
                  <option key={model.id} value={model.id}>{model.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        {volumeFields.map(renderNumber)}
        <Field id={idFor("task")} label="Task type" inferred={inferred("task")}>
          <select {...access("task")} value={row.task} onChange={(event) => onChange("task", event.target.value)}>
            {Object.entries(tasks).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field id={idFor("quality")} label="Quality requirement" inferred={inferred("quality")}>
          <select {...access("quality")} value={row.quality} onChange={(event) => onChange("quality", event.target.value)}>
            {Object.entries(qualityRequirements).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        {shareFields.map(renderNumber)}
      </div>
    </fieldset>
  );
}

export function WorkloadForm({ onEstimate, onEdit }: {
  onEstimate: (workloads: Workload[]) => void;
  onEdit: () => void;
}) {
  const [workloads, setWorkloads] = useState(readDraft);
  const [errors, setErrors] = useState<Errors>({});
  const [canSave, setCanSave] = useState(true);
  const defaults = emptyWorkload(workloads[0].id);
  const isBlankDraft = workloads.length === 1 && !workloads[0].inferredFields?.length &&
    workloadFields.every((field) => workloads[0][field] === defaults[field]);

  function update(next: WorkloadDraft[]) {
    setWorkloads(next);
    setErrors({});
    onEdit();
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setCanSave(true);
    } catch {
      setCanSave(false);
    }
  }

  function loadExample() {
    update([
      { ...emptyWorkload(crypto.randomUUID()), modelId: "gpt-6.2-sol", monthlyRequests: "40000", inputTokens: "1500", outputTokens: "500", repeatedPrefix: "35" },
      { ...emptyWorkload(crypto.randomUUID()), modelId: "claude-sonnet-5-5", task: "classification", quality: "cheapest", monthlyRequests: "200000", inputTokens: "350", outputTokens: "50", batchableShare: "100" },
    ]);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = workloadFormSchema.safeParse(workloads);
    if (!result.success) {
      const nextErrors: Errors = {};
      for (const issue of result.error.issues) {
        const [index, field] = issue.path;
        if (typeof index === "number" && typeof field === "string") {
          nextErrors[`${workloads[index].id}-${field}`] ??= issue.message;
        }
      }
      setErrors(nextErrors);
      const firstField = Object.keys(nextErrors)[0];
      if (firstField) document.getElementById(firstField)?.focus();
      return;
    }
    setErrors({});
    onEstimate(result.data);
  }

  return (
    <form noValidate onSubmit={submit} aria-labelledby="workload-heading">
      <PlainEnglishIntake availableRows={maxWorkloads - (isBlankDraft ? 0 : workloads.length)}
        onApply={({ workloads: extracted }) => {
          const drafts = extracted.map((row) => extractionToDraft(row, crypto.randomUUID()));
          update([...(isBlankDraft ? [] : workloads), ...drafts]);
        }} />
      <div className="section-heading">
        <h2 id="workload-heading">Workloads</h2>
        {isBlankDraft && (
          <button className="text-button" type="button" onClick={loadExample}>Load example <span aria-hidden="true">↗</span></button>
        )}
      </div>
      {workloads.map((row, index) => (
        <WorkloadFields key={row.id} row={row} index={index} errors={errors}
          onChange={(field, value) => update(workloads.map((item) => item.id === row.id ? {
            ...item, [field]: value, inferredFields: item.inferredFields?.filter((inferred) => inferred !== field),
          } : item))}
          onRemove={workloads.length > 1 ? () => update(workloads.filter((item) => item.id !== row.id)) : undefined} />
      ))}
      {Object.keys(errors).length > 0 && <p className="field-error form-error" role="alert">Check the highlighted fields and try again.</p>}
      {!canSave && <p className="form-error" role="status">Your browser is blocking draft storage.</p>}
      <div className="form-actions">
        <button className="button secondary" type="button" disabled={workloads.length >= maxWorkloads}
          onClick={() => update([...workloads, emptyWorkload(crypto.randomUUID())])}>+ Add workload</button>
        <button className="button primary" type="submit">Calculate spend <span aria-hidden="true">→</span></button>
      </div>
    </form>
  );
}
