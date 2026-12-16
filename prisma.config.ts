import { config } from "dotenv";
import { defineConfig } from "prisma/config";
import { databaseSchema } from "./src/lib/db-schema";
import { withSupabaseTls } from "./src/lib/supabase-tls";

config({ path: ".env.local", quiet: true });

function migrationUrl() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) return undefined;

  const url = withSupabaseTls(connectionString, "prisma");
  url.searchParams.set("schema", databaseSchema);
  return url.toString();
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: migrationUrl() },
});
