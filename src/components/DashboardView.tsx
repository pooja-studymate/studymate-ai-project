import React, { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  FileText,
  Flame,
  GraduationCap,
  HelpCircle,
  MessageSquare,
  Mic,
  Target,
} from "lucide-react";
import type {
  ActiveView,
  ActivityItem,
  NoteDeck,
  QuizAttempt,
  StudentProfile,
  StudyTask,
} from "../types/study";
import { MODE_CONFIG } from "../data/studyConfig";

interface DashboardViewProps {
  profile: StudentProfile;
  tasks: StudyTask[];
  quizzes: QuizAttempt[];
  notes: NoteDeck[];
  activities: ActivityItem[];
  onNavigate: (view: ActiveView) => void;
  onToggleTask: (taskId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  tasks,
  quizzes,
  notes,
  activities,
  onNavigate,
  onToggleTask,
}) => {
  const [bannerErr, setBannerErr] = useState(false);

  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalTasks = tasks.length;
  const avgQuizScore =
    quizzes.length > 0
      ? Math.round(quizzes.reduce((sum, q) => sum + q.percentage, 0) / quizzes.length)
      : 0;
  const modeInfo = MODE_CONFIG[profile.mode];
  const pendingTasks = tasks.filter((t) => !t.completed).slice(0, 4);

  // Weekly activity distribution across recent quizzes & tasks (real computed metrics)
  const chartBars = [
    { label: "Tutor", count: activities.filter((a) => a.type === "tutor").length },
    { label: "Quizzes", count: quizzes.length },
    { label: "Notes", count: notes.length },
    { label: "Done Tasks", count: completedTasks },
    { label: "Pending", count: tasks.length - completedTasks },
  ];
  const maxBar = Math.max(1, ...chartBars.map((b) => b.count));

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-cyan-700 dark:text-cyan-300">
                {modeInfo.label}
              </span>
              <span aria-hidden="true">·</span>
              <span>{profile.gradeOrMajor}</span>
              <span aria-hidden="true">·</span>
              <span>{modeInfo.subjects.length} Subjects</span>
            </div>

            <h1
              className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
              style={{ textWrap: "balance" }}
            >
              Welcome back, {profile.name}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Learn Smarter. Think Bigger. Achieve More. Choose a study tool below or start a
              spoken mentor session in {modeInfo.label}.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate("voice-tutor")}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-xs font-semibold text-white shadow-md transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
              >
                <Mic className="h-4 w-4" />
                Open Voice AI Tutor
              </button>
              <button
                type="button"
                onClick={() => onNavigate("quiz")}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 whitespace-nowrap shrink-0"
              >
                Practice Quiz
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="relative min-h-[180px] bg-slate-900 lg:col-span-5">
            {!bannerErr ? (
              <img
                src="/src/assets/images/studymate_hero_banner_1797523352846.jpg"
                alt="StudyMate AI workspace desk"
                referrerPolicy="no-referrer"
                onError={() => setBannerErr(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-violet-950 to-cyan-950 p-6">
                <GraduationCap className="h-10 w-10 text-cyan-300" />
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-slate-900/40 lg:to-transparent" />
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Study Streak</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {profile.streakDays} {profile.streakDays === 1 ? "day" : "days"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Goal: {profile.dailyGoalTasks} tasks/day
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tasks Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {completedTasks} / {totalTasks}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}% planner progress
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Quiz Average</span>
            <Target className="h-4 w-4 text-cyan-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {quizzes.length > 0 ? `${avgQuizScore}%` : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {quizzes.length} {quizzes.length === 1 ? "attempt" : "attempts"} recorded
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Notes Saved</span>
            <BookOpen className="h-4 w-4 text-violet-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {notes.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Summaries & flashcard decks
          </p>
        </div>
      </section>

      {/* Quick Access Feature Cards */}
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Quick Access Tools
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[
            {
              view: "voice-tutor" as ActiveView,
              icon: Mic,
              title: "Voice AI Tutor",
              desc: "Speak questions & hear natural mentor answers.",
            },
            {
              view: "tutor" as ActiveView,
              icon: MessageSquare,
              title: "AI Chat Tutor",
              desc: "Detailed written tutoring & code walkthroughs.",
            },
            {
              view: "quiz" as ActiveView,
              icon: HelpCircle,
              title: "Quiz Lab",
              desc: "Generate MCQs with instant explanations.",
            },
            {
              view: "notes" as ActiveView,
              icon: FileText,
              title: "Notes AI",
              desc: "Turn notes into summaries & flashcards.",
            },
            {
              view: "planner" as ActiveView,
              icon: CalendarCheck,
              title: "Study Planner",
              desc: "Manage goals, deadlines & study streaks.",
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.view}
                type="button"
                onClick={() => onNavigate(tool.view)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white/80 p-5 text-left backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-cyan-500/70 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-cyan-400/60"
              >
                <div>
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/15 to-cyan-500/15 text-cyan-600 dark:text-cyan-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {tool.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {tool.desc}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-cyan-600 group-hover:underline dark:text-cyan-300">
                  Open
                  <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Learning Activity Overview + Upcoming Tasks + Recent Activity */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md lg:col-span-5 dark:border-slate-800 dark:bg-slate-900/60">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Learning Activity Overview
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Live workspace counts across your active profile
          </p>

          <div className="mt-6 space-y-3.5">
            {chartBars.map((bar) => {
              const pct = Math.round((bar.count / maxBar) * 100);
              return (
                <div key={bar.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {bar.label}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {bar.count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 transition-all duration-300"
                      style={{ width: `${Math.max(bar.count > 0 ? 10 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md lg:col-span-7 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Priority Study Queue
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("planner")}
              className="text-xs font-medium text-cyan-600 hover:underline dark:text-cyan-300 whitespace-nowrap"
            >
              View Planner
            </button>
          </div>

          {pendingTasks.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                All planned study tasks are complete.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("planner")}
                className="mt-3 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
              >
                Add New Goal
              </button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-200/80 dark:divide-slate-800">
              {pendingTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between gap-3 py-3">
                  <label className="flex min-w-0 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => onToggleTask(task.id)}
                      className="h-4 w-4 rounded border-slate-300 text-cyan-500 focus:ring-cyan-500"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {task.subject} · {task.minutes} min · Due {task.deadline}
                      </p>
                    </div>
                  </label>
                  <span className="text-xs font-medium capitalize text-slate-500 dark:text-slate-400">
                    {task.priority}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 border-t border-slate-200/80 pt-5 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Recent Activity
            </h3>
            {activities.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Your tutor sessions, completed quizzes, and saved notes will appear here.
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {activities.slice(0, 4).map((act) => (
                  <li
                    key={act.id}
                    className="flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300"
                  >
                    <span className="truncate">
                      <strong className="font-medium text-slate-900 dark:text-white">
                        {act.title}
                      </strong>{" "}
                      — {act.detail}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                      {new Date(act.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
