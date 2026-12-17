BEGIN;

-- Preserve earlier rows without assigning them a registry version they never had.
ALTER TABLE "Report" ADD COLUMN "registryVersion" TEXT NOT NULL DEFAULT 'legacy';
ALTER TABLE "Report" ALTER COLUMN "registryVersion" DROP DEFAULT;

ALTER TABLE "Report" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "Report" FROM PUBLIC;
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON TABLE "Report" FROM anon;
    END IF;
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON TABLE "Report" FROM authenticated;
    END IF;
END;
$$;

CREATE FUNCTION "reject_report_update"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
    RAISE EXCEPTION 'Report snapshots cannot be updated' USING ERRCODE = '55000';
END;
$$;

CREATE TRIGGER "Report_immutable_snapshot"
    BEFORE UPDATE ON "Report"
    FOR EACH ROW EXECUTE FUNCTION "reject_report_update"();

COMMIT;
