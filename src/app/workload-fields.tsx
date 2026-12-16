"use client";

import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { modelsForProvider, providers } from "@/lib/catalog";
import { qualityRequirements, tasks, type WorkloadDraft, type WorkloadField } from "@/lib/workloads";

const numbers = {
  monthlyRequests: ["Requests per month", "40000", "req"],
  inputTokens: ["Average input tokens", "1500", "tok"],
  outputTokens: ["Average output tokens", "500", "tok"],
  repeatedPrefix: ["Repeated input prefix", "0", "%"],
  batchableShare: ["Requests that can wait 24h", "0", "%"],
} as const;

type RowProps = {
  row: WorkloadDraft;
  index: number;
  onDuplicate?: () => void;
  onDelete: () => void;
};

export function WorkloadFields({ row, index, onDuplicate, onDelete }: RowProps) {
  const { register, setValue, formState: { errors } } = useFormContext<{ workloads: WorkloadDraft[] }>();
  const path = `workloads.${index}` as const;
  const rowErrors = errors.workloads?.[index];
  const isAI = row.source === "ai";
  const models = row.provider ? modelsForProvider(row.provider) : [];

  function edit(field: WorkloadField) {
    if (field === "provider") setValue(`${path}.modelId`, "", { shouldDirty: true });
    if (!isAI) return;
    if (row.reviewed) setValue(`${path}.reviewed`, false);
    const inferred = row.inferredFields.filter((key) => key !== field && !(field === "provider" && key === "modelId"));
    if (inferred.length !== row.inferredFields.length) setValue(`${path}.inferredFields`, inferred);
  }

  function attributes(field: WorkloadField) {
    const id = `${row.id}-${field}`;
    const invalid = Boolean(rowErrors?.[field]);
    const hint = row.inferredFields.includes(field) || (isAI && row[field] === "");
    const describedBy = [hint && `${id}-hint`, invalid && `${id}-error`].filter(Boolean).join(" ");
    return {
      ...register(`${path}.${field}`, { onChange: () => edit(field) }),
      id, required: true, "aria-invalid": invalid, "aria-describedby": describedBy || undefined,
    };
  }

  function field(name: WorkloadField, label: string, children: ReactNode) {
    const id = `${row.id}-${name}`;
    const inferred = row.inferredFields.includes(name);
    const missing = isAI && row[name] === "";
    const error = rowErrors?.[name]?.message;
    return (
      <div className={`field field-${name}`}>
        <div className="field-label">
          <label htmlFor={id}>{label}</label>
          {(inferred || missing) && (
            <span className={missing ? "missing" : "inferred"} id={`${id}-hint`}>{missing ? "Missing" : "Inferred"}</span>
          )}
        </div>
        {children}
        {error && <span id={`${id}-error`} className="field-error">{error}</span>}
      </div>
    );
  }

  function number(name: keyof typeof numbers) {
    const [label, placeholder, unit] = numbers[name];
    const requests = name === "monthlyRequests";
    return field(name, label,
      <div className="unit-input">
        <input {...attributes(name)} type="number" inputMode={requests ? "numeric" : "decimal"}
          min={requests ? 1 : 0} max={unit === "%" ? 100 : undefined} step={requests ? 1 : "any"}
          placeholder={isAI && row[name] === "" ? "Enter value" : placeholder} />
        <span aria-hidden="true">{unit}</span>
      </div>,
    );
  }

  return (
    <fieldset className="workload" aria-labelledby={`${row.id}-heading`}>
      <div className="workload-heading">
        <h3 id={`${row.id}-heading`}>Workload {index + 1}</h3>
        <div className="row-actions">
          <button className="text-button" type="button" aria-label={`Duplicate workload ${index + 1}`}
            disabled={!onDuplicate} onClick={onDuplicate}>Duplicate</button>
          <button className="text-button remove" type="button" aria-label={`Delete workload ${index + 1}`}
            onClick={onDelete}>Delete</button>
        </div>
      </div>
      <div className="workload-fields">
        {field("provider", "Provider",
          <select {...attributes("provider")}>
            <option value="">Choose a provider</option>
            {providers.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>,
        )}
        {field("modelId", "Current model",
          <select {...attributes("modelId")} value={row.modelId} disabled={!row.provider}>
            <option value="">{row.provider ? "Choose a model" : "Select provider first"}</option>
            {models.map((model) => <option key={model.id} value={model.id}>{model.name}</option>)}
          </select>,
        )}
        {number("monthlyRequests")}
        {number("inputTokens")}
        {number("outputTokens")}
        {field("task", "Task type",
          <select {...attributes("task")}>
            <option value="">Choose a task</option>
            {Object.entries(tasks).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>,
        )}
        {field("quality", "Quality requirement",
          <select {...attributes("quality")}>
            <option value="">Choose a requirement</option>
            {Object.entries(qualityRequirements).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>,
        )}
        {number("repeatedPrefix")}
        {number("batchableShare")}
      </div>
      {isAI && (
        <div className="review">
          <label>
            <input type="checkbox" {...register(`${path}.reviewed`)} required
              aria-invalid={Boolean(rowErrors?.reviewed)}
              aria-describedby={rowErrors?.reviewed && `${row.id}-review-error`} />
            I reviewed the AI values for workload {index + 1}.
          </label>
          {rowErrors?.reviewed && <p className="field-error" id={`${row.id}-review-error`}>{rowErrors.reviewed.message}</p>}
        </div>
      )}
    </fieldset>
  );
}
