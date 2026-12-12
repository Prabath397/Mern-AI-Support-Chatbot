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
- `IMAGE_PROVIDER`
- `AI_IMAGE_MODEL`
- `POLLINATIONS_API_KEY`
- `POLLINATIONS_BASE_URL`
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

### 1. Create a Gemini API key

1. Open [Google AI Studio](https://aistudio.google.com/app/apikey) and sign in.
2. Select **Create API key**, choose an existing Google Cloud project or create one, and copy the key.
3. Keep the key server-side. Do not put it in a `VITE_*` variable, client source code, Git, or screenshots.
4. Confirm that the selected project and account have access to the Gemini image model. Availability and billing can vary by region and account.

### 2. Configure Vercel

Import the repository into Vercel with the repository root as the project root. In **Project Settings > Environment Variables**, add these variables for **Production** (and Preview if you test previews):

```env
NODE_ENV=production
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/<database>?retryWrites=true&w=majority
JWT_SECRET=<long-random-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=https://your-project.vercel.app
AI_PROVIDER=gemini
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta
GEMINI_API_KEY=<key-from-google-ai-studio>
AI_MODEL=gemini-3.1-flash-lite
IMAGE_PROVIDER=gemini
AI_IMAGE_MODEL=gemini-3.1-flash-lite-image
AI_WEB_SEARCH=false
AI_TEXT_TIMEOUT_MS=60000
AI_MAX_OUTPUT_TOKENS=4096
```

`AI_API_KEY` can be used instead of `GEMINI_API_KEY`. Do not set both to different keys. `VITE_API_BASE_URL` is optional because the client defaults to `/api` on Vercel.

Click **Redeploy** after changing environment variables. Test `https://your-project.vercel.app/api/health`, then log in and send a prompt such as `Create a square illustration of a red bicycle in a studio`. The generated image appears as an assistant attachment. Vercel function storage is temporary, so move uploads to object storage for durable history.

### 3. Rotate exposed credentials

The credentials currently present in the local environment file should be treated as exposed. Revoke or replace the shown Gemini key in Google AI Studio, rotate the MongoDB database-user password in Atlas, generate a new long random `JWT_SECRET`, update local `.env` files and Vercel Environment Variables, then redeploy and verify health and login.

Use your deployed Vercel URL for `CLIENT_URL`, for example:

```env
CLIENT_URL=https://your-site-name.vercel.app
```

`VITE_API_BASE_URL` is optional on Vercel because the client defaults to `/api` in production.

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

For Gemini, set:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_key
AI_MODEL=gemini-3.1-flash-lite
```

For Gemini image generation, keep the chat model and add the image model:

```env
AI_PROVIDER=gemini
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta
GEMINI_API_KEY=your_gemini_key
AI_MODEL=gemini-3.1-flash-lite
IMAGE_PROVIDER=gemini
AI_IMAGE_MODEL=gemini-3.1-flash-lite-image
```

The server uses `AI_MODEL` for normal chat and `AI_IMAGE_MODEL` for `POST /api/chat/image`. Generated image bytes are stored as assistant attachments and reused through the existing authenticated attachment download endpoint.

To use Pollinations for image generation while keeping Gemini for chat, set:

```env
AI_PROVIDER=gemini
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta
GEMINI_API_KEY=your_gemini_key
AI_MODEL=gemini-3.1-flash-lite
IMAGE_PROVIDER=pollinations
POLLINATIONS_API_KEY=your_pollinations_key
POLLINATIONS_BASE_URL=https://gen.pollinations.ai
AI_IMAGE_MODEL=zimage
```

Pollinations image generation uses the OpenAI-compatible `/v1/images/generations` endpoint with base64 image output. Reference-image generation/editing remains provider-dependent.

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
