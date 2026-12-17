import type {
  ActivityItem,
  ChatThread,
  LearningMode,
  NoteDeck,
  QuizAttempt,
  StoredAccount,
  StudentProfile,
  StudyTask,
  ThemeMode,
} from "../types/study";
import { getInitialTasks } from "../data/studyConfig";

const KEYS = {
  THEME: "studymate_theme_v1",
  ACCOUNTS: "studymate_accounts_v1",
  SESSION: "studymate_session_v1",
  DEMO_MODE: "studymate_demo_mode_v1",
};

function userKey(userId: string, suffix: string): string {
  return `studymate_${userId}_${suffix}_v1`;
}

export function getTodayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(KEYS.THEME);
    return val === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // ignore storage errors
  }
}

export function loadDemoMode(): boolean {
  try {
    return localStorage.getItem(KEYS.DEMO_MODE) === "true";
  } catch {
    return false;
  }
}

export function saveDemoMode(enabled: boolean): void {
  try {
    localStorage.setItem(KEYS.DEMO_MODE, String(enabled));
  } catch {
    // ignore
  }
}

function hashPassword(pw: string): string {
  // Simple deterministic client-side hash for local browser student profiles
  let h = 2166136261;
  for (let i = 0; i < pw.length; i++) {
    h ^= pw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export function loadAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(KEYS.ACCOUNTS);
    return raw ? (JSON.parse(raw) as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts: StoredAccount[]): void {
  try {
    localStorage.setItem(KEYS.ACCOUNTS, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

export function loadSessionProfile(): StudentProfile | null {
  try {
    const raw = localStorage.getItem(KEYS.SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as StudentProfile;
  } catch {
    return null;
  }
}

export function saveSessionProfile(profile: StudentProfile | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(KEYS.SESSION);
    } else {
      localStorage.setItem(KEYS.SESSION, JSON.stringify(profile));
      // Sync changes back to stored accounts if registered
      if (!profile.isGuest) {
        const accounts = loadAccounts();
        const idx = accounts.findIndex((a) => a.id === profile.id);
        if (idx >= 0) {
          accounts[idx] = {
            ...accounts[idx],
            name: profile.name,
            mode: profile.mode,
            gradeOrMajor: profile.gradeOrMajor,
            dailyGoalTasks: profile.dailyGoalTasks,
            streakDays: profile.streakDays,
            lastActiveDate: profile.lastActiveDate,
          };
          saveAccounts(accounts);
        }
      }
    }
  } catch {
    // ignore
  }
}

export function registerStudent(input: {
  name: string;
  email: string;
  password: string;
  mode: LearningMode;
  gradeOrMajor: string;
}): { ok: true; profile: StudentProfile } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (name.length < 2) return { ok: false, error: "Please enter your full name." };
  if (!email.includes("@")) return { ok: false, error: "Please enter a valid email address." };
  if (input.password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }

  const accounts = loadAccounts();
  if (accounts.some((a) => a.email === email)) {
    return { ok: false, error: "An account with this email already exists on this device." };
  }

  const today = getTodayISO();
  const account: StoredAccount = {
    id: `stu_${Date.now()}`,
    name,
    email,
    passwordHash: hashPassword(input.password),
    mode: input.mode,
    gradeOrMajor: input.gradeOrMajor.trim() || (input.mode === "college" ? "Undergraduate" : "High School"),
    dailyGoalTasks: 3,
    streakDays: 1,
    lastActiveDate: today,
  };

  saveAccounts([...accounts, account]);
  const profile: StudentProfile = {
    id: account.id,
    name: account.name,
    email: account.email,
    mode: account.mode,
    gradeOrMajor: account.gradeOrMajor,
    dailyGoalTasks: account.dailyGoalTasks,
    streakDays: account.streakDays,
    lastActiveDate: account.lastActiveDate,
    isGuest: false,
  };
  saveSessionProfile(profile);
  return { ok: true, profile };
}

export function loginStudent(
  emailInput: string,
  password: string
): { ok: true; profile: StudentProfile } | { ok: false; error: string } {
  const email = emailInput.trim().toLowerCase();
  const accounts = loadAccounts();
  const found = accounts.find((a) => a.email === email);
  if (!found || found.passwordHash !== hashPassword(password)) {
    return { ok: false, error: "Invalid email or password for local student profiles." };
  }

  const today = getTodayISO();
  let streak = found.streakDays || 1;
  if (found.lastActiveDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    streak = found.lastActiveDate === yesterday ? streak + 1 : 1;
  }

  const profile: StudentProfile = {
    id: found.id,
    name: found.name,
    email: found.email,
    mode: found.mode,
    gradeOrMajor: found.gradeOrMajor,
    dailyGoalTasks: found.dailyGoalTasks,
    streakDays: streak,
    lastActiveDate: today,
    isGuest: false,
  };
  saveSessionProfile(profile);
  return { ok: true, profile };
}

export function createGuestProfile(mode: LearningMode = "school"): StudentProfile {
  const profile: StudentProfile = {
    id: "guest_demo",
    name: "Alex Rivera",
    email: "demo@studymate.edu",
    mode,
    gradeOrMajor: mode === "college" ? "B.Sc. Computer Science" : "Grade 11 · STEM Track",
    dailyGoalTasks: 3,
    streakDays: 3,
    lastActiveDate: getTodayISO(),
    isGuest: true,
  };
  saveSessionProfile(profile);
  return profile;
}

export function loadUserThreads(userId: string): ChatThread[] {
  try {
    const raw = localStorage.getItem(userKey(userId, "threads"));
    return raw ? (JSON.parse(raw) as ChatThread[]) : [];
  } catch {
    return [];
  }
}

export function saveUserThreads(userId: string, threads: ChatThread[]): void {
  try {
    localStorage.setItem(userKey(userId, "threads"), JSON.stringify(threads));
  } catch {
    // ignore
  }
}

export function loadUserQuizzes(userId: string): QuizAttempt[] {
  try {
    const raw = localStorage.getItem(userKey(userId, "quizzes"));
    return raw ? (JSON.parse(raw) as QuizAttempt[]) : [];
  } catch {
    return [];
  }
}

export function saveUserQuizzes(userId: string, quizzes: QuizAttempt[]): void {
  try {
    localStorage.setItem(userKey(userId, "quizzes"), JSON.stringify(quizzes));
  } catch {
    // ignore
  }
}

export function loadUserNotes(userId: string): NoteDeck[] {
  try {
    const raw = localStorage.getItem(userKey(userId, "notes"));
    return raw ? (JSON.parse(raw) as NoteDeck[]) : [];
  } catch {
    return [];
  }
}

export function saveUserNotes(userId: string, notes: NoteDeck[]): void {
  try {
    localStorage.setItem(userKey(userId, "notes"), JSON.stringify(notes));
  } catch {
    // ignore
  }
}

export function loadUserTasks(userId: string, mode: LearningMode): StudyTask[] {
  try {
    const raw = localStorage.getItem(userKey(userId, "tasks"));
    if (!raw) {
      const starter = getInitialTasks(mode);
      saveUserTasks(userId, starter);
      return starter;
    }
    return JSON.parse(raw) as StudyTask[];
  } catch {
    return getInitialTasks(mode);
  }
}

export function saveUserTasks(userId: string, tasks: StudyTask[]): void {
  try {
    localStorage.setItem(userKey(userId, "tasks"), JSON.stringify(tasks));
  } catch {
    // ignore
  }
}

export function loadUserActivities(userId: string): ActivityItem[] {
  try {
    const raw = localStorage.getItem(userKey(userId, "activities"));
    return raw ? (JSON.parse(raw) as ActivityItem[]) : [];
  } catch {
    return [];
  }
}

export function saveUserActivities(userId: string, activities: ActivityItem[]): void {
  try {
    localStorage.setItem(userKey(userId, "activities"), JSON.stringify(activities.slice(0, 20)));
  } catch {
    // ignore
  }
}
