import React, { useState } from "react";
import { BookOpen, GraduationCap, LogOut, Save } from "lucide-react";
import type { LearningMode, StudentProfile } from "../types/study";

interface ProfileViewProps {
  profile: StudentProfile;
  demoMode: boolean;
  onUpdateProfile: (updated: StudentProfile) => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onSignOut: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  demoMode,
  onUpdateProfile,
  onToggleDemoMode,
  onSignOut,
}) => {
  const [name, setName] = useState(profile.name);
  const [gradeOrMajor, setGradeOrMajor] = useState(profile.gradeOrMajor);
  const [mode, setMode] = useState<LearningMode>(profile.mode);
  const [dailyGoalTasks, setDailyGoalTasks] = useState(profile.dailyGoalTasks);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      name: name.trim() || profile.name,
      gradeOrMajor: gradeOrMajor.trim() || profile.gradeOrMajor,
      mode,
      dailyGoalTasks: Math.min(20, Math.max(1, Number(dailyGoalTasks) || 3)),
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Student Profile
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {profile.email} · {profile.isGuest ? "Demo Guest Session" : "Local Student Account"} ·{" "}
              <span className="font-mono tabular-nums">{profile.streakDays}-day streak</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {mode === "college" ? "Major / University Program" : "School Grade / Track"}
              </label>
              <input
                type="text"
                value={gradeOrMajor}
                onChange={(e) => setGradeOrMajor(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Active Learning Mode
            </span>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("school")}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                  mode === "school"
                    ? "border-cyan-500 bg-cyan-500/10"
                    : "border-slate-200 dark:border-slate-700"
                }`}
              >
                <BookOpen className="h-5 w-5 text-cyan-500" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">School Mode</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Simple language & step-by-step clarity
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode("college")}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                  mode === "college"
                    ? "border-violet-500 bg-violet-500/10"
                    : "border-slate-200 dark:border-slate-700"
                }`}
              >
                <GraduationCap className="h-5 w-5 text-violet-500" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">College Mode</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Technical depth & academic examples
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Daily Task Goal
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={dailyGoalTasks}
                onChange={(e) => setDailyGoalTasks(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-950">
                <div>
                  <span className="block text-xs font-semibold text-slate-900 dark:text-white">
                    Demo Mode (Offline Sample AI)
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    Use sample data when API is unavailable
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={demoMode}
                  onChange={(e) => onToggleDemoMode(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-cyan-500"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
            >
              <Save className="h-4 w-4" />
              Save Profile Settings
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
