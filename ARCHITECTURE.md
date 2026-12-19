# TokenHeadroom architecture

```mermaid
flowchart LR
    W[Workload worksheet] --> R[Review editable workload fields]
    W --> I[Workload extraction route]
    I --> P
    I --> G[Groq GPT-OSS 20B]
    G --> I
    I --> R
    R --> O[Optimize route]
    M[Versioned model registry] --> O
    O --> P[(Private PostgreSQL schema)]
    P --> S[Public report and PNG preview]
    S --> L[Lead submission route]
    L --> P
    L --> E[SMTP report email]
```

## Request flow

The worksheet keeps editable drafts in the browser. Manual entry works without Groq. Optional intake sends the description to a server route, which requests strict JSON, validates the output, and returns editable fields. The visitor resolves missing values and reviews inferred fields. The optimizer revalidates the numeric workload and applies deterministic Decimal.js cost logic using the bundled registry. It saves the full quote, registry fingerprint, and assumptions as an immutable snapshot. The dashboard, UUID link, and social image read those saved figures.

The opt-in contact form looks up the saved quote on the server and derives the contact intent from its savings. It keeps email and optional company, role, and spend information in a private lead table. The SMTP message includes the report URL. Public routes never join the lead table or return raw AI text. Row-level security and explicit grants restrict database access. Prisma runs on the server.

## Stack and trade-offs

Next.js App Router serves the worksheet, APIs, public report, and image on Vercel's Node.js runtime. Each billed intake attempt and lead submission reserves quota in a private PostgreSQL row. Row locks serialize reservations across function instances. An expiring lease protects the one-call Groq limit. TypeScript and Zod constrain data at each boundary, React Hook Form handles editable rows, and Zustand preserves drafts without login. Decimal.js keeps sub-cent calculations exact. Prisma migrations and Supabase PostgreSQL keep report and lead storage queryable. SMTP keeps mail delivery portable across providers.

Groq handles extraction only. The route limits input to 1,800 characters and 8 KiB, times out upstream at 20 seconds, allows one call in flight, and reserves a conservative estimate against a persistent UTC-day budget before calling Groq. The default is $0.25 per day, and settings above $5 disable calls. The lead route limits JSON to 2 KiB, applies per-IP and aggregate limits, deduplicates a report and email pair, and uses a short database claim for delivery attempts.

## At 10,000 reports per day

Keep the registry bundled and measure contention on the quota rows. Cache immutable public reads and PNGs where appropriate, using the UUID as the cache key. Move email to an outbox worker with bounded retries and delivery metrics, then add retention controls and database backup checks. Track p95 extraction and report latency, database connections, SMTP failure rate, and lead conversion. Keep versioned snapshot readers so pricing and schema changes preserve older links.
