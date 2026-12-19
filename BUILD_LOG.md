## Day 1 — 2026-12-15
**Hours worked:** 0.2
**Shipped today:** Recorded approximately 0.2 hours for this assisted build session. Set up Next.js, PostgreSQL, Prisma migrations, and Docker Compose. Built the browser-saved manual worksheet and baseline report using sourced OpenAI and Anthropic prices. Checked invalid input, adding and removing workloads, and draft persistence in the running app. The two-workload example displayed $560/month. Added automated checks and the CI workflow.
**Learned:** Keeping migrations in a separate Compose service lets the app wait for the schema and keeps the Prisma CLI outside the web runtime image. The Docker migration image needs OpenSSL for Prisma’s platform detection.
**Stuck on:** Docker Desktop was stopped at the start. Started it and verified the stack locally. VPS inference and SMTP testing are pending server access.
**Tomorrow:** Expand model and pricing coverage, account for discount interactions, and wire the schema-validated plain-English intake.


## Day 2 — 2026-12-16
**Hours worked:** 0.2
**Shipped today:** Recorded approximately 0.2 hours for this assisted coding session. Expanded the catalog to 20 models with pricing and task-fit sources. Added deterministic optimization, per-line alternatives, the savings chart, and a CPU-only intake service with schema validation and inferred-field review.
**Learned:** DeepSeek's direct API lists two current distinct models. Groq’s batch discount and prompt-cache discount do not stack, so the estimate assigns batch and cache to disjoint sets of requests.
**Stuck on:** Day 2 runtime validation was deferred to the applicant. VPS inference latency and SMTP delivery still need verification.
**Tomorrow:** Connect report persistence, public URLs and social previews, lead capture, SMTP, and VPS TLS.

**Setup update:** Switched the app to hosted Supabase Postgres with Prisma migrations and standard Next.js startup. Plain-English intake uses a separate native llama.cpp process. Live database verification awaits the project connection string.

**Workload input update:** Replaced the local inference path with Groq GPT-OSS 20B and added strict JSON validation, spending limits and per-row review. Added a separate provider selector and 21st model, DeepSeek V3.2 via DeepInfra. Converted the form to React Hook Form and Zustand. A browser test caught a blank model selector when inserting a duplicate above a different provider. Keeping each draft’s identity separate from React Hook Form’s key fixed it. Verified 64 Vitest cases and five browser flows with simulated Groq output and the real disabled endpoint. Live Groq accuracy and latency remain unverified.

**Registry update** — Reviewed provider documentation and public evaluations. Split the registry by provider, preserved draft identifiers and added host API IDs. Corrected Mistral context limits and added explicit batch and cache interactions. The source guides now record rate conditions, task-specific cutoffs and the limits of benchmark proxies. Added integrity, pricing and documentation checks. These edits have not been built or tested yet.

## Day 3 — 2026-12-17
**Hours worked:** Pending applicant confirmation.
**Shipped today:** Built the Decimal.js optimizer API and dashboard, then added immutable database-backed reports, UUID sharing, and PNG social previews.
**Learned:** Cache credits have to be calculated on the discounted batch price when the provider allows both. A savings figure and a share link should reference the same frozen report.
**Stuck on:** The hosted migration needs current database credentials. The original report and sharing migrations were checked against disposable PostgreSQL.
**Tomorrow:** Finish contact storage, email delivery, and submission documentation before production deployment.

## Day 4 — 2026-12-18
**Hours worked:** Pending applicant confirmation.
**Shipped today:** Added private lead storage, optional qualification fields, SMTP report emails, and per-IP throttling. Drafted architecture, GTM, unit economics, retrospective, landing copy, metrics, and interview documentation.
**Learned:** Lead capture can succeed when SMTP fails. Persisting the request first and claiming each delivery attempt separately makes a retry possible.
**Stuck on:** Live deployment, interview evidence and confirmation of time spent remain pending.
**Tomorrow:** Complete the next dated checkpoint and verify database migrations, live intake, mail and mobile performance on the public host.

## Day 5 — 2026-12-19
**Hours worked:** Pending applicant confirmation.
**Shipped today:** Prepared the Next.js app for Vercel. Moved rate limits and Groq spend reservations into a private PostgreSQL table for serverless functions. Bundled the Supabase CA, added the Vercel production origin fallback, and documented the required settings.
**Learned:** A local budget file cannot enforce a shared cap across function instances. PostgreSQL row locks and an expiring lease let each instance reserve budget safely before it contacts Groq.
**Stuck on:** The local sandbox blocks a port Turbopack uses. The webpack production build passed, all 118 tests passed with disposable PostgreSQL and SMTP capture, and local HTTP checks covered health, report generation, sharing, preview images, and lead storage. The hosted migration, production URL, and live Groq and SMTP checks are pending.
**Tomorrow:** Apply the hosted migration, deploy the GitHub branch to Vercel, and collect production evidence for the submission.
