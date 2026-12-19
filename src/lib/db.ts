import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { databaseSchema } from "./db-schema";
import { withSupabaseTls } from "./supabase-tls";

const database = globalThis as typeof globalThis & { tokenHeadroomDb?: PrismaClient };

export function getDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required");

  database.tokenHeadroomDb ??= new PrismaClient({
    adapter: new PrismaPg(
      {
        connectionString: withSupabaseTls(connectionString, "pg").toString(),
        connectionTimeoutMillis: 3_000,
        ...(process.env.VERCEL === "1" && { max: 2, idleTimeoutMillis: 5_000 }),
      },
      { schema: databaseSchema },
    ),
  });

  return database.tokenHeadroomDb;
}
