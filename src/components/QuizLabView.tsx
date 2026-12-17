import React, { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, HelpCircle, RotateCcw, Trophy, XCircle } from "lucide-react";
import type { LearningMode, QuizAttempt, QuizData } from "../types/study";
import { MODE_CONFIG, getDemoQuiz } from "../data/studyConfig";

interface QuizLabViewProps {
  mode: LearningMode;
  demoMode: boolean;
  attempts: QuizAttempt[];
  onSaveAttempt: (attempt: QuizAttempt) => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onLogActivity: (title: string, detail: string) => void;
  onNotify: (type: "success" | "info" | "warning" | "error", title: string, description?: string) => void;
}

export const QuizLabView: React.FC<QuizLabViewProps> = ({
  mode,
  demoMode,
  attempts,
  onSaveAttempt,
  onToggleDemoMode,
  onLogActivity,
  onNotify,
}) => {
  const modeInfo = MODE_CONFIG[mode];
  const [subject, setSubject] = useState(modeInfo.subjects[0]);
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [count, setCount] = useState(5);

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!modeInfo.subjects.includes(subject)) {
      setSubject(modeInfo.subjects[0]);
    }
  }, [mode, modeInfo.subjects, subject]);

  const generateQuiz = async (forceDemo = false) => {
    setErrorMsg("");
    setSubmitted(false);
    setAnswers({});
    setIsLoading(true);

    if (demoMode || forceDemo) {
      await new Promise((r) => setTimeout(r, 350));
      const sample = getDemoQuiz(subject, mode);
      setQuiz({
        ...sample,
        questions: sample.questions.slice(0, Math.min(count, sample.questions.length)),
      });
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, topic, difficulty, count, mode }),
      });
      const data = (await res.json()) as QuizData & { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Could not generate quiz.");
        setIsLoading(false);
        return;
      }
      setQuiz(data);
      setIsLoading(false);
    } catch {
      setErrorMsg("Network error generating quiz. Try Demo Quiz or check connection.");
      setIsLoading(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (!quiz) return;
    const total = quiz.questions.length;
    const score = quiz.questions.reduce(
      (acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const percentage = Math.round((score / total) * 100);
    setSubmitted(true);

    const attempt: QuizAttempt = {
      id: `quiz_${Date.now()}`,
      title: quiz.title,
      subject,
      difficulty,
      mode,
      score,
      total,
      percentage,
      date: new Date().toISOString(),
    };
    onSaveAttempt(attempt);
    onLogActivity("Quiz Completed", `${subject} (${score}/${total} · ${percentage}%)`);
    onNotify("success", `Quiz scored ${score}/${total} (${percentage}%)`, "Saved to your performance history.");
  };

  const answeredCount = Object.keys(answers).length;
  const totalQuestions = quiz?.questions.length ?? 0;
  const finalScore = quiz
    ? quiz.questions.reduce((acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc), 0)
    : 0;

  return (
    <div className="space-y-6">
      {/* Quiz Configuration */}
      <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Quiz Lab
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {modeInfo.label} · Generate custom multiple-choice questions and track scores
            </p>
          </div>
          <button
            type="button"
            onClick={() => generateQuiz(true)}
            className="self-start rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-cyan-500 dark:border-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            Load Sample Quiz
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Subject
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {modeInfo.subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Topic (optional)
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={mode === "college" ? "e.g., Recursion & Trees" : "e.g., Fractions or Newton's Laws"}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <span className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Difficulty
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {(["easy", "medium", "hard"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`rounded-lg py-1.5 text-xs font-medium capitalize transition-colors ${
                    difficulty === lvl
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Questions
            </label>
            <div className="flex gap-2">
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value={5}>5</option>
                <option value={8}>8</option>
                <option value={10}>10</option>
              </select>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => generateQuiz(false)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
              >
                {isLoading ? "Generating..." : "Generate Quiz"}
                {!isLoading && <ArrowRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => {
                onToggleDemoMode(true);
                generateQuiz(true);
              }}
              className="rounded-lg bg-amber-500 px-3 py-1 font-semibold text-slate-950"
            >
              Use Demo Quiz
            </button>
          </div>
        )}
      </section>

      {/* Active Quiz Runner */}
      {isLoading && (
        <div className="rounded-2xl border border-slate-200 bg-white/80 p-8 text-center dark:border-slate-800 dark:bg-slate-900/60">
          <HelpCircle className="mx-auto h-8 w-8 animate-pulse text-cyan-500" />
          <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
            Building {count} {difficulty} questions for {subject}...
          </p>
        </div>
      )}

      {!isLoading && quiz && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {quiz.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {subject} · {difficulty} · {answeredCount}/{totalQuestions} answered
                {quiz.isDemo ? " · Demo Sample" : ""}
              </p>
            </div>

            {submitted && (
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-base font-bold text-cyan-600 tabular-nums dark:text-cyan-300">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  {finalScore}/{totalQuestions} ({Math.round((finalScore / totalQuestions) * 100)}%)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setAnswers({});
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry
                </button>
              </div>
            )}
          </div>

          <div className="space-y-5">
            {quiz.questions.map((q, qIdx) => {
              const selected = answers[qIdx];
              return (
                <div
                  key={qIdx}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    <span className="mr-2 font-mono text-cyan-600 dark:text-cyan-300">
                      {qIdx + 1}.
                    </span>
                    {q.question}
                  </p>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const isChosen = selected === oIdx;
                      const isCorrect = q.correctIndex === oIdx;
                      let stateClass =
                        "border-slate-200 bg-white text-slate-800 hover:border-cyan-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200";
                      if (!submitted && isChosen) {
                        stateClass =
                          "border-cyan-500 bg-cyan-500/10 text-slate-900 dark:text-white";
                      } else if (submitted && isCorrect) {
                        stateClass =
                          "border-emerald-500 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200";
                      } else if (submitted && isChosen && !isCorrect) {
                        stateClass =
                          "border-rose-500 bg-rose-500/10 text-rose-900 dark:text-rose-200";
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${stateClass}`}
                        >
                          <span>
                            <strong className="mr-2 font-mono">
                              {String.fromCharCode(65 + oIdx)}.
                            </strong>
                            {opt}
                          </span>
                          {submitted && isCorrect && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                          )}
                          {submitted && isChosen && !isCorrect && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      <strong className="text-slate-900 dark:text-white">Explanation:</strong>{" "}
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!submitted && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={answeredCount < totalQuestions}
                onClick={handleSubmitQuiz}
                className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
              >
                Submit Quiz ({answeredCount}/{totalQuestions})
              </button>
            </div>
          )}
        </section>
      )}

      {/* Past Quiz Performance */}
      <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Quiz Performance History
        </h2>
        {attempts.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Complete a quiz above to track your scores across subjects.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-4 font-medium">Quiz</th>
                  <th className="py-2 pr-4 font-medium">Subject</th>
                  <th className="py-2 pr-4 font-medium">Difficulty</th>
                  <th className="py-2 pr-4 text-right font-medium">Score</th>
                  <th className="py-2 text-right font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {attempts.slice(0, 8).map((att) => (
                  <tr key={att.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">
                      {att.title}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                      {att.subject}
                    </td>
                    <td className="py-2.5 pr-4 capitalize text-slate-600 dark:text-slate-300">
                      {att.difficulty}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono font-semibold text-cyan-600 tabular-nums dark:text-cyan-300">
                      {att.score}/{att.total} ({att.percentage}%)
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-500 tabular-nums dark:text-slate-400">
                      {new Date(att.date).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
