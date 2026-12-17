# Resume Reviewer

Resume Reviewer helps job seekers understand how clearly their résumé speaks to a specific opportunity. Upload a PDF, add the target role and (optionally) the company and job description, then receive grounded, practical feedback to help refine your story.

The app extracts résumé text in the browser and sends that text with the role details to an AI model through OpenRouter. Standard review uses one model request and checks that quoted excerpts occur in the source. The review includes an overall readiness score and feedback on ATS compatibility, tone and style, content, structure, and skills. Each score uses a rubric with visible explanations. When a job description is provided, the report also compares selected requirements with evidence in the résumé. Scores are heuristic guidance, not a prediction of hiring outcomes. Review data is kept in the current browser session.

## Screenshots

### Landing page

Explore the product’s approach and start a résumé review.

![Resume Reviewer landing page](public/screenshots/resume-reviewer-landing.png)

### Upload and role details

Add the role you are targeting, optionally provide company and job description details, and upload a PDF résumé.

![Resume Reviewer upload page](public/screenshots/resume-reviewer-upload.png)

### Review results

See an overall readiness score and specific feedback grouped into review areas.

![Resume Reviewer results page](public/screenshots/resume-reviewer-review.png)

## Run locally

### Requirements

- Node.js 22 or newer
- An OpenRouter API key and a model available through OpenRouter

### Setup

1. Clone the repository and enter the project directory.

   ```bash
   git clone <repository-url>
   cd ResumeReviewer
   ```

2. Install dependencies.

   ```bash
   npm install
   ```

3. Create a local environment file from the example.

   ```bash
   cp .env.example .env.local
   ```

4. Edit `.env.local` and provide the required credentials. Keep server keys out of client-prefixed variables and source control.

   ```dotenv
   OPENROUTER_API_KEY=your_openrouter_api_key
   OPENROUTER_MODEL=openai/gpt-oss-120b
   APP_URL=http://localhost:5173
   ```

   The default `openai/gpt-oss-120b` model supports structured JSON output and a large completion limit. Standard review uses one model request; set `REVIEW_VERIFICATION_MODE=deep` to add a second request that checks the draft findings. Deep review can take longer and incur additional provider charges.

5. Start the development server.

   ```bash
   npm run dev
   ```

6. Open the local URL printed by Vite (usually <http://localhost:5173>).

To create a production build, run `npm run build`. To run the generated server build, use `npm start`.

To check the analysis helpers, run `node --test tests/*.test.mjs`. Run `npm run typecheck` to check TypeScript.

## Deploy to Vercel

This project uses React Router server rendering and the Vercel React Router preset. Import the Git repository into Vercel and keep the detected React Router framework, build command (`npm run build`), and install command (`npm install`). The analysis endpoint is configured for a 120-second function duration so the model request and optional verification can finish.

Before a production deployment:

1. Apply every SQL migration in `supabase/migrations` to the production Supabase project.
2. Add these environment variables in Vercel. Mark every secret as **Secret**; never prefix a secret with `VITE_`.

   | Variable | Vercel exposure | Purpose |
   | --- | --- | --- |
   | `OPENROUTER_API_KEY` | Secret | Server-to-server model access |
   | `SUPABASE_SECRET_KEY` | Secret | Server-only review access and entitlement operations |
   | `GUEST_TOKEN_SECRET` | Secret | Signs guest review cookies; use a random value with at least 32 bytes of entropy |
   | `IP_HASH_SECRET` | Secret | One-way IP hashing; use a separate random value with at least 32 bytes of entropy |
   | `VITE_SUPABASE_URL` | Public config | Supabase project URL used by the browser and server |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Public config | Supabase publishable/anon key; this is designed to be public and must be protected by RLS |
   | `OPENROUTER_MODEL` | Config | Model identifier available to your OpenRouter account |
   | `APP_URL` | Config | The deployed HTTPS origin, such as `https://your-domain.com` |
   | `REVIEW_VERIFICATION_MODE` | Config | Use `standard` initially; `deep` adds another model call and cost |

3. In Supabase Auth, set the production Site URL and add `https://your-domain.com/auth/callback` to allowed redirect URLs. In Google Cloud OAuth, use Supabase’s OAuth callback URL as the authorized redirect URI; the browser then returns to the app callback above.
4. Deploy a Vercel Preview first and verify sign-in, guest review limits, account review limits, analysis, and response security headers before promoting it to production.

`.env.local`, `.env`, and other local environment files are ignored by Git. The public Supabase publishable key is expected in the browser; `OPENROUTER_API_KEY`, `SUPABASE_SECRET_KEY`, `GUEST_TOKEN_SECRET`, and `IP_HASH_SECRET` are only read by server code. The database access limits are enforced by the Supabase RPC and usage tables, not by the browser. Add Vercel Firewall rate limits for `/api/analyze` and `/api/review-access` before opening the site to broad public traffic.

## How to use

1. Choose **Begin a review** from the landing page.
2. Enter the target role. Company name and job description are optional, but adding the job description helps tailor the feedback.
3. Upload a résumé as a PDF (up to 10 MB), then select **Review my resume**.
4. Read the overall readiness score and the notes across ATS, tone and style, content, structure, and skills. Use the suggestions that best reflect your experience to guide your edits.
5. Start another review for a different role with **New review**.

The résumé text is sent to the configured AI provider to generate the analysis. Do not upload information you are not comfortable sharing with that provider. Results are stored in the browser session and may not be available after that session ends.

## Tech stack

- React 19 and TypeScript
- React Router 7
- Vite
- Tailwind CSS 4
- PDF.js for PDF text extraction
- React Dropzone for file upload interactions
- OpenRouter for AI-generated résumé feedback
