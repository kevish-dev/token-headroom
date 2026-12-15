# TokenHeadroom

TokenHeadroom is an LLM API cost optimizer for engineers and founders. The manual worksheet estimates monthly on-demand text spend across workloads using published provider prices.

## Start locally

With Docker and Compose installed, run this from the repo root.

```sh
docker compose up --build --wait
```

Open [the worksheet](http://localhost:3000). **Load example** fills two workloads with a combined expected baseline of **$560/month**. Then select **Calculate spend** to see the input and output costs and the amounts by workload. Edits are saved in your browser.

Compose starts PostgreSQL, applies the committed Prisma migrations, and waits for the app’s [database-backed health check](http://localhost:3000/api/health). Use `APP_PORT=3001 docker compose up --build --wait` if port 3000 is occupied. `docker compose down` stops the stack and preserves the database volume.

The default database credentials are for local use. To override them before creating the database volume, set `POSTGRES_PASSWORD` and the corresponding `DATABASE_URL` in a local `.env` file. The database port is internal to Compose and the app binds to loopback.

## Run the checks

```sh
npm ci
npm run lint
npm run typecheck
npm test
```

See [pricing sources](PRICING_SOURCES.md) for rates and coverage, and [tests](TESTS.md) for what the current suite verifies.
