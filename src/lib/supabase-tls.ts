import { resolve } from "node:path";

export function withSupabaseTls(connectionString: string, driver: "pg" | "prisma") {
  const url = new URL(connectionString);
  const isSupabase = url.hostname.endsWith(".pooler.supabase.com") ||
    /^db\.[a-z0-9]+\.supabase\.co$/.test(url.hostname);
  if (!isSupabase) return url;

  const params = url.searchParams;
  const certificate = params.get("sslrootcert") || params.get("sslcert") ||
    resolve("certs", "supabase-prod-ca-2021.crt");

  if (driver === "prisma") {
    params.set("sslmode", "require");
    params.set("sslaccept", "strict");
    params.set("sslcert", certificate);
  } else {
    params.set("sslmode", "verify-full");
    params.set("sslrootcert", certificate);
  }

  return url;
}
