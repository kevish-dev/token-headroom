# TokenHeadroom

TokenHeadroom is an LLM API cost optimizer for engineers and founders. It estimates API spend and compares model switches, prompt caching, batch pricing, and routing across workloads using published provider rates.

## Start locally

Use Node.js 22.12+ on the 22.x release line or Node.js 24.x. Drafts stay in this browser using Zustand and localStorage. Set up the database below before generating reports.

```sh
npm ci
npm run dev
```

Open [the worksheet](http://localhost:3000). **Load example** fills two workloads with a combined expected baseline of **$560/month**. Choose **Calculate spend** to compare the baseline and projected savings. Edit, duplicate or delete individual rows, with up to 20 workloads per worksheet. Changing any row clears the old estimate.

### Database setup

For saved reports and database health checks, configure a hosted Supabase project. Create `.env.local` from `.env.example` if needed, then fill in `DATABASE_URL` from the Supabase dashboard’s **Connect** dialog. Keep TLS enabled and percent-encode special characters in the database password. The session pooler on port `5432` works for both app queries and migrations. If the app uses the transaction pooler on port `6543`, include `pgbouncer=true` on `DATABASE_URL` and set `DIRECT_URL` to the session pooler or direct connection for migrations. [Supabase connection guide](https://supabase.com/docs/guides/database/prisma)

After configuring the connection, run `npm run db:status` and apply pending app migrations with `npm run db:deploy` on the intended project.

Prisma stores app tables in the `token_headroom` schema, outside Supabase’s default Data API. Keep the database connection strings server-side. For Supabase connections, the app and Prisma migrations verify TLS using the [Supabase production CA](https://github.com/supabase/cli/blob/develop/apps/cli/src/command-internal/supabase-ca-templates/prod-ca-2021.ts) in `certs/`. To use a CA supplied by your Supabase project, add its absolute path as `sslrootcert` in the relevant connection URL. The [health endpoint](http://localhost:3000/api/health) checks that Prisma can query `Report` and also verifies `Lead` and `RequestQuota` on Vercel.

On macOS, both migration commands use a temporary Unix socket for Prisma and verify the upstream Supabase connection with Node’s TLS client.

### Plain-English intake

Set the server-only `GROQ_API_KEY` in `.env.local` using [Groq’s key page](https://console.groq.com/keys), then restart Next.js. Leave it blank or set `INTAKE_ENABLED=false` to use manual entry only. Never use a `NEXT_PUBLIC_` prefix for this key. A paid Groq account can incur charges.

**Extract workloads** sends only the typed description as user input to `POST /api/workload/extract`. Groq’s `openai/gpt-oss-20b` returns [strict structured JSON](https://console.groq.com/docs/structured-outputs). Keep sensitive information out of descriptions. A valid result adds up to four editable rows. Check the **Inferred** values, fill **Missing** fields, and confirm each AI row before calculating. Edits and duplicates require fresh review. Unknown values stay blank, including unknown percentages. The raw description stays out of localStorage.

React Hook Form handles field arrays. Zod validates the draft on submission and gives the deterministic optimizer a typed `Workload[]` without inference or review metadata. The registry has 21 models across six provider groups. The DeepSeek V3.2 option uses DeepInfra’s published rates and is labeled accordingly.

### Model registry

Each provider in `src/lib/registry/` owns its API identifiers, prices, capabilities, limits and per-task benchmark evidence. Add or change a model in its provider file, check the primary sources, then update the verification date in `src/lib/catalog.ts`. Run `npm run registry:docs` to regenerate the [price tables](PRICING_SOURCES.md) and [quality matrix](MODEL_TIERS.md). Review the changed tables and update the example snapshot in [PROMPTS.md](PROMPTS.md) when model names or IDs change.

Use `findModel` for stable draft keys, `findByApiId` for a host and its native identifier, `modelsForProvider` for the worksheet, and `eligibleModels` for non-preview candidates. Price discovery uses `ratesFor`, `batchRatesFor` and `cacheableTokens`. Verify the actual workload fits via `fitsModel` before proposing a switch. These lookups use bundled TypeScript data and do not contact a provider.

### Limits and fallback

- Accept one JSON field, `description`, up to 1,800 characters and 8 KiB of request data. The server allows five seconds to read the body, 20 seconds for Groq and one upstream attempt.
- Admit one extraction at a time, five per client per fixed ten-minute window and at most 120 per UTC day. By default all traffic uses one local bucket. On a VPS enable `INTAKE_TRUST_PROXY=true` only when the reverse proxy overwrites `X-Real-IP` with the caller’s IP and direct public access to Next.js is blocked.
- `INTAKE_DAILY_BUDGET_USD` defaults to **$0.25**. Zero, invalid values and settings above $5 disable calls. Before each attempt the server reserves the full 2,048 output tokens and a conservative input allowance of one token per serialized UTF-8 byte plus 1,024 tokens of overhead, at [uncached Groq rates](https://console.groq.com/docs/model/openai/gpt-oss-20b). Failed calls and timeouts retain their reservation. This limits this app’s requests at catalog prices. It does not track other users of the key.
- On Vercel, PostgreSQL stores shared reservations and enforces one in-flight request across functions. The server uses Vercel’s client IP header. If PostgreSQL is unavailable, the form falls back to manual entry.
- The local file `.data/intake-budget.json` stores UTC day, attempt count and reserved microdollars. If the file is corrupt or a write fails, extraction stops. Short client windows reset on process restart. Daily totals persist as long as this directory is retained.
- Unavailable service, invalid output, timeout or an exhausted limit leaves existing workloads intact and the manual form usable.


### Cost optimization

The worksheet and `POST /api/optimize` share the same deterministic engine. The endpoint accepts JSON with a `workloads` array of 1–20 validated workloads and an optional `options` object. Each workload uses the same stable model ID and fields as the worksheet, with numbers for request counts, token averages and percentages. `options.requiredCapabilities` can require `"cache"`, `"batch"`, or both on each assigned model. Set `options.allowFullSwitch` to `false` to model a partial migration while keeping the current model on the remaining traffic.

1. **Baseline.** Multiply monthly requests by average input and output tokens and price those separately at the current model’s uncached standard rates. Apply the registry’s long-context bands and use DeepSeek peak rates when request timing is unknown.
2. **Model eligibility and routing.** Compare keeping the existing model, a full switch, and routing up to 25% of traffic to another model while retaining the current model for the rest. Both routed models must meet the same task-specific quality floor, fit the token averages and satisfy any required capabilities. The registry covers text workloads. Evaluate a real router on representative requests before using the estimate. The scenario assumes the same average tokens and eligible batch share on each model and excludes routing overhead.
3. **Batch and caching.** For each assigned model, evaluate standard and batch pricing for the share of requests that can wait. Estimate cache savings only for eligible whole prefix tokens and provider-defined blocks. Assume 80% hits on matching, retained prefixes and apply the default write rate when a write is billed. Omit direct DeepSeek cache savings because a repeated-prefix percentage cannot verify a persisted unit. Apply a cache saving to batch requests only when the registry supports combined pricing. Compute that saving at the batch rate.
4. **Plan and attribution.** Pick the least expensive eligible plan. Attribute the change in list price to the switch or route, then apply batch savings and the incremental cache savings on the selected model allocation. Rank the top three eligible full-switch alternatives by modeled monthly cost. A required upgrade can increase spend. If no allowed plan qualifies, retain the baseline for that workload and mark it unresolved.
5. **Committed capacity.** Show a separate Meterline scenario which applies the assumed 20% discount once to the remaining eligible optimized spend. Annualized figures multiply monthly totals by 12.

The API returns baseline `monthlyUsd`, `optimizedUsd`, monthly and annual savings, `savingsPercent`, per-workload plans and alternatives, and strategy amounts. `savings` covers the four operational strategies. `strategySavings` adds the hypothetical commitment, and `withCommittedCapacity` gives the corresponding totals. Decimal.js values serialize as decimal strings, which can use scientific notation. Invalid workload data returns HTTP 422, malformed JSON returns 400, unsupported media types return 415, and requests above 16 KiB return 413.

## Deploy to Vercel

For a personal, noncommercial submission, use a [Vercel Hobby project](https://vercel.com/docs/plans/hobby) with the existing Supabase database. Vercel provides the HTTPS `.vercel.app` URL. The repository sets the function region to Mumbai (`bom1`) to match the current database. [Vercel region configuration](https://vercel.com/docs/functions/configuring-functions/region)

1. On the machine running migrations, set `DIRECT_URL` to the Supabase session pooler on port `5432`. Use `npm ci`, confirm the target with `npm run db:status`, then run `npm run db:deploy`. The latest migration creates the private `RequestQuota` table for shared intake and lead limits. Apply migrations before publishing a deployment that uses them. Vercel builds generate Prisma Client without running migrations.
2. Import the [GitHub repository](https://github.com/kevish-dev/token-headroom) into Vercel. Use the Next.js preset, repo root and `main` as the production branch. Leave the build at `npm run build` and keep Vercel's automatic system environment variables enabled. [GitHub import](https://vercel.com/docs/git/vercel-for-github)
3. In **Settings → Environment Variables**, set the keys below for **Production**. Preview deployments that need working reports should use their own database and matching `APP_ORIGIN`.
4. Deploy and check `/api/health` for HTTP 200. Load the example, calculate a report, and confirm the shared report and its `/preview` image open using the public HTTPS domain. If Groq and SMTP credentials are configured, submit one extraction and one report email to verify the live providers.

| Production variable | Value |
| --- | --- |
| `DATABASE_URL` | Supabase shared transaction pooler on port `6543`. Example shape `postgresql://postgres.PROJECT_REF:ENCODED_PASSWORD@POOLER_HOST:6543/postgres?pgbouncer=true&sslmode=require`. [Supabase Prisma setup](https://supabase.com/docs/guides/database/prisma) |
| `GROQ_API_KEY` | Optional server-only key for AI extraction. |
| `INTAKE_DAILY_BUDGET_USD` | Optional cap for Groq reservations. Defaults to `0.25`. Set `0` to disable calls. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM` | Required for mail delivery. Use the relay's verified sender and a TLS submission port such as `587` or `465`. [SMTP on Vercel](https://vercel.com/kb/guide/sending-emails-from-an-application-on-vercel) |
| `SMTP_USER`, `SMTP_PASSWORD` | Server-only credentials if the relay requires authentication. |
| `APP_ORIGIN` | Optional canonical HTTPS origin. Defaults to the Vercel production domain. [System variables](https://vercel.com/docs/environment-variables/system-environment-variables) |

Keep database and service keys server-side. Provider usage is subject to each service's plan and quotas.

## Run the checks

```sh
npm ci
npm run lint
npm run typecheck
npm test
```

See [pricing sources](PRICING_SOURCES.md), [task quality tiers](MODEL_TIERS.md), [the intake prompt and schema](PROMPTS.md), and [automated checks](TESTS.md).

## Results, sharing, and contact forms

The dashboard reads the existing optimization API. It displays the four operational strategies in a signed savings chart and puts the assumed Meterline discount in a separate scenario. Report totals and recommendations come from the API.

Calculating a quote creates a snapshot in PostgreSQL. `POST /api/optimize` returns HTTP 201 with the existing cost fields, `reportIdentity` containing `id`, `registryVersion`, and `createdAt`, and a `Location` header for the public report. Report storage errors return HTTP 503. `GET /api/reports/:id` returns the original payload with decimal strings. Invalid IDs return 400, missing reports return 404, and unavailable storage returns 503.

The snapshot stores the validated workload fields, complete quote, assumptions, and registry fingerprint. A database trigger rejects updates. The table stays in the private app schema with row-level security enabled. Public reads go through the server by UUID. Pre-existing rows without a version are preserved and skipped by the public reader.

**Save report** keeps a copy on this device. **Share report** uses the UUID link for copy, LinkedIn, and X. Existing fragment links still open in the legacy reader. Anyone with a UUID link can see the quoted model names, workload metrics, and costs. Email, company details, and the original AI description are excluded. Public pages reuse the dashboard and request no search indexing.

On Vercel, canonical URLs, report emails, and social metadata use the production domain. Set `APP_ORIGIN` to override it. The Open Graph and X card image is generated from the saved totals by `/report/[id]/preview`. Local development defaults to `http://localhost:3000`.

Contact requests are stored in the private `Lead` table. The server derives their intent from the saved quote and stores the optional company, role and monthly spend band separately from the public report. Set `SMTP_HOST`, `SMTP_PORT`, and `SMTP_FROM` for transactional report delivery. Also set `SMTP_USER` and `SMTP_PASSWORD` if your relay requires authentication. Production uses TLS on port 465 or requires STARTTLS on other ports. A transient SMTP failure leaves the lead stored and offers a retry. The price-alert form records interest for follow-up.

The lead route accepts at most 2 KiB of JSON, five requests per trusted IP per ten-minute window and 30 in total. Vercel shares the limits across functions through PostgreSQL. A standalone server uses the same trusted proxy setting as intake and holds its limits in memory. A report and email pair is stored once and a completed email send is reused.

## Decisions

1. **Deterministic pricing.** Decimal.js and the bundled registry make results reproducible. Updating rates requires a deliberate registry change.
2. **Optional AI.** Groq only structures descriptions. Review adds one step and keeps missing usage details explicit.
3. **Managed Next.js hosting.** Vercel handles HTTPS and function instances. Supabase stores snapshots, leads, and shared quotas.
4. **Immutable snapshots.** Public UUID links preserve old estimates and simplify sharing. Recipients with the link can read the quoted figures.
5. **Private contact storage.** A separate table and SMTP let users receive the quote without exposing personal data in the report. Delivery depends on the configured relay.

## Demo

The public URL, mobile Lighthouse scores, and live demo link will be added after deployment.
