import React, { useEffect, useState } from "react";
import { BookOpen, Check, Copy, FileText, RotateCw, Trash2, Upload } from "lucide-react";
import type { LearningMode, NoteDeck } from "../types/study";
import { MODE_CONFIG, SAMPLE_NOTES, getDemoNoteDeck } from "../data/studyConfig";

interface NotesAiViewProps {
  mode: LearningMode;
  demoMode: boolean;
  savedDecks: NoteDeck[];
  onSaveDeck: (deck: NoteDeck) => void;
  onDeleteDeck: (id: string) => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onLogActivity: (title: string, detail: string) => void;
  onNotify: (type: "success" | "info" | "warning" | "error", title: string, description?: string) => void;
}

export const NotesAiView: React.FC<NotesAiViewProps> = ({
  mode,
  demoMode,
  savedDecks,
  onSaveDeck,
  onDeleteDeck,
  onToggleDemoMode,
  onLogActivity,
  onNotify,
}) => {
  const modeInfo = MODE_CONFIG[mode];
  const [subject, setSubject] = useState(modeInfo.subjects[0]);
  const [notesInput, setNotesInput] = useState("");
  const [activeDeck, setActiveDeck] = useState<NoteDeck | null>(savedDecks[0] || null);
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [revealedQA, setRevealedQA] = useState<Record<number, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!modeInfo.subjects.includes(subject)) {
      setSubject(modeInfo.subjects[0]);
    }
  }, [mode, modeInfo.subjects, subject]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500_000) {
      onNotify("warning", "File too large", "Please upload a text/markdown file under 500 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setNotesInput(content);
      onNotify("info", `Loaded ${file.name}`, "Click Generate Study Kit to summarize.");
    };
    reader.readAsText(file);
  };

  const handleLoadSample = () => {
    const sample = SAMPLE_NOTES[mode];
    setSubject(sample.subject);
    setNotesInput(sample.content);
  };

  const handleSummarize = async (forceDemo = false) => {
    setErrorMsg("");
    if (!forceDemo && !demoMode && notesInput.trim().length < 20) {
      setErrorMsg("Please paste or upload at least a few sentences of study notes (20+ characters).");
      return;
    }

    setIsLoading(true);
    setFlippedCards({});
    setRevealedQA({});

    if (demoMode || forceDemo) {
      await new Promise((r) => setTimeout(r, 350));
      const deck = getDemoNoteDeck(subject, mode);
      setActiveDeck(deck);
      onSaveDeck(deck);
      onLogActivity("Notes AI (Demo)", deck.title);
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notesInput, mode, subject }),
      });

      const data = (await res.json()) as Partial<NoteDeck> & { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to process study notes.");
        setIsLoading(false);
        return;
      }

      const deck: NoteDeck = {
        id: `note_${Date.now()}`,
        title: data.title || `${subject} Study Summary`,
        subject,
        mode,
        summary: data.summary || "",
        importantPoints: data.importantPoints || [],
        revisionQuestions: data.revisionQuestions || [],
        flashcards: data.flashcards || [],
        createdAt: new Date().toISOString(),
      };
      setActiveDeck(deck);
      onSaveDeck(deck);
      onLogActivity("Notes Summarized", deck.title);
      onNotify("success", "Study kit generated", "Summary, revision Q&A, and flashcards saved.");
      setIsLoading(false);
    } catch {
      setErrorMsg("Network error analyzing notes. Try Demo Mode or check your connection.");
      setIsLoading(false);
    }
  };

  const handleCopySummary = () => {
    if (!activeDeck) return;
    const text = [
      activeDeck.title,
      "",
      "Summary:",
      activeDeck.summary,
      "",
      "Important Points:",
      ...activeDeck.importantPoints.map((p, i) => `${i + 1}. ${p}`),
    ].join("\n");
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const wordCount = notesInput.trim() ? notesInput.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Note Input & Upload */}
        <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md lg:col-span-5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Notes AI
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Summaries, key points, revision Q&A & flashcards
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadSample}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              Load Sample
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {modeInfo.subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:text-slate-200">
              <Upload className="h-3.5 w-3.5" />
              Upload .txt / .md
              <input
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>

          <textarea
            rows={12}
            value={notesInput}
            onChange={(e) => setNotesInput(e.target.value)}
            placeholder="Paste lecture notes, textbook paragraphs, or study outlines here..."
            className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />

          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">{wordCount} words</span>
            {notesInput && (
              <button
                type="button"
                onClick={() => setNotesInput("")}
                className="hover:text-slate-900 dark:hover:text-white"
              >
                Clear notes
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => {
                  onToggleDemoMode(true);
                  handleSummarize(true);
                }}
                className="rounded-lg bg-amber-500 px-3 py-1 font-semibold text-slate-950"
              >
                Demo Sample
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleSummarize(false)}
            className="mt-4 w-full rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
          >
            {isLoading ? "Analyzing Notes..." : "Generate Summary & Flashcards"}
          </button>
        </section>

        {/* Right: Structured Study Output */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md lg:col-span-7 dark:border-slate-800 dark:bg-slate-900/60">
          {!activeDeck ? (
            <div className="flex h-full min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
              <FileText className="h-9 w-9 text-cyan-500" />
              <p className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
                No study kit selected yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Paste your notes on the left or click Load Sample to generate summaries, key points,
                revision questions, and flip flashcards.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {activeDeck.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeDeck.subject} · {MODE_CONFIG[activeDeck.mode].label}
                    {activeDeck.isDemo ? " · Demo Sample" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:text-slate-200"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy Summary"}
                </button>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Concise Summary
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {activeDeck.summary}
                </p>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Important Points
                </h3>
                <ol className="mt-2 space-y-2">
                  {activeDeck.importantPoints.map((pt, idx) => (
                    <li
                      key={idx}
                      className="flex gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200"
                    >
                      <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-300">
                        {idx + 1}.
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Revision Questions (click to reveal answer)
                </h3>
                <div className="mt-2 space-y-2">
                  {activeDeck.revisionQuestions.map((qa, idx) => {
                    const open = Boolean(revealedQA[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setRevealedQA((p) => ({ ...p, [idx]: !open }))}
                        className="w-full rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-left transition-colors hover:border-cyan-500 dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {qa.question}
                        </p>
                        {open ? (
                          <p className="mt-1.5 text-xs leading-relaxed text-cyan-700 dark:text-cyan-300">
                            {qa.answer}
                          </p>
                        ) : (
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            Tap to reveal answer
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Interactive Flashcards (tap card to flip)
                </h3>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {activeDeck.flashcards.map((card, idx) => {
                    const isFlipped = Boolean(flippedCards[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setFlippedCards((p) => ({ ...p, [idx]: !isFlipped }))}
                        className={`flex min-h-[104px] flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
                          isFlipped
                            ? "border-violet-500/60 bg-violet-500/10"
                            : "border-slate-200 bg-slate-50 hover:border-cyan-500 dark:border-slate-800 dark:bg-slate-950/70"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{isFlipped ? "Answer" : "Term"}</span>
                          <RotateCw className="h-3 w-3" />
                        </div>
                        <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-900 dark:text-white">
                          {isFlipped ? card.back : card.front}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Saved Note Decks */}
      {savedDecks.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Saved Note Kits
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedDecks.map((deck) => (
              <div
                key={deck.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveDeck(deck);
                    setFlippedCards({});
                    setRevealedQA({});
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-cyan-500" />
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {deck.title}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {deck.subject} · {deck.flashcards.length} flashcards
                  </p>
                </button>
                <button
                  type="button"
                  aria-label="Delete saved note kit"
                  onClick={() => {
                    onDeleteDeck(deck.id);
                    if (activeDeck?.id === deck.id) setActiveDeck(null);
                  }}
                  className="rounded-lg p-1 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
