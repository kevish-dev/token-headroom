# Product metrics

## North Star

Track qualified consultations booked from a TokenHeadroom report per month. A qualified booking belongs to a team that runs a paid LLM workload, has a stated cost or routing problem, and matches Meterline’s target account. A booked consultation is closer to the purpose of the tool than visits, generated estimates alone, or daily usage. Count one consultation per prospect opportunity so repeated rescheduling does not inflate the number.

## Three input metrics

1. **Valid report completions per unique visitor.** This indicates whether the worksheet asks for numbers visitors know and returns something useful. Segment by manual entry and extraction.
2. **High-savings report to consultation-request rate.** The denominator is completed reports with estimated monthly savings above $1,000. Use the same operating-savings definition as the CTA and exclude the separate commitment scenario.
3. **Consultation request to qualified booking rate.** This helps distinguish missing contact follow-up from poor-fit traffic. Track the age of unresolved requests and whether a transactional email was accepted by SMTP.

## Instrumentation and decision threshold

Start with a report-created event, a coarse savings band, intake mode, a share action, lead intent, and a recorded delivery outcome. Join report and lead records through the existing UUID on the server. Log event names and counts without putting raw descriptions, emails, or exact workload metrics in analytics. Record bookings in the sales process and join them through a private reference. Distinguish SMTP acceptance from an email being opened.

If at least 30 high-savings reports generate fewer than two consultation requests, inspect the CTA and interview people who shared a report without requesting a call. If requests occur and fewer than one in four turn into qualified bookings across 20 requests, revisit targeting and qualification before increasing acquisition spend. These are starting thresholds for decision-making. Adjust them after observing real volume and conversion.
