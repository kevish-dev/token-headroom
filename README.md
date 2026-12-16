# TokenHeadroom

TokenHeadroom is an LLM API cost optimizer for engineers and founders. It estimates API spend and compares model switches, prompt caching, batch pricing, and routing across workloads using published provider rates.

## Start locally

Use Node.js 22.12 or newer and a hosted Supabase project. Copy `.env.example` to `.env.local`, then fill in `DATABASE_URL` from the Supabase dashboard’s **Connect** dialog. Keep TLS enabled and percent-encode special characters in the database password. The session pooler on port `5432` works for both app queries and migrations. If the app uses the transaction pooler on port `6543`, include `pgbouncer=true` on `DATABASE_URL` and set `DIRECT_URL` to the session pooler or direct connection for migrations. [Supabase connection guide](https://supabase.com/docs/guides/database/prisma)

```sh
npm ci
npm run db:deploy
npm run dev
```

Open [the worksheet](http://localhost:3000). **Load example** fills two workloads with a combined expected baseline of **$560/month**. Then select **Calculate spend** to compare the baseline and projected savings. Edits are saved in your browser.

Prisma stores app tables in the `token_headroom` schema, outside Supabase’s default Data API. Keep the database connection strings server-side. For Supabase connections, the app and Prisma migrations verify TLS using the [Supabase production CA](https://github.com/supabase/cli/blob/develop/apps/cli/src/command-internal/supabase-ca-templates/prod-ca-2021.ts) in `certs/`. To use a CA supplied by your Supabase project, add its absolute path as `sslrootcert` in the relevant connection URL. The [health endpoint](http://localhost:3000/api/health) checks that Prisma can query the migrated `Report` table.

Run `npm run db:status` to check pending migrations. On macOS, both migration commands use a temporary Unix socket for Prisma and verify the upstream Supabase connection with Node’s TLS client.

### Plain-English intake

Install [llama.cpp](https://github.com/ggml-org/llama.cpp) on the same machine as Next.js and start the native server in a separate terminal. The first run downloads the model.

```sh
llama-server --hf-repo Qwen/Qwen2.5-1.5B-Instruct-GGUF:Q4_K_M \
  --alias token-headroom-intake --host 127.0.0.1 --port 8080 \
  --ctx-size 4096 --threads 2 --parallel 1 --n-gpu-layers 0
```

Set `LLAMA_BASE_URL=http://127.0.0.1:8080` in `.env.local` before starting Next.js. Select **Extract workloads**, choose **Add to form**, and check inferred or missing fields before calculating. The manual form works while the model loads or when intake is unavailable. Set `INTAKE_ENABLED=false` to disable the endpoint. Enable `INTAKE_TRUST_PROXY` only behind a trusted reverse proxy that overwrites `X-Real-IP` and is the only public path to Next.js.

### Run on the VPS

With the production database variables configured, apply migrations with `npm run db:deploy`, build with `npm run build`, and run `npm start -- --hostname 127.0.0.1` behind the HTTPS reverse proxy. Run the native inference server on the same VPS to serve plain-English intake without a metered API.

## Run the checks

```sh
npm ci
npm run lint
npm run typecheck
npm test
```

See [pricing sources](PRICING_SOURCES.md), [task quality tiers](MODEL_TIERS.md), [the intake prompt and schema](PROMPTS.md), and [automated checks](TESTS.md).
