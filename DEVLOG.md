# Development log

| Date | Milestones | Evidence |
| --- | --- | --- |
| 2026-12-15 | Built the first workload worksheet, baseline calculation, storage setup and CI. | Commit `f8ab902` records the Day 1 checks and setup. |
| 2026-12-16 | Added provider pricing, explicit quality tiers, Groq extraction and draft review. Replaced Docker with native Next.js and hosted PostgreSQL. | Commits `af518de`, `7a6a871`, and `c13effe`. |
| 2026-12-17 | Added Decimal.js optimization, the results dashboard, immutable report snapshots and dynamic share previews. | Commits `95a91ed`, `dce08c8`, and `ee30f07`. |
| 2026-12-18 | Added private lead storage, optional lead fields, SMTP report email, and local integration coverage. Drafted missing submission documents. | See the lead migration and tests. |

## Verification

The report checkpoint, `ee30f07`, passed GitHub CI. The December 18 local run passed 113 tests and the production build. It used disposable PostgreSQL and SMTP capture, and checked health, the public page and the PNG over HTTP. Reproduction steps are in [TESTS.md](TESTS.md).

## Open at this checkpoint

Production prerequisites include a working database connection, the approved migrations, a public HTTPS origin, and a configured SMTP sender. Live Groq, mail delivery, incognito access, and mobile Lighthouse should be verified on that deployment. Interview evidence requires notes from actual conversations.
