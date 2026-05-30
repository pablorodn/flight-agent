import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { buildHeaders } from "../../src/lib/duffel/client.js";

const REQUIRED_ENV: Record<string, string> = {
  OPENROUTER_API_KEY: "test_openrouter_key",
  DUFFEL_ACCESS_TOKEN: "duffel_test_mock_token",
};

describe("buildHeaders", () => {
  let savedEnv: Record<string, string | undefined>;

  beforeEach(() => {
    savedEnv = { ...process.env };
    Object.assign(process.env, REQUIRED_ENV);
  });

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in savedEnv)) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, savedEnv);
  });

  it("construye correctamente los cinco headers requeridos por Duffel", () => {
    const headers = buildHeaders();
    expect(headers["Authorization"]).toBe("Bearer duffel_test_mock_token");
    expect(headers["Duffel-Version"]).toBe("v2");
    expect(headers["Accept"]).toBe("application/json");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(headers["Accept-Encoding"]).toBe("gzip");
  });

  it("lanza error cuando DUFFEL_ACCESS_TOKEN no está presente", () => {
    delete process.env.DUFFEL_ACCESS_TOKEN;
    expect(() => buildHeaders()).toThrow();
  });
});
