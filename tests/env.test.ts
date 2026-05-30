import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getEnv } from "../src/config/env.js";

const REQUIRED_ENV: Record<string, string> = {
  OPENROUTER_API_KEY: "test_openrouter_key",
  DUFFEL_ACCESS_TOKEN: "duffel_test_mock_token",
};

describe("getEnv", () => {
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

  it("arranca correctamente cuando todas las variables requeridas están presentes", () => {
    const env = getEnv();
    expect(env.OPENROUTER_API_KEY).toBe("test_openrouter_key");
    expect(env.DUFFEL_ACCESS_TOKEN).toBe("duffel_test_mock_token");
    expect(env.DUFFEL_BASE_URL).toBe("https://api.duffel.com");
    expect(env.DUFFEL_API_VERSION).toBe("v2");
  });

  it("falla con mensaje claro cuando DUFFEL_ACCESS_TOKEN no está", () => {
    delete process.env.DUFFEL_ACCESS_TOKEN;
    expect(() => getEnv()).toThrow();
  });

  it("falla con mensaje claro cuando OPENROUTER_API_KEY no está", () => {
    delete process.env.OPENROUTER_API_KEY;
    expect(() => getEnv()).toThrow();
  });
});
