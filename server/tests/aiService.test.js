import fs from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, describe, expect, it, vi } from "vitest";

function jsonResponse(data) {
  return {
    ok: true,
    json: () => Promise.resolve(data),
  };
}

async function loadAiService(overrides = {}) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("AI_BASE_URL", "https://provider.example/v1");
  vi.stubEnv("AI_API_KEY", "test-key");
  vi.stubEnv("AI_MODEL", "test-model");
  vi.stubEnv("AI_IMAGE_MODEL", "");
  vi.stubEnv("IMAGE_PROVIDER", "");
  vi.stubEnv("POLLINATIONS_API_KEY", "");
  vi.stubEnv("POLLINATIONS_BASE_URL", "");
  vi.stubEnv("AI_WEB_SEARCH", "false");
  vi.stubEnv("AI_WEB_SEARCH_TIMEOUT_MS", "1000");
  vi.stubEnv("AI_TEXT_TIMEOUT_MS", "1000");
  vi.stubEnv("AI_MAX_OUTPUT_TOKENS", "8");

  Object.entries(overrides).forEach(([key, value]) => {
    vi.stubEnv(key, value);
  });

  return import("../src/services/aiService.js");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("AI service continuations", () => {
  it("continues OpenAI-compatible chat completions that hit the token limit", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          choices: [
            { message: { content: "First part" }, finish_reason: "length" },
          ],
          usage: { prompt_tokens: 12, completion_tokens: 8, total_tokens: 20 },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          choices: [
            { message: { content: "second part" }, finish_reason: "stop" },
          ],
          usage: { prompt_tokens: 14, completion_tokens: 5, total_tokens: 19 },
        }),
      );
    vi.stubGlobal("fetch", fetch);

    const { generateAssistantReply } = await loadAiService();
    const result = await generateAssistantReply({
      userMessage: "Design a study plan",
      history: [{ role: "user", content: "Design a study plan" }],
      systemPrompt: "You are helpful.",
    });

    expect(result.content).toBe("First part\n\nsecond part");
    expect(fetch).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse(fetch.mock.calls[1][1].body);
    expect(secondBody.messages.at(-2)).toMatchObject({
      role: "assistant",
      content: "First part",
    });
    expect(secondBody.messages.at(-1).content).toContain("Continue");
  });

  it("continues OpenAI Responses API replies that hit max output tokens", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          output_text: "First part",
          status: "incomplete",
          incomplete_details: { reason: "max_tokens" },
          usage: { input_tokens: 12, output_tokens: 8, total_tokens: 20 },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          output_text: "second part",
          status: "completed",
          incomplete_details: null,
          usage: { input_tokens: 14, output_tokens: 5, total_tokens: 19 },
        }),
      );
    vi.stubGlobal("fetch", fetch);

    const { generateAssistantReply } = await loadAiService({
      AI_PROVIDER: "openai",
      AI_WEB_SEARCH: "true",
    });
    const result = await generateAssistantReply({
      userMessage: "Design a study plan",
      history: [{ role: "user", content: "Design a study plan" }],
      systemPrompt: "You are helpful.",
    });

    expect(result.content).toBe("First part\n\nsecond part");
    expect(fetch).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse(fetch.mock.calls[1][1].body);
    expect(secondBody.input.at(-2)).toMatchObject({
      role: "assistant",
      content: "First part",
    });
    expect(secondBody.input.at(-1).content).toContain("Continue");
  });

  it("sends image attachments to OpenAI Responses as visual input", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "nexia-ai-test-"));
    const imagePath = path.join(tempDir, "game.png");
    await fs.writeFile(imagePath, Buffer.from("fake image bytes"));
    const fetch = vi.fn().mockResolvedValueOnce(
      jsonResponse({
        output_text: "That looks like a fantasy card game.",
        status: "completed",
        usage: { input_tokens: 20, output_tokens: 8, total_tokens: 28 },
      }),
    );
    vi.stubGlobal("fetch", fetch);

    try {
      const { generateAssistantReply } = await loadAiService({
        AI_PROVIDER: "openai",
        AI_WEB_SEARCH: "false",
      });
      const result = await generateAssistantReply({
        userMessage: "What is this game?",
        history: [{ role: "user", content: "What is this game?" }],
        systemPrompt: "You are helpful.",
        attachments: [
          {
            path: imagePath,
            mimeType: "image/png",
          },
        ],
      });

      expect(result).toMatchObject({
        content: "That looks like a fantasy card game.",
        provider: "openai-text-fallback",
      });
      const body = JSON.parse(fetch.mock.calls[0][1].body);
      expect(body.input[0].content).toEqual([
        {
          type: "input_text",
          text: "What is this game?",
        },
        {
          type: "input_image",
          image_url: `data:image/png;base64,${Buffer.from("fake image bytes").toString("base64")}`,
          detail: "auto",
        },
      ]);
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  it("calls Gemini generateContent with system instructions and history", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "nexia-ai-test-"));
    const imagePath = path.join(tempDir, "sample.png");
    await fs.writeFile(imagePath, Buffer.from("fake image bytes"));
    const fetch = vi.fn().mockResolvedValueOnce(
      jsonResponse({
        candidates: [
          {
            content: {
              parts: [{ text: "Gemini reply" }],
            },
            finishReason: "STOP",
          },
        ],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 4,
          totalTokenCount: 14,
        },
      }),
    );
    vi.stubGlobal("fetch", fetch);

    const { generateAssistantReply } = await loadAiService({
      AI_PROVIDER: "gemini",
      AI_BASE_URL: "https://generativelanguage.googleapis.com/v1beta",
      AI_MODEL: "gemini-test-model",
    });
    const result = await generateAssistantReply({
      userMessage: "Explain APIs",
      history: [{ role: "user", content: "Explain APIs" }],
      systemPrompt: "You are helpful.",
      attachments: [
        {
          path: imagePath,
          mimeType: "image/png",
        },
      ],
    });

    expect(result).toMatchObject({
      content: "Gemini reply",
      provider: "gemini",
      tokenUsage: { prompt: 10, completion: 4, total: 14 },
    });
    expect(fetch).toHaveBeenCalledWith(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "x-goog-api-key": "test-key",
        }),
      }),
    );

    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.systemInstruction.parts[0].text).toContain("You are helpful.");
    expect(body.contents[0]).toMatchObject({
      role: "user",
      parts: [
        expect.objectContaining({
          text: expect.stringContaining("Explain APIs"),
        }),
        {
          inlineData: {
            mimeType: "image/png",
            data: Buffer.from("fake image bytes").toString("base64"),
          },
        },
      ],
    });
    expect(body.generationConfig.maxOutputTokens).toBe(8);

    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it("generates images with the configured Gemini image model", async () => {
    const uploadDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "nexia-ai-output-"),
    );
    const fetch = vi.fn().mockResolvedValueOnce(
      jsonResponse({
        candidates: [
          {
            content: {
              parts: [
                { text: "Here is your image." },
                {
                  inlineData: {
                    mimeType: "image/png",
                    data: Buffer.from("generated image").toString("base64"),
                  },
                },
              ],
            },
            finishReason: "STOP",
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetch);

    try {
      const { generateImageReply } = await loadAiService({
        AI_PROVIDER: "gemini",
        AI_BASE_URL: "https://generativelanguage.googleapis.com/v1beta",
        AI_IMAGE_MODEL: "gemini-3.1-flash-lite-image",
        UPLOAD_DIR: uploadDir,
      });
      const result = await generateImageReply({
        prompt: "Draw a bicycle",
      });

      expect(result.content).toBe("Here is your image.");
      expect(result.provider).toBe("gemini-image");
      expect(result.attachments).toHaveLength(1);
      expect(result.attachments[0]).toMatchObject({
        originalName: "generated-image-1.png",
        mimeType: "image/png",
        size: Buffer.byteLength("generated image"),
      });
      expect(await fs.readFile(result.attachments[0].path, "utf8")).toBe(
        "generated image",
      );
      expect(fetch).toHaveBeenCalledWith(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-image:generateContent",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "x-goog-api-key": "test-key",
          }),
        }),
      );
      const body = JSON.parse(fetch.mock.calls[0][1].body);
      expect(body).toMatchObject({
        contents: [
          {
            role: "user",
            parts: [{ text: "Draw a bicycle" }],
          },
        ],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
        },
      });
    } finally {
      await fs.rm(uploadDir, { recursive: true, force: true });
    }
  });

  it("generates images with Pollinations when selected", async () => {
    const uploadDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "nexia-ai-polli-"),
    );
    const fetch = vi.fn().mockResolvedValueOnce(
      jsonResponse({
        data: [
          {
            b64_json: Buffer.from("pollinations image").toString("base64"),
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetch);

    try {
      const { generateImageReply } = await loadAiService({
        IMAGE_PROVIDER: "pollinations",
        POLLINATIONS_API_KEY: "pollinations-test-key",
        POLLINATIONS_BASE_URL: "https://pollinations.example",
        AI_IMAGE_MODEL: "zimage",
        UPLOAD_DIR: uploadDir,
      });
      const result = await generateImageReply({
        prompt: "A girl picking apples",
      });

      expect(result.provider).toBe("pollinations-image");
      expect(result.attachments).toHaveLength(1);
      expect(await fs.readFile(result.attachments[0].path, "utf8")).toBe(
        "pollinations image",
      );
      expect(fetch).toHaveBeenCalledWith(
        "https://pollinations.example/v1/images/generations",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: "Bearer pollinations-test-key",
          }),
        }),
      );
      const body = JSON.parse(fetch.mock.calls[0][1].body);
      expect(body).toMatchObject({
        model: "zimage",
        prompt: "A girl picking apples",
        response_format: "b64_json",
      });
    } finally {
      await fs.rm(uploadDir, { recursive: true, force: true });
    }
  });

  it("continues Gemini replies that hit max output tokens", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          candidates: [
            {
              content: { parts: [{ text: "First part" }] },
              finishReason: "MAX_TOKENS",
            },
          ],
          usageMetadata: {
            promptTokenCount: 12,
            candidatesTokenCount: 8,
            totalTokenCount: 20,
          },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          candidates: [
            {
              content: { parts: [{ text: "second part" }] },
              finishReason: "STOP",
            },
          ],
          usageMetadata: {
            promptTokenCount: 14,
            candidatesTokenCount: 5,
            totalTokenCount: 19,
          },
        }),
      );
    vi.stubGlobal("fetch", fetch);

    const { generateAssistantReply } = await loadAiService({
      AI_PROVIDER: "gemini",
      AI_BASE_URL: "https://generativelanguage.googleapis.com/v1beta",
    });
    const result = await generateAssistantReply({
      userMessage: "Design a study plan",
      history: [{ role: "user", content: "Design a study plan" }],
      systemPrompt: "You are helpful.",
    });

    expect(result.content).toBe("First part\n\nsecond part");
    expect(fetch).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse(fetch.mock.calls[1][1].body);
    expect(secondBody.contents.at(-2)).toMatchObject({
      role: "model",
      parts: [{ text: "First part" }],
    });
    expect(secondBody.contents.at(-1).parts[0].text).toContain("Continue");
  });
});
