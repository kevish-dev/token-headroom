# TokenHeadroom

TokenHeadroom is an LLM API cost optimizer for engineers and founders. It estimates API spend and compares model switches, prompt caching, batch pricing, and routing across workloads using published provider rates.

## Start locally

With Docker and Compose installed, run this from the repo root.

```sh
docker compose up --build --wait
```

Open [the worksheet](http://localhost:3000). **Load example** fills two workloads with a combined expected baseline of **$560/month**. Then select **Calculate spend** to compare the baseline and projected savings. Edits are saved in your browser.

To use AI intake, describe your workloads, select **Extract workloads**, and choose **Add to form**. Review fields marked **Inferred** and fill any blanks before calculating. The local model downloads on first startup and may take time to become available. The manual form still works while the model loads or when intake fails.

Compose starts PostgreSQL and the CPU-only llama.cpp service, applies the committed Prisma migrations, and waits for the app’s [database-backed health check](http://localhost:3000/api/health). The model port stays on the Compose network, and the GGUF download is stored in a named volume. Intake has no metered LLM provider or key. Set `INTAKE_ENABLED=false` to disable the endpoint. Leave `INTAKE_TRUST_PROXY=false` for local runs. Enable it only behind a trusted reverse proxy that overwrites `X-Real-IP` and is the only public path to Next.js. Use `APP_PORT=3001 docker compose up --build --wait` if port 3000 is occupied. `docker compose down` stops the stack and preserves the database volume.

The default database credentials are for local use. To override them before creating the database volume, set `POSTGRES_PASSWORD` and the corresponding `DATABASE_URL` in a local `.env` file. The database port is internal to Compose and the app binds to loopback.

## Run the checks

```sh
npm ci
npm run lint
npm run typecheck
npm test
```

See [pricing sources](PRICING_SOURCES.md), [task quality tiers](MODEL_TIERS.md), [the intake prompt and schema](PROMPTS.md), and [automated checks](TESTS.md).
