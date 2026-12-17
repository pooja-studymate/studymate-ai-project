import React, { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  FileText,
  GraduationCap,
  HelpCircle,
  Info,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Sun,
  User,
  X,
} from "lucide-react";
import type {
  ActiveView,
  ActivityItem,
  ChatThread,
  LearningMode,
  NoteDeck,
  QuizAttempt,
  StudentProfile,
  StudyTask,
  ThemeMode,
  ToastMessage,
} from "./types/study";
import {
  createGuestProfile,
  loadDemoMode,
  loadSessionProfile,
  loadTheme,
  loadUserActivities,
  loadUserNotes,
  loadUserQuizzes,
  loadUserTasks,
  loadUserThreads,
  saveDemoMode,
  saveSessionProfile,
  saveTheme,
  saveUserActivities,
  saveUserNotes,
  saveUserQuizzes,
  saveUserTasks,
  saveUserThreads,
} from "./utils/storage";
import { LandingPage } from "./components/LandingPage";
import { AuthModal } from "./components/AuthModal";
import { DashboardView } from "./components/DashboardView";
import { VoiceTutorView } from "./components/VoiceTutorView";
import { AiTutorView } from "./components/AiTutorView";
import { QuizLabView } from "./components/QuizLabView";
import { NotesAiView } from "./components/NotesAiView";
import { StudyPlannerView } from "./components/StudyPlannerView";
import { ProfileView } from "./components/ProfileView";
import { AboutView } from "./components/AboutView";
import { ToastContainer } from "./components/ToastContainer";

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [profile, setProfile] = useState<StudentProfile | null>(() => loadSessionProfile());
  const [activeView, setActiveView] = useState<ActiveView>(() =>
    loadSessionProfile() ? "dashboard" : "landing"
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "register">("register");
  const [authDefaultMode, setAuthDefaultMode] = useState<LearningMode>("school");

  const [demoMode, setDemoMode] = useState<boolean>(() => loadDemoMode());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Per-user persisted workspace data
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [quizzes, setQuizzes] = useState<QuizAttempt[]>([]);
  const [notes, setNotes] = useState<NoteDeck[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    saveTheme(theme);
  }, [theme]);

  // Check server Gemini availability quietly on mount; if unconfigured, suggest Demo Mode gracefully
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data: { aiConfigured?: boolean }) => {
        if (data.aiConfigured === false && !loadDemoMode()) {
          setDemoMode(true);
          saveDemoMode(true);
        }
      })
      .catch(() => {
        // Offline or unreachable backend; keep current demoMode setting
      });
  }, []);

  // Load user-specific persisted workspace state whenever profile changes
  useEffect(() => {
    if (!profile) return;
    setThreads(loadUserThreads(profile.id));
    setQuizzes(loadUserQuizzes(profile.id));
    setNotes(loadUserNotes(profile.id));
    setTasks(loadUserTasks(profile.id, profile.mode));
    setActivities(loadUserActivities(profile.id));
  }, [profile?.id]);

  const notify = useCallback(
    (type: ToastMessage["type"], title: string, description?: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const logActivity = useCallback(
    (type: ActivityItem["type"], title: string, detail: string) => {
      if (!profile) return;
      const item: ActivityItem = {
        id: `act_${Date.now()}`,
        type,
        title,
        detail,
        timestamp: new Date().toISOString(),
      };
      setActivities((prev) => {
        const next = [item, ...prev].slice(0, 20);
        saveUserActivities(profile.id, next);
        return next;
      });
    },
    [profile]
  );

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const handleToggleDemoMode = (enabled: boolean) => {
    setDemoMode(enabled);
    saveDemoMode(enabled);
    notify(
      "info",
      enabled ? "Demo Mode enabled" : "Live Gemini API mode enabled",
      enabled
        ? "Sample educational responses and quizzes will be used."
        : "Requests will use the server-side Gemini API."
    );
  };

  const handleAuthenticated = (newProfile: StudentProfile) => {
    setProfile(newProfile);
    setAuthModalOpen(false);
    setActiveView("dashboard");
    notify("success", `Welcome, ${newProfile.name}`, `Signed in to ${newProfile.mode === "college" ? "College" : "School"} Mode.`);
  };

  const handleQuickGuest = (mode: LearningMode) => {
    const guest = createGuestProfile(mode);
    setProfile(guest);
    setActiveView("dashboard");
    notify(
      "info",
      `Entered ${mode === "college" ? "College" : "School"} Demo Workspace`,
      "You can switch modes or create a personal profile anytime."
    );
  };

  const handleSwitchMode = (nextMode: LearningMode) => {
    if (!profile || profile.mode === nextMode) return;
    const updated = { ...profile, mode: nextMode };
    setProfile(updated);
    saveSessionProfile(updated);
    notify(
      "info",
      `Switched to ${nextMode === "college" ? "College Mode" : "School Mode"}`,
      "Subjects and mentor explanations updated."
    );
  };

  const handleUpdateProfile = (updated: StudentProfile) => {
    setProfile(updated);
    saveSessionProfile(updated);
    notify("success", "Profile updated", "Your learning preferences have been saved.");
  };

  const handleSignOut = () => {
    saveSessionProfile(null);
    setProfile(null);
    setActiveView("landing");
    setMobileMenuOpen(false);
    notify("info", "Signed out");
  };

  const handleSaveThreads = (nextThreads: ChatThread[]) => {
    if (!profile) return;
    setThreads(nextThreads);
    saveUserThreads(profile.id, nextThreads);
  };

  const handleSaveAttempt = (attempt: QuizAttempt) => {
    if (!profile) return;
    const next = [attempt, ...quizzes];
    setQuizzes(next);
    saveUserQuizzes(profile.id, next);
  };

  const handleSaveDeck = (deck: NoteDeck) => {
    if (!profile) return;
    const next = [deck, ...notes];
    setNotes(next);
    saveUserNotes(profile.id, next);
  };

  const handleDeleteDeck = (id: string) => {
    if (!profile) return;
    const next = notes.filter((n) => n.id !== id);
    setNotes(next);
    saveUserNotes(profile.id, next);
  };

  const handleAddTask = (taskInput: Omit<StudyTask, "id" | "createdAt" | "completed">) => {
    if (!profile) return;
    const newTask: StudyTask = {
      ...taskInput,
      id: `task_${Date.now()}`,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    const next = [newTask, ...tasks];
    setTasks(next);
    saveUserTasks(profile.id, next);
    logActivity("planner", "Task Scheduled", newTask.title);
    notify("success", "Study task added", newTask.title);
  };

  const handleToggleTask = (id: string) => {
    if (!profile) return;
    let toggledTask: StudyTask | undefined;
    const next = tasks.map((t) => {
      if (t.id === id) {
        toggledTask = { ...t, completed: !t.completed };
        return toggledTask;
      }
      return t;
    });
    setTasks(next);
    saveUserTasks(profile.id, next);
    if (toggledTask?.completed) {
      logActivity("planner", "Task Completed", toggledTask.title);
      notify("success", "Goal completed", toggledTask.title);
    }
  };

  const handleDeleteTask = (id: string) => {
    if (!profile) return;
    const next = tasks.filter((t) => t.id !== id);
    setTasks(next);
    saveUserTasks(profile.id, next);
  };

  // Show Landing Page (or standalone About page when not signed in)
  if (!profile || activeView === "landing") {
    return (
      <>
        {activeView === "about" && !profile ? (
          <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070B18] dark:text-slate-100">
            <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#070B18]/85">
              <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setActiveView("landing")}
                  className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
                >
                  StudyMate AI
                </button>
                <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
                  <button
                    type="button"
                    onClick={() => setActiveView("landing")}
                    className="hover:text-slate-900 whitespace-nowrap dark:hover:text-white"
                  >
                    Home
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleTheme}
                    className="hover:text-slate-900 whitespace-nowrap dark:hover:text-white"
                  >
                    {theme === "dark" ? "Light Mode" : "Dark Mode"}
                  </button>
                </nav>
                <button
                  type="button"
                  onClick={() => handleQuickGuest("school")}
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                >
                  Launch Workspace
                </button>
              </div>
            </header>
            <main className="mx-auto max-w-7xl px-6 py-10">
              <AboutView />
            </main>
          </div>
        ) : (
          <LandingPage
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onOpenAuth={(tab, defaultMode = "school") => {
              setAuthTab(tab);
              setAuthDefaultMode(defaultMode);
              setAuthModalOpen(true);
            }}
            onQuickGuest={handleQuickGuest}
            onOpenAbout={() => setActiveView("about")}
          />
        )}

        {authModalOpen && (
          <AuthModal
            initialTab={authTab}
            defaultMode={authDefaultMode}
            onClose={() => setAuthModalOpen(false)}
            onAuthenticated={handleAuthenticated}
          />
        )}
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const navItems: Array<{ id: ActiveView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "voice-tutor", label: "Voice AI Tutor", icon: Mic },
    { id: "tutor", label: "AI Chat Tutor", icon: MessageSquare },
    { id: "quiz", label: "Quiz Lab", icon: HelpCircle },
    { id: "notes", label: "Notes AI", icon: FileText },
    { id: "planner", label: "Study Planner", icon: CalendarCheck },
    { id: "profile", label: "Profile", icon: User },
    { id: "about", label: "About & IT Club", icon: Info },
  ];

  const navigateTo = (view: ActiveView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070B18] dark:text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden flex-col justify-between border-r border-slate-200/80 bg-white/90 backdrop-blur-md transition-all duration-200 lg:flex dark:border-slate-800/80 dark:bg-slate-950/80 ${
          sidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-4 dark:border-slate-800/80">
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setActiveView("dashboard")}
                className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap dark:text-white"
              >
                StudyMate AI
              </button>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          <nav className="space-y-1 p-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-gradient-to-r from-violet-600/15 to-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-200/80 p-3 dark:border-slate-800/80">
          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => navigateTo("profile")}
              className="w-full rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-left transition-colors hover:border-cyan-500 dark:border-slate-800 dark:bg-slate-900/70"
            >
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                {profile.name}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {profile.mode === "college" ? "College Mode" : "School Mode"} · {profile.gradeOrMajor}
              </p>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigateTo("profile")}
              aria-label="Open student profile"
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <User className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
          />
          <aside className="relative z-50 flex w-64 flex-col justify-between border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                  StudyMate AI
                </span>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1 text-slate-500"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                        isActive
                          ? "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                          : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-rose-600 dark:border-slate-800 dark:text-rose-400"
            >
              Sign Out
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-6 dark:border-slate-800/80 dark:bg-[#070B18]/85">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {navItems.find((n) => n.id === activeView)?.label || "Workspace"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Learning Mode Quick Switcher */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => handleSwitchMode("school")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  profile.mode === "school"
                    ? "bg-white text-cyan-700 shadow-sm dark:bg-cyan-500 dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">School</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("college")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  profile.mode === "college"
                    ? "bg-white text-violet-700 shadow-sm dark:bg-violet-600 dark:text-white"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">College</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label="Toggle dark or light theme"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-violet-600" />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {activeView === "dashboard" && (
            <DashboardView
              profile={profile}
              tasks={tasks}
              quizzes={quizzes}
              notes={notes}
              activities={activities}
              onNavigate={navigateTo}
              onToggleTask={handleToggleTask}
            />
          )}

          {activeView === "voice-tutor" && (
            <VoiceTutorView
              mode={profile.mode}
              demoMode={demoMode}
              threads={threads}
              onSaveThreads={handleSaveThreads}
              onToggleDemoMode={handleToggleDemoMode}
              onLogActivity={(title, detail) => logActivity("tutor", title, detail)}
              onNotify={notify}
            />
          )}

          {activeView === "tutor" && (
            <AiTutorView
              mode={profile.mode}
              demoMode={demoMode}
              threads={threads}
              onSaveThreads={handleSaveThreads}
              onToggleDemoMode={handleToggleDemoMode}
              onLogActivity={(title, detail) => logActivity("tutor", title, detail)}
            />
          )}

          {activeView === "quiz" && (
            <QuizLabView
              mode={profile.mode}
              demoMode={demoMode}
              attempts={quizzes}
              onSaveAttempt={handleSaveAttempt}
              onToggleDemoMode={handleToggleDemoMode}
              onLogActivity={(title, detail) => logActivity("quiz", title, detail)}
              onNotify={notify}
            />
          )}

          {activeView === "notes" && (
            <NotesAiView
              mode={profile.mode}
              demoMode={demoMode}
              savedDecks={notes}
              onSaveDeck={handleSaveDeck}
              onDeleteDeck={handleDeleteDeck}
              onToggleDemoMode={handleToggleDemoMode}
              onLogActivity={(title, detail) => logActivity("notes", title, detail)}
              onNotify={notify}
            />
          )}

          {activeView === "planner" && (
            <StudyPlannerView
              mode={profile.mode}
              dailyGoalTasks={profile.dailyGoalTasks}
              tasks={tasks}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {activeView === "profile" && (
            <ProfileView
              profile={profile}
              demoMode={demoMode}
              onUpdateProfile={handleUpdateProfile}
              onToggleDemoMode={handleToggleDemoMode}
              onSignOut={handleSignOut}
            />
          )}

          {activeView === "about" && <AboutView />}
        </main>
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
