# Automated checks

Install dependencies with `npm ci` and run `npm test`.

| Test file | Coverage |
| --- | --- |
| `src/lib/cost.test.ts` | Monthly token arithmetic, aggregation across model providers, fractional token averages and sub-cent amounts, and independence of the on-demand estimate from cache and batch inputs. |
| `src/lib/workloads.test.ts` | Accepts fractional token averages and explicit zeros. Rejects an unlisted model, missing or fractional request counts, two zero token averages, and percentages above 100. |

The GitHub Actions workflow also runs lint, TypeScript checks, and the production build.
