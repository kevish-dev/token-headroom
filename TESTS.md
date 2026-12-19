# Automated checks

Run `npm ci` once, then `npm test` for the Vitest suite. The tests mock Groq and use temporary directories for budget files. The default suite needs no API keys, database, or external services. PostgreSQL integration checks are opt-in.

| File | What the tests check |
| --- | --- |
| `src/lib/catalog.test.ts` | Model schema, unique stable and hosted IDs, coverage, token boundaries, model filtering, tier eligibility, price bands, cache granularity and batch interactions. |
| `src/lib/registry-docs.test.ts` | Compares both root Markdown guides with the registry. Use `npm run registry:docs` after source review to update them. |
| `src/lib/workloads.test.ts` | Numeric conversion, explicit zeros, fractional averages, provider/model consistency, token limits, task and quality selection, percentage bounds, unique IDs and the 1–20 row limit. |
| `src/lib/workload-store.test.ts` | Upgrading old drafts, preserving unfinished edits, recovery from malformed or duplicated rows and in-memory edits when localStorage is blocked. |
| `src/lib/intake.test.ts` | Distinguishing unknowns from zero, inferred providers, per-row review including duplicates, removing UI metadata and rejecting invalid, inconsistent or oversized model output. |
| `src/lib/intake-limits.test.ts` | One in-flight request, client and global request ceilings, UTC rollover, restart persistence, worst-case reservations, invalid budgets and damaged state. |
| `src/app/api/workload/extract/route.test.ts` | Groq endpoint and closed schema, input limits, disabled mode, anonymous and trusted-proxy buckets, rate limiting, truncation, invalid output, upstream errors, timeout and release. |
| `src/lib/cost.test.ts` | Monthly token arithmetic, aggregation across providers, fractional averages, sub-cent amounts and independence of the baseline from cache and batch eligibility. |
| `src/lib/optimizer.test.ts` | All five strategies, deterministic ordering, quality and capability filters, context limits, cache thresholds, routing request counts, incompatible combinations, required cost increases and reconciliation. |
| `src/app/api/optimize/route.test.ts` | Decimal serialization, report creation and lookup, privacy allowlist, database failure mapping, duplicate IDs, invalid JSON, size limits and media type handling. |
| `src/lib/report-snapshot.test.ts` | Frozen share report round trip, malformed snapshot rejection, excluded personal fields and CTA thresholds. |
| `src/app/api/report-interest/route.test.ts` | Validated lead input, bounded size, rejected cross-site requests, delivery status and error responses. |
| `src/lib/lead-limits.test.ts` | Per-IP and aggregate limits, proxy trust and window reset. |

## Browser checks

Build the app first. The Playwright runner starts a temporary production server on `127.0.0.1:3198` with Groq disabled and closes it afterward. Browser tests use the real cost engine with a synthetic saved report ID. Database persistence is covered separately.

```sh
npm run build
npx playwright install chromium
npm run test:e2e
```

If Chrome is already installed, skip the browser download and run `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome npm run test:e2e` on macOS or Linux.

`e2e/workloads.spec.ts` covers six flows.

1. Edit, duplicate, delete and restore workloads at mobile width. Check the $560 example, clear stale estimates and reset the model after changing providers.
2. Apply a mocked extraction. Preserve unknowns, explicit zero and review requirements across a reload, then calculate after review.
3. Handle a simulated provider error while keeping an existing manual draft usable.
4. Return two AI rows after a manual edit. Preserve the edit, invalidate review on change, and keep the correct models and review states after inserting and deleting mixed-provider rows.
5. Use the real disabled extraction route and finish manually, including an invalid percentage, successful calculation and deleting the last row.
6. Generate a share URL, submit a lead, and retry an email with a mocked pending delivery.

GitHub Actions runs `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. The browser checks run separately. Successful AI browser responses are fixtures, so live extraction quality and latency require a separate check with a Groq key.

## PostgreSQL integration

Point `DATABASE_URL` and `DIRECT_URL` at a disposable database named `report_test` on `127.0.0.1`, then apply the Prisma migrations there. Export the same local URL as `REPORT_TEST_DATABASE_URL` and run `npm test`. The opt-in test checks report creation, repeat lookup, the update trigger, and the PNG preview. It also checks durable lead capture, retry, duplicate email suppression, and the report URL sent to an isolated SMTP capture server. Contact fields are checked for absence from the public response. The suite also verifies Vercel's shared Groq spend reservation under concurrent requests, UTC rollover, stale lease recovery, and shared per-client and aggregate lead limits.
