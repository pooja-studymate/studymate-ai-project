export type LearningMode = "school" | "college";
export type ThemeMode = "dark" | "light";
export type ActiveView =
  | "landing"
  | "dashboard"
  | "voice-tutor"
  | "tutor"
  | "quiz"
  | "notes"
  | "planner"
  | "profile"
  | "about";

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  mode: LearningMode;
  gradeOrMajor: string;
  dailyGoalTasks: number;
  streakDays: number;
  lastActiveDate: string;
  isGuest: boolean;
}

export interface StoredAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  mode: LearningMode;
  gradeOrMajor: string;
  dailyGoalTasks: number;
  streakDays: number;
  lastActiveDate: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  spokenSummary?: string;
  timestamp: string;
  isDemo?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  subject: string;
  mode: LearningMode;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizData {
  title: string;
  questions: QuizQuestion[];
  isDemo?: boolean;
}

export interface QuizAttempt {
  id: string;
  title: string;
  subject: string;
  difficulty: "easy" | "medium" | "hard";
  mode: LearningMode;
  score: number;
  total: number;
  percentage: number;
  date: string;
}

export interface RevisionQA {
  question: string;
  answer: string;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface NoteDeck {
  id: string;
  title: string;
  subject: string;
  mode: LearningMode;
  summary: string;
  importantPoints: string[];
  revisionQuestions: RevisionQA[];
  flashcards: Flashcard[];
  createdAt: string;
  isDemo?: boolean;
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  priority: "high" | "medium" | "low";
  minutes: number;
  deadline: string;
  completed: boolean;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  type: "tutor" | "quiz" | "notes" | "planner" | "profile";
  title: string;
  detail: string;
  timestamp: string;
}

export interface ToastMessage {
  id: string;
  type: "success" | "info" | "warning" | "error";
  title: string;
  description?: string;
}
