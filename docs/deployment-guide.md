# Deployment Guide

## Netlify

This project can run on Netlify or Vercel. Netlify builds the Vite client and serves the Express API through `server/netlify/functions/api.js`.

Connect the repository in Netlify and use the checked-in `netlify.toml` settings:

- Build command: `npm ci --prefix server && npm ci --prefix client && npm run build --prefix client`
- Publish directory: `client/dist`
- Functions directory: `server/netlify/functions`

The app redirects `/api/*` to the Netlify function, so the frontend can use the same-site `/api` base URL in production.

## Environment Variables

Set these in Netlify.

Set:

- `NODE_ENV=production`
- `MONGO_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `CLIENT_URL`
- `AI_PROVIDER`
- `AI_BASE_URL`
- `AI_API_KEY`
- `GROQ_API_KEY`
- `DEEPSEEK_API_KEY`
- `GEMINI_API_KEY`
- `AI_MODEL`
- `AI_WEB_SEARCH`
- `AI_WEB_SEARCH_TIMEOUT_MS`
- `AI_TEXT_TIMEOUT_MS`
- `AI_MAX_OUTPUT_TOKENS`

Use your deployed Netlify site URL for `CLIENT_URL`, for example:

```env
CLIENT_URL=https://your-site-name.netlify.app
```

`VITE_API_BASE_URL` is optional on Netlify because the client defaults to `/api` in production. Set it only if you intentionally point the frontend at a different API URL.

## Vercel

The checked-in `vercel.json` builds the Vite client from `client/` and serves the Express API through `api/[...path].js`.

Set the same backend environment variables in Vercel. Use your Vercel site URL for `CLIENT_URL`, for example:

```env
CLIENT_URL=https://your-site-name.vercel.app
```

`VITE_API_BASE_URL` is optional on Vercel. The client routes through the same-site Vercel API function by default, including when this variable points to another `*.vercel.app` deployment. Set it only when intentionally using an API hosted outside Vercel.

## AI Provider

The default provider is `mock`. To connect OpenAI, set:

```env
AI_PROVIDER=openai
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=your_openai_api_key
AI_MODEL=gpt-5
AI_WEB_SEARCH=true
AI_WEB_SEARCH_TIMEOUT_MS=20000
AI_TEXT_TIMEOUT_MS=20000
AI_MAX_OUTPUT_TOKENS=2048
```

For DeepSeek, set:

```env
AI_PROVIDER=deepseek
AI_API_KEY=your_deepseek_key
AI_MODEL=deepseek-v4-flash
```

You can use `DEEPSEEK_API_KEY` instead of `AI_API_KEY` for DeepSeek. When `AI_PROVIDER=deepseek`, `AI_BASE_URL` defaults to `https://api.deepseek.com`.

For Groq, set:

```env
AI_PROVIDER=groq
GROQ_API_KEY=your_groq_key
AI_MODEL=openai/gpt-oss-120b
```

You can use `AI_API_KEY` instead of `GROQ_API_KEY` for Groq. When `AI_PROVIDER=groq`, `AI_BASE_URL` defaults to `https://api.groq.com/openai/v1`.

For OpenRouter, set:

```env
AI_PROVIDER=openrouter
AI_BASE_URL=https://openrouter.ai/api/v1
AI_API_KEY=your_openrouter_api_key
AI_MODEL=openai/gpt-oss-120b
```

When `AI_PROVIDER=openrouter`, `AI_BASE_URL` defaults to `https://openrouter.ai/api/v1`.

For Gemini, set:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_key
AI_MODEL=gemini-3.1-flash-lite
```

You can use `AI_API_KEY` instead of `GEMINI_API_KEY` for Gemini. When `AI_PROVIDER=gemini`, `AI_BASE_URL` defaults to `https://generativelanguage.googleapis.com/v1beta`.

Keep this only in backend hosting environment variables.

## Web Search

To let Nexia AI answer current-event questions with live web results, set these Netlify environment variables:

```env
AI_PROVIDER=openai
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=your_openai_api_key
AI_MODEL=gpt-5
AI_WEB_SEARCH=true
```

Web search is only used when `AI_PROVIDER=openai` and `AI_WEB_SEARCH=true`. Gemini uses the Gemini Generate Content API, while other providers continue to use the OpenAI-compatible chat completions path.

Netlify Functions have a strict request runtime limit. Keep AI timeouts comfortably below that limit so difficult web-search questions can fall back gracefully instead of becoming `502` or `504` gateway errors for remote users. The defaults are:

```env
AI_WEB_SEARCH_TIMEOUT_MS=20000
AI_TEXT_TIMEOUT_MS=20000
AI_MAX_OUTPUT_TOKENS=2048
```

## Attachments

Image OCR runs inside the backend with `tesseract.js` and the packaged English language data from `@tesseract.js-data/eng`. It does not require a paid OCR API. OCR extracts readable text from common image uploads and passes that text into the configured AI model.

When `AI_PROVIDER=gemini`, supported image, PDF, audio, and video attachments are also sent to Gemini as inline media so the model can reason about the actual file content. Other providers use extracted text only.

Netlify and Vercel Functions use temporary local storage. Uploaded attachments can be processed during a request, but stored attachment downloads are not durable across function instances. Move attachment storage to a cloud bucket if permanent downloads are required.
