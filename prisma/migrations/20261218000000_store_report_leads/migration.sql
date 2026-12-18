BEGIN;

CREATE TABLE "Lead" (
    "id" UUID NOT NULL,
    "reportId" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "intent" TEXT NOT NULL,
    "company" TEXT,
    "role" TEXT,
    "spendBand" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mailClaimedAt" TIMESTAMPTZ(3),
    "emailedAt" TIMESTAMPTZ(3),
    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Lead_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Lead_reportId_email_key" ON "Lead"("reportId", "email");

ALTER TABLE "Lead" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "Lead" FROM PUBLIC;
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON TABLE "Lead" FROM anon;
    END IF;
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON TABLE "Lead" FROM authenticated;
    END IF;
END;
$$;

COMMIT;
