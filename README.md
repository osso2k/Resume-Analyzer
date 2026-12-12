# Resume Reviewer

Resume Reviewer gives job seekers a focused, role-specific read on their resume. It extracts PDF text in the browser, sends that text to a server-side analysis route, and presents structured feedback on ATS readability, voice, evidence, structure, and role alignment.

## Run locally

```sh
npm install
cp .env.example .env
# Add an OpenRouter key and model to .env
npm run dev
```

The analysis route uses the OpenRouter Chat Completions API. Configure `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` on the server. Keep the key out of client-side variables such as `VITE_*`. `APP_URL` is optional and is sent as OpenRouter request metadata.

```env
OPENROUTER_API_KEY=your_server_side_key
OPENROUTER_MODEL=provider/model-id
APP_URL=http://localhost:5173
```

Without these values, the interface remains available and displays a setup message when a review is submitted. Model availability and pricing depend on the model and provider selected in OpenRouter.

## Product flow

1. The user selects a PDF (up to 10 MB and 25 pages).
2. PDF.js extracts text locally in the browser. Scanned PDFs without a text layer are rejected with a clear message.
3. The extracted text and target role are posted to `/api/analyze`. The server validates input, applies a small per-IP request throttle, calls the configured OpenRouter model, and validates the structured response.
4. The report is kept in the current browser session. It is not written to an application database.

Only extracted resume text and the role information are sent to the configured model provider. Do not log request bodies or model prompts. For a public deployment, replace the in-memory throttle with a shared rate limiter and add the privacy, retention, and abuse controls appropriate to your hosting setup.

## Commands

```sh
npm run dev       # local development
npm run typecheck # TypeScript checks
npm run build     # production build
npm run start     # serve the production build
```
