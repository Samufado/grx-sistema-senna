import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "./route";

describe("API: GET /api/health", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("responde 200 com status degraded quando o banco não está configurado", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("degraded");
    expect(body.database).toBe(false);
  });

  it("responde status ok quando URL e service role estão presentes", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://exemplo.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "chave-de-teste");
    const body = await (await GET()).json();
    expect(body.status).toBe("ok");
    expect(body.database).toBe(true);
  });

  it("expõe versão, commit e ambiente vindos das variáveis do container", async () => {
    vi.stubEnv("APP_VERSION", "v1.4.0");
    vi.stubEnv("APP_COMMIT", "abc1234");
    vi.stubEnv("APP_ENV", "staging");
    const body = await (await GET()).json();
    expect(body).toMatchObject({ version: "v1.4.0", commit: "abc1234", environment: "staging" });
    expect(typeof body.uptimeSeconds).toBe("number");
    expect(() => new Date(body.timestamp).toISOString()).not.toThrow();
  });
});
