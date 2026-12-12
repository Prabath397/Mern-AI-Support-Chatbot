import { afterEach, describe, expect, it, vi } from "vitest";

async function loadEnv(overrides = {}) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("AI_PROVIDER", "");
  vi.stubEnv("AI_BASE_URL", "");
  vi.stubEnv("AI_API_KEY", "");
  vi.stubEnv("GROQ_API_KEY", "");
  vi.stubEnv("DEEPSEEK_API_KEY", "");
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.stubEnv("AI_MODEL", "");
  vi.stubEnv("AI_IMAGE_MODEL", "");
  vi.stubEnv("IMAGE_PROVIDER", "");
  vi.stubEnv("POLLINATIONS_API_KEY", "");
  vi.stubEnv("POLLINATIONS_BASE_URL", "");
  vi.stubEnv("AI_WEB_SEARCH_TIMEOUT_MS", "");
  vi.stubEnv("AI_TEXT_TIMEOUT_MS", "");
  vi.stubEnv("AI_MAX_OUTPUT_TOKENS", "");

  Object.entries(overrides).forEach(([key, value]) => {
    vi.stubEnv(key, value);
  });

  return import("../src/config/env.js");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("AI provider environment defaults", () => {
  it("uses Groq defaults when the Groq provider is selected", async () => {
    const { env } = await loadEnv({
      AI_PROVIDER: "groq",
      GROQ_API_KEY: "groq-test-key",
    });

    expect(env.aiProvider).toBe("groq");
    expect(env.aiBaseUrl).toBe("https://api.groq.com/openai/v1");
    expect(env.aiApiKey).toBe("groq-test-key");
    expect(env.aiModel).toBe("openai/gpt-oss-120b");
  });

  it("uses DeepSeek defaults when the DeepSeek provider is selected", async () => {
    const { env } = await loadEnv({
      AI_PROVIDER: "deepseek",
      DEEPSEEK_API_KEY: "deepseek-test-key",
    });

    expect(env.aiProvider).toBe("deepseek");
    expect(env.aiBaseUrl).toBe("https://api.deepseek.com");
    expect(env.aiApiKey).toBe("deepseek-test-key");
    expect(env.aiModel).toBe("deepseek-v4-flash");
  });

  it("uses Gemini defaults when the Gemini provider is selected", async () => {
    const { env } = await loadEnv({
      AI_PROVIDER: "gemini",
      GEMINI_API_KEY: "gemini-test-key",
    });

    expect(env.aiProvider).toBe("gemini");
    expect(env.aiBaseUrl).toBe(
      "https://generativelanguage.googleapis.com/v1beta",
    );
    expect(env.aiApiKey).toBe("gemini-test-key");
    expect(env.aiModel).toBe("gemini-3.1-flash-lite");
    expect(env.aiImageModel).toBe("gemini-3.1-flash-lite-image");
    expect(env.imageProvider).toBe("gemini");
  });

  it("reads Pollinations image provider settings", async () => {
    const { env } = await loadEnv({
      IMAGE_PROVIDER: "pollinations",
      POLLINATIONS_API_KEY: "pollinations-test-key",
      POLLINATIONS_BASE_URL: "https://example.pollinations.test",
      AI_IMAGE_MODEL: "zimage",
    });

    expect(env.imageProvider).toBe("pollinations");
    expect(env.pollinationsApiKey).toBe("pollinations-test-key");
    expect(env.pollinationsBaseUrl).toBe("https://example.pollinations.test");
    expect(env.aiImageModel).toBe("zimage");
  });

  it("lets generic AI settings override provider presets", async () => {
    const { env } = await loadEnv({
      AI_PROVIDER: "deepseek",
      AI_BASE_URL: "https://custom.example/v1",
      AI_API_KEY: "generic-key",
      AI_MODEL: "custom-model",
    });

    expect(env.aiBaseUrl).toBe("https://custom.example/v1");
    expect(env.aiApiKey).toBe("generic-key");
    expect(env.aiModel).toBe("custom-model");
  });

  it("uses AI defaults that allow full-length responses", async () => {
    const { env } = await loadEnv();

    expect(env.aiWebSearchTimeoutMs).toBe(20000);
    expect(env.aiTextTimeoutMs).toBe(20000);
    expect(env.aiMaxOutputTokens).toBe(2048);
  });

  it("lets AI timeout and output settings be overridden", async () => {
    const { env } = await loadEnv({
      AI_WEB_SEARCH_TIMEOUT_MS: "7000",
      AI_TEXT_TIMEOUT_MS: "5000",
      AI_MAX_OUTPUT_TOKENS: "400",
    });

    expect(env.aiWebSearchTimeoutMs).toBe(7000);
    expect(env.aiTextTimeoutMs).toBe(5000);
    expect(env.aiMaxOutputTokens).toBe(400);
  });
});
