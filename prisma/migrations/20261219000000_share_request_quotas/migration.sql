BEGIN;

CREATE TABLE "RequestQuota" (
    "scope" TEXT NOT NULL,
    "state" JSONB NOT NULL,
    CONSTRAINT "RequestQuota_pkey" PRIMARY KEY ("scope"),
    CONSTRAINT "RequestQuota_scope_check" CHECK ("scope" IN ('intake', 'lead'))
);

ALTER TABLE "RequestQuota" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "RequestQuota" FROM PUBLIC;
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON TABLE "RequestQuota" FROM anon;
    END IF;
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON TABLE "RequestQuota" FROM authenticated;
    END IF;
END;
$$;

COMMIT;
