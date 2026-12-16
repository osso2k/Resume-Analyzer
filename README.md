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

- Node.js 20 or newer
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
   cp .env.example .env
   ```

4. Edit `.env` and provide your OpenRouter credentials and model identifier. Keep the API key on the server and out of source control.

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
