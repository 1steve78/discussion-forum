import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

loadEnvConfig(process.cwd());

function isConfiguredUrl(value: string | undefined): value is string {
  if (!value) return false;
  return (
    !value.includes("[your-project-ref]") &&
    !value.includes("[YOUR-DB-PASSWORD]")
  );
}

const migrationUrl = isConfiguredUrl(process.env.DIRECT_URL)
  ? process.env.DIRECT_URL
  : isConfiguredUrl(process.env.DATABASE_URL)
    ? process.env.DATABASE_URL
    : "";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./supabase/migrations",
  dialect: "postgresql",
  entities: {
    roles: {
      provider: "supabase",
    },
  },
  dbCredentials: {
    url: migrationUrl,
  },
});
