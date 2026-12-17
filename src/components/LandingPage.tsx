import React, { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Check,
  FileText,
  GraduationCap,
  HelpCircle,
  MessageSquare,
  Mic,
  Moon,
  Sun,
} from "lucide-react";
import type { LearningMode, ThemeMode } from "../types/study";
import { MODE_CONFIG } from "../data/studyConfig";

interface LandingPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAuth: (tab: "login" | "register", mode?: LearningMode) => void;
  onQuickGuest: (mode: LearningMode) => void;
  onOpenAbout: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  theme,
  onToggleTheme,
  onOpenAuth,
  onQuickGuest,
  onOpenAbout,
}) => {
  const [previewMode, setPreviewMode] = useState<LearningMode>("school");
  const [heroImgError, setHeroImgError] = useState(false);

  const activeConfig = MODE_CONFIG[previewMode];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070B18] dark:text-slate-100">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#070B18]/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
          >
            StudyMate AI
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
            <a
              href="#features"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Features
            </a>
            <a
              href="#modes"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Learning Modes
            </a>
            <a
              href="#voice-tutor"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Voice Tutor
            </a>
            <button
              type="button"
              onClick={onOpenAbout}
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              IT Club
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth("register")}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-medium tracking-wide text-cyan-700 dark:text-cyan-300">
                School & College Learning Platform · Gemini Powered
              </p>

              <h1
                className="mt-3 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white"
                style={{ textWrap: "balance" }}
              >
                Learn Smarter. Think Bigger. Achieve More.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Your interactive AI learning partner for school fundamentals and college mastery.
                Speak with the Voice AI Tutor, generate practice quizzes, convert lecture notes into
                flashcards, and organize your study schedule in one workspace.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onQuickGuest(previewMode)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                >
                  Launch Workspace
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth("login")}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:hover:border-cyan-400 whitespace-nowrap shrink-0"
                >
                  Sign In / Register
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label="Toggle color theme"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-violet-600" />}
                  {theme === "dark" ? "Light Mode" : "Dark Mode"}
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>13 Subjects Across 2 Modes</span>
                <span aria-hidden="true">·</span>
                <span>Voice + Text Mentor</span>
                <span aria-hidden="true">·</span>
                <span>Demo Fallback Ready</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-xl dark:border-slate-700/80">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/studymate_hero_banner_1797523352846.jpg"
                    alt="Modern architectural study desk with notebook and laptop"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[300px] flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-violet-950 to-cyan-950 p-8 text-center">
                    <GraduationCap className="h-12 w-12 text-cyan-300" />
                    <p className="mt-3 font-display text-lg font-semibold text-white">
                      StudyMate AI Workspace
                    </p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                <div className="absolute right-5 bottom-5 left-5 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-cyan-300">
                      Interactive Mentor · English Voice & Text
                    </p>
                    <p className="mt-1 font-display text-base font-semibold text-white">
                      Your AI Learning Partner. Speak, Explore, Grow.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* School vs College Learning Modes */}
        <section id="modes" className="border-t border-slate-200/80 py-16 dark:border-slate-800/80">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
                  Two Tailored Learning Modes
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                  Switch effortlessly between foundational clarity for school classes and deeper
                  technical rigor for university coursework.
                </p>
              </div>

              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setPreviewMode("school")}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    previewMode === "school"
                      ? "bg-cyan-500 text-slate-950"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  School Mode
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("college")}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    previewMode === "college"
                      ? "bg-violet-600 text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  College Mode
                </button>
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md lg:col-span-7 dark:border-slate-800 dark:bg-slate-900/60">
                <p className="text-xs font-medium text-cyan-600 dark:text-cyan-300">
                  {activeConfig.audience}
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                  {activeConfig.label} Curriculum
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  {activeConfig.explanationStyle}
                </p>

                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {activeConfig.subjects.map((subject) => (
                    <div
                      key={subject}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200"
                    >
                      <Check className="h-4 w-4 shrink-0 text-cyan-500" />
                      <span className="truncate">{subject}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md lg:col-span-5 dark:border-slate-800 dark:bg-slate-900/60">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Start in {activeConfig.label}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Every tool—from Voice AI Tutor prompts to Quiz Lab difficulty and Notes AI
                    flashcards—adapts automatically to your active learning mode.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onQuickGuest(previewMode)}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 whitespace-nowrap"
                  >
                    Enter {activeConfig.shortLabel} Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth("register", previewMode)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-violet-500 dark:border-slate-700 dark:text-slate-200 whitespace-nowrap"
                  >
                    Create Student Account
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Modules */}
        <section id="features" className="border-t border-slate-200/80 py-16 dark:border-slate-800/80">
          <div className="mx-auto max-w-7xl px-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Everything Students Need in One Platform
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Built with clean separation between UI, local study storage, and server-side Gemini AI.
            </p>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  id: "voice-tutor",
                  icon: Mic,
                  title: "Voice AI Tutor",
                  desc: "Speak naturally in English (en-US), inspect live editable transcripts, hear concise spoken mentor feedback, and review step-by-step explanations.",
                },
                {
                  icon: MessageSquare,
                  title: "AI Study Chat",
                  desc: "Streaming text tutoring across all School and College subjects with persistent conversation threads and curated starter questions.",
                },
                {
                  icon: HelpCircle,
                  title: "Quiz Lab",
                  desc: "Generate custom multiple-choice quizzes by subject, topic, and difficulty with instant scoring and detailed answer rationales.",
                },
                {
                  icon: FileText,
                  title: "Notes AI",
                  desc: "Paste or upload lecture notes to extract concise summaries, key takeaways, revision Q&A, and interactive active-recall flashcards.",
                },
                {
                  icon: CalendarCheck,
                  title: "Study Planner",
                  desc: "Schedule daily goals, prioritize tasks with deadlines, track completion percentages, and build consistent study streaks.",
                },
                {
                  icon: GraduationCap,
                  title: "IT Club Exhibition Ready",
                  desc: "Includes complete setup docs, server-side API protection, light/dark themes, and Demo Mode sample data when offline.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    id={item.id}
                    className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md transition-transform hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/15 to-cyan-500/15 text-cyan-600 dark:text-cyan-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 py-8 dark:border-slate-800/80">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 text-xs text-slate-500 sm:flex-row dark:text-slate-400">
          <p>StudyMate AI · IT Club Educational Project</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onOpenAbout}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              About & Setup Guide
            </button>
            <button
              type="button"
              onClick={() => onQuickGuest("school")}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Open Demo Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
