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
