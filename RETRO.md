# Build retrospective

This draft is based on the repository and test history. The applicant should verify the account and self-ratings before submission.

## 1. The hardest bug and how it was found

A bug in workload duplication showed up after the worksheet moved to multiple providers. Duplicating an OpenAI row immediately above a Groq row could leave the new row’s model selector blank while the rest of the row looked correct. The timing made it hard to spot in a single fixed example. The browser test that exposed it returned two AI rows after a manual edit, then duplicated one above a row that used a different provider.

The first clue was that the duplicate worked when rows used the same provider. That shifted attention from schema validation to the select’s option list and the order React Hook Form applied updates. The field array had changed while the watched rows still reflected the old order for one render. The new select briefly had options for the wrong provider, and its chosen model could not be displayed. The fix kept the workload’s saved identity separate from React Hook Form’s key, matched a watched row by its identity before rendering it, and made the selected model explicit. The test now exercises that exact mixed-provider insertion and checks that a duplicate still requires its own AI review.

## 2. A decision that changed during the build

The first version used Docker Compose for the app and PostgreSQL. It also had a native local inference option. Those choices made sense when the goal was bringing up a complete stack on a single machine with control over its services. The trade-off became apparent once the app moved toward a small VPS. Running a database and a model alongside the app increased setup, hardware, and operational work. It also made it harder to tell whether a failure came from application code, the database, or inference.

The revised setup keeps Next.js on the VPS, uses Prisma with hosted PostgreSQL, and restricts Groq to the optional extraction request. Model prices remain static in a versioned TypeScript registry. The application can accept manual workloads during a Groq outage, and estimates remain deterministic. This change introduced a hosted database connection and a metered inference dependency. The implementation addressed those costs with TLS verification, input bounds, a daily budget, and a shareable snapshot that preserves the numbers at creation. The resulting deployment has fewer services to operate locally and requires explicit configuration of external dependencies.

## 3. How the intake prompt evolved

An early version of the intake flow treated missing fields as an opportunity to fill defaults. That was convenient for a manual first row and misleading for an extracted workload. An early-style description such as “we run lots of short chats on GPT” does not name a billable model, monthly request count, or token averages. If extraction returned unknown values, the conversion step could still show chat, adequate quality, and zero percentages with little indication of how much of the row was unresolved.

The revised prompt requires explicit nullable values and instructs the model to leave ambiguous versions and volumes unknown. It lists the supported registry IDs and tells Groq to identify converted fields. The draft keeps unknown values blank, marks assumptions, and requires a separate review action before the engine accepts the row. A regression fixture checks the distinction between an unknown value and a real zero. This example illustrates the bug in the old conversion path. It is not a claimed live model run. A live evaluation should replay several short, incomplete, and multi-workload descriptions and record which unknowns still cause trouble.

## 4. How AI tools were used and checked

Codex helped draft TypeScript, integration tests, deployment instructions, and design changes. Groq’s GPT-OSS 20B handles the application’s optional plain-English extraction. Those are different uses. The application treats extracted text as untrusted, validates the returned shape, and asks the visitor to correct inferred values before estimating anything. The calculation, model eligibility rules, and price sources are all outside the model’s control.

One concrete mistake occurred in a generated cache-write fixture. The test initially expected $0.00233472 of savings for three requests with a 1,024-token prefix. It left out the published $1.25 per million write rate and used ordinary input for cache misses instead. The 80% hits at $0.05 and 20% writes at $1.25 make the expected prefix rate $0.29 per million, which gives $0.00218112 in savings at the $1 list rate. The assertion was corrected after the test failed. That failure reinforced the value of hand-checking a small example against provider terms and running integration tests with explicit inputs instead of relying on plausible-looking code or figures.

## 5. Provisional self-assessment

- **Discipline, 7/10.** The work is split into meaningful commits with a green CI checkpoint, while the interview evidence and full dated log still need attention.
- **Code quality, 8/10.** Shared validation, a centralized registry, pure optimizer calculations, and isolated integrations make the major parts testable. The operating limits reflect a single-process deployment and will need shared state before adding replicas.
- **Design sense, 7/10.** The results prioritize monthly cost and savings, explain assumptions, and put alternatives beside their task tiers. The final design still needs review on the published mobile page with real users.
- **Problem-solving, 8/10.** The build resolved cache and batch overlap, a mixed-provider form bug, and frozen reports with independently verified outputs. SMTP and deployment also need confirmation against the actual provider.
- **Product thinking, 7/10.** The worksheet gives a usable answer before asking for contact details, and the share link gives the user a reason to involve teammates. Three real interviews would clarify which work should get priority and whether the suggested follow-up fits the buyer.

Treat these ratings as a draft assessment of the observed work. Replace them with the applicant’s own judgments and examples before submitting.
