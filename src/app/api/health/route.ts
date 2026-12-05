import { NextResponse } from "next/server";
import { jsonOk } from "@/lib/api/http";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const startedAt = Date.now();

export interface HealthPayload {
  status: "ok" | "degraded";
  database: boolean;
  version: string;
  commit: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
}

/**
 * Health check usado pelo HEALTHCHECK do Docker, pelo smoke test do CI/CD
 * e pelo front (fetchHealth). "degraded" = app no ar, mas sem banco configurado.
 */
export async function GET(): Promise<NextResponse<HealthPayload>> {
  const database = isSupabaseAdminConfigured();
  const payload: HealthPayload = {
    status: database ? "ok" : "degraded",
    database,
    version: process.env.APP_VERSION ?? "dev",
    commit: process.env.APP_COMMIT ?? "local",
    environment: process.env.APP_ENV ?? process.env.NODE_ENV ?? "development",
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
  };
  // Log estruturado (JSON) para coleta por qualquer agregador de logs.
  console.info(JSON.stringify({ level: "info", event: "health_check", ...payload }));
  return jsonOk(payload);
}
