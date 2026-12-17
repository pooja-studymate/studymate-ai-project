import React, { useState } from "react";
import { BookOpen, GraduationCap, Lock, Mail, User, X } from "lucide-react";
import type { LearningMode, StudentProfile } from "../types/study";
import { createGuestProfile, loginStudent, registerStudent } from "../utils/storage";

interface AuthModalProps {
  initialTab?: "login" | "register";
  defaultMode?: LearningMode;
  onClose: () => void;
  onAuthenticated: (profile: StudentProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialTab = "register",
  defaultMode = "school",
  onClose,
  onAuthenticated,
}) => {
  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<LearningMode>(defaultMode);
  const [gradeOrMajor, setGradeOrMajor] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (tab === "register") {
      const res = registerStudent({ name, email, password, mode, gradeOrMajor });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.profile);
    } else {
      const res = loginStudent(email, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.profile);
    }
  };

  const handleGuest = (chosenMode: LearningMode) => {
    const profile = createGuestProfile(chosenMode);
    onAuthenticated(profile);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700/80 dark:bg-slate-900/95">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5">
          <h2
            id="auth-modal-title"
            className="font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {tab === "register" ? "Create Student Profile" : "Welcome Back"}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Profiles and study progress are saved locally in your browser.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setError("");
            }}
            className={`rounded-lg py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === "register"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setError("");
            }}
            className={`rounded-lg py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === "login"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Sign In
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === "register" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Maya Lin"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Select Learning Mode
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMode("school")}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                      mode === "school"
                        ? "border-cyan-500 bg-cyan-500/10 text-slate-900 dark:text-white"
                        : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <BookOpen className="h-4 w-4 shrink-0 text-cyan-500" />
                    <div>
                      <div className="text-xs font-semibold">School Mode</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Grades 6–12</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("college")}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                      mode === "college"
                        ? "border-violet-500 bg-violet-500/10 text-slate-900 dark:text-white"
                        : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <GraduationCap className="h-4 w-4 shrink-0 text-violet-500" />
                    <div>
                      <div className="text-xs font-semibold">College Mode</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">University</div>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {mode === "college" ? "Major / Program" : "Grade Level"}
                </label>
                <input
                  type="text"
                  value={gradeOrMajor}
                  onChange={(e) => setGradeOrMajor(e.target.value)}
                  placeholder={mode === "college" ? "B.Sc. Computer Science" : "Grade 10"}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@school.edu"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-95"
          >
            {tab === "register" ? "Create Profile & Enter" : "Sign In"}
          </button>
        </form>

        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="mb-2.5 text-center text-xs text-slate-500 dark:text-slate-400">
            Instant IT Club Demo Access (no signup required)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleGuest("school")}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-cyan-500 hover:text-cyan-600 dark:border-slate-700 dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-cyan-300"
            >
              Demo: School Mode
            </button>
            <button
              type="button"
              onClick={() => handleGuest("college")}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-violet-500 hover:text-violet-600 dark:border-slate-700 dark:text-slate-200 dark:hover:border-violet-400 dark:hover:text-violet-300"
            >
              Demo: College Mode
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
