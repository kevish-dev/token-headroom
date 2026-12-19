import type { NextConfig } from "next";

const config: NextConfig = {
  outputFileTracingIncludes: {
    "/*": ["./certs/supabase-prod-ca-2021.crt"],
  },
};

export default config;
