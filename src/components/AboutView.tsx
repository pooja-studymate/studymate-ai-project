import React, { useState } from "react";
import { Cpu, GraduationCap, Lock, Server, Terminal } from "lucide-react";

export const AboutView: React.FC = () => {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="space-y-6">
      {/* IT Club Project Presentation */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6">
            <p className="text-xs font-medium text-cyan-600 dark:text-cyan-300">
              IT Club Exhibition Project · Educational AI Platform
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              About StudyMate AI
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              StudyMate AI is built to help both school and college students learn effectively
              through interactive artificial intelligence. Instead of giving flat answers, its
              Interactive Mentor adapts to the learner's level, breaks down difficult topics step by
              step, speaks naturally in English, and reinforces memory with quizzes and flashcards.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Designed for our IT Club exhibition, the project demonstrates full-stack React +
              TypeScript engineering, Web Speech voice interaction, and secure server-side Gemini
              API integration.
            </p>
          </div>

          <div className="relative min-h-[240px] bg-slate-900 lg:col-span-6">
            {!imgError ? (
              <img
                src="/src/assets/images/it_club_showcase_1797523353992.jpg"
                alt="Students collaborating at an IT Club computer lab"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-violet-950 to-cyan-950 p-8">
                <GraduationCap className="h-12 w-12 text-cyan-300" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Architecture Cards */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
          <Cpu className="h-5 w-5 text-cyan-500" />
          <h2 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
            Frontend & Voice Layer
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            React 19, TypeScript, Tailwind CSS v4, Web Speech API (en-US recognition + speech
            synthesis), and local browser persistence for tasks, chats, and quiz history.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
          <Server className="h-5 w-5 text-violet-500" />
          <h2 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
            Express Server Proxy
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Node.js + Express backend handles `/api/chat`, `/api/voice-tutor`, `/api/quiz`, and
            `/api/summarize` using the official `@google/genai` Interactions API.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
          <Lock className="h-5 w-5 text-emerald-500" />
          <h2 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
            Privacy & API Security
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            `GEMINI_API_KEY` stays strictly in server environment variables (`process.env`). Raw
            microphone audio is never stored, and Demo Mode works safely offline.
          </p>
        </div>
      </section>

      {/* Setup, Environment Variables & Deployment Guide */}
      <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-center gap-2">
          <Terminal className="h-5 w-5 text-cyan-500" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Setup, Environment Variables & Deployment Guide
          </h2>
        </div>

        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              1. Local Installation & Environment Setup
            </h3>
            <p>
              Install project packages, create a local <code className="font-mono">.env</code> file
              from <code className="font-mono">.env.example</code>, and add your free Google AI
              Studio API key:
            </p>
            <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs text-cyan-200 dark:border-slate-800">
{`npm install
# Create .env with:
GEMINI_API_KEY="your_gemini_api_key"

# Start development server on port 3000:
npm run dev`}
            </pre>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              2. Production Build & Free-Tier Deployment
            </h3>
            <p>
              Build the optimized frontend bundle and run the Express server directly from your
              project folder (for example on Google Cloud Run free tier or a local campus server):
            </p>
            <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs text-cyan-200 dark:border-slate-800">
{`npm run build
NODE_ENV=production npm start

# Or deploy directly from your local folder to Cloud Run:
gcloud run deploy studymate-ai --source . --set-env-vars GEMINI_API_KEY=your_key`}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
};
