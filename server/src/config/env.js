import dotenv from "dotenv";

dotenv.config();

const requiredInProduction = ["MONGO_URI", "JWT_SECRET", "CLIENT_URL"];
const aiProvider = (process.env.AI_PROVIDER || "mock").trim().toLowerCase();
const DEFAULT_AI_WEB_SEARCH_TIMEOUT_MS = 20000;
const DEFAULT_AI_TEXT_TIMEOUT_MS = 20000;
const DEFAULT_AI_MAX_OUTPUT_TOKENS = 2048;
const DEFAULT_AI_IMAGE_MODEL = "gemini-3.1-flash-lite-image";
const DEFAULT_IMAGE_PROVIDER = "gemini";

function positiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const aiProviderDefaults = {
  mock: {
    baseUrl: "https://api.openai.com/v1",
    model: "",
  },
  openai: {
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-5",
  },
  openrouter: {
    baseUrl: "https://openrouter.ai/api/v1",
    model: "",
  },
  groq: {
    baseUrl: "https://api.groq.com/openai/v1",
    model: "openai/gpt-oss-120b",
  },
  deepseek: {
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-v4-flash",
  },
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-3.1-flash-lite",
  },
};

const selectedAiDefaults =
  aiProviderDefaults[aiProvider] || aiProviderDefaults.openai;

export const env = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrl:
    process.env.CLIENT_URL ||
    process.env.URL ||
    process.env.DEPLOY_PRIME_URL ||
    "http://localhost:5173",
  aiProvider,
  aiBaseUrl: process.env.AI_BASE_URL || selectedAiDefaults.baseUrl,
  aiApiKey:
    process.env.AI_API_KEY ||
    (aiProvider === "groq" ? process.env.GROQ_API_KEY : "") ||
    (aiProvider === "deepseek" ? process.env.DEEPSEEK_API_KEY : "") ||
    (aiProvider === "gemini" ? process.env.GEMINI_API_KEY : "") ||
    "",
  aiModel: process.env.AI_MODEL || selectedAiDefaults.model,
  aiImageModel: process.env.AI_IMAGE_MODEL || DEFAULT_AI_IMAGE_MODEL,
  imageProvider: (process.env.IMAGE_PROVIDER || DEFAULT_IMAGE_PROVIDER)
    .trim()
    .toLowerCase(),
  pollinationsApiKey: process.env.POLLINATIONS_API_KEY || "",
  pollinationsBaseUrl:
    process.env.POLLINATIONS_BASE_URL || "https://gen.pollinations.ai",
  aiWebSearch: process.env.AI_WEB_SEARCH === "true",
  aiWebSearchTimeoutMs: positiveNumber(
    process.env.AI_WEB_SEARCH_TIMEOUT_MS,
    DEFAULT_AI_WEB_SEARCH_TIMEOUT_MS,
  ),
  aiTextTimeoutMs: positiveNumber(
    process.env.AI_TEXT_TIMEOUT_MS,
    DEFAULT_AI_TEXT_TIMEOUT_MS,
  ),
  aiMaxOutputTokens: positiveNumber(
    process.env.AI_MAX_OUTPUT_TOKENS,
    DEFAULT_AI_MAX_OUTPUT_TOKENS,
  ),
  uploadDir:
    process.env.UPLOAD_DIR ||
    (process.env.NETLIFY || process.env.VERCEL
      ? "/tmp/nexia-ai-uploads"
      : "uploads"),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB || 8),
  isProduction: process.env.NODE_ENV === "production",
  isTest: process.env.NODE_ENV === "test",
};

export function validateEnv() {
  if (env.isTest) return;

  const missing = requiredInProduction.filter((key) => !process.env[key]);
  const usingPlaceholders =
    env.mongoUri.includes("USERNAME:PASSWORD") ||
    env.jwtSecret === "replace_with_a_long_random_secret";

  if (env.isProduction && (missing.length || usingPlaceholders)) {
    throw new Error(
      `Missing or unsafe production environment values: ${missing.join(", ")}`,
    );
  }

  if (!env.mongoUri || env.mongoUri.includes("USERNAME:PASSWORD")) {
    console.warn(
      "MONGO_URI is using a placeholder. Add your MongoDB Atlas URI before using the live database.",
    );
  }
}
