import { z } from "zod";
import { reportIdSchema } from "./report-snapshot";

export const spendBands = {
  "under-100": "Under $100",
  "100-999": "$100–$999",
  "1000-4999": "$1,000–$4,999",
  "5000-plus": "$5,000 and above",
} as const;

const optionalDetail = z.string().trim().max(100).optional().transform((value) => value || undefined);

export const leadInput = z.strictObject({
  reportId: reportIdSchema,
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: optionalDetail,
  role: optionalDetail,
  spendBand: z.enum(Object.keys(spendBands) as (keyof typeof spendBands)[]).optional(),
});
