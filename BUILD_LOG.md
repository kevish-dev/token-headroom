## Day 1 — 2026-12-15
**Hours worked:** 0.2
**Shipped today:** Recorded approximately 0.2 hours for this assisted build session. Set up Next.js, PostgreSQL, Prisma migrations, and Docker Compose. Built the browser-saved manual worksheet and baseline report using sourced OpenAI and Anthropic prices. Checked invalid input, adding and removing workloads, and draft persistence in the running app. The two-workload example displayed $560/month. Added automated checks and the CI workflow.
**Learned:** Keeping migrations in a separate Compose service lets the app wait for the schema and keeps the Prisma CLI outside the web runtime image. The Docker migration image needs OpenSSL for Prisma’s platform detection.
**Stuck on:** Docker Desktop was stopped at the start. Started it and verified the stack locally. VPS inference and SMTP testing are pending server access.
**Tomorrow:** Expand model and pricing coverage, account for discount interactions, and wire the schema-validated plain-English intake.
