# StudyMate AI

**Learn Smarter. Think Bigger. Achieve More.**

An educational AI web application built for school and college students as an IT Club exhibition project. Powered by React, TypeScript, Tailwind CSS, Express, and the Google Gemini API (`@google/genai` Interactions API).

## Features

- **Dual Learning Modes**: Switch seamlessly between **School Mode** (step-by-step, accessible explanations across Mathematics, Science, English, Computer Science, Social Studies, General Knowledge) and **College Mode** (technical depth across Programming, Engineering, Business Studies, Mathematics, Physics, Chemistry, Research & Academic Writing).
- **AI Tutor**: Real-time streaming Gemini chatbot with subject context, conversation history, education-level adaptation, and suggested prompts.
- **Quiz Lab**: Dynamic multiple-choice quiz generator with configurable subject, topic, difficulty, question count, answer explanations, and score tracking.
- **Notes AI**: Paste or upload `.txt`/`.md` notes to generate summaries, key takeaways, revision Q&A, and interactive flip flashcards.
- **Study Planner**: Create daily goals, deadlines, priorities, track completion progress, and maintain a study streak.
- **Demo Mode Fallback**: Sample data and local demo mode remain available if the Gemini API key is unconfigured or offline.

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   GEMINI_API_KEY="your_gemini_api_key_here"
   ```
   > Never expose `GEMINI_API_KEY` in client-side code (`VITE_*`). All Gemini SDK calls run securely inside `server.ts`.

3. **Run in development**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Build and run for production**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Free-Tier Deployment Guidance

- **AI API**: Google AI Studio Gemini API free tier (`gemini-4-hydrogen`).
- **Hosting Options**:
  - **Google Cloud Run**: Deploy directly from your local project folder using `gcloud run deploy --source .` with `GEMINI_API_KEY` configured as a runtime secret or environment variable.
  - **Self-Hosted / Campus Server**: Build the static bundle (`npm run build`) and serve the full-stack Express app on port `3000` with `NODE_ENV=production npm start`.
