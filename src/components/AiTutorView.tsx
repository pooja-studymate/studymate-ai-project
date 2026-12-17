import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Plus, Send, Trash2 } from "lucide-react";
import type { ChatMessage, ChatThread, LearningMode } from "../types/study";
import { MODE_CONFIG, getDemoTutorResponse } from "../data/studyConfig";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface AiTutorViewProps {
  mode: LearningMode;
  demoMode: boolean;
  threads: ChatThread[];
  onSaveThreads: (threads: ChatThread[]) => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onLogActivity: (title: string, detail: string) => void;
}

export const AiTutorView: React.FC<AiTutorViewProps> = ({
  mode,
  demoMode,
  threads,
  onSaveThreads,
  onToggleDemoMode,
  onLogActivity,
}) => {
  const modeInfo = MODE_CONFIG[mode];
  const textThreads = threads.filter((t) => !t.id.startsWith("voice_"));
  const [activeThreadId, setActiveThreadId] = useState<string>(textThreads[0]?.id || "");
  const [subject, setSubject] = useState<string>(modeInfo.subjects[0]);
  const [style, setStyle] = useState<"step-by-step" | "examples" | "exam-prep">("step-by-step");
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!modeInfo.subjects.includes(subject)) {
      setSubject(modeInfo.subjects[0]);
    }
  }, [mode, modeInfo.subjects, subject]);

  const activeThread = textThreads.find((t) => t.id === activeThreadId) || null;
  const messages = activeThread?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isStreaming]);

  const handleNewChat = () => {
    setActiveThreadId("");
    setErrorMsg("");
  };

  const handleDeleteThread = (id: string) => {
    const next = threads.filter((t) => t.id !== id);
    onSaveThreads(next);
    if (activeThreadId === id) {
      const remaining = next.filter((t) => !t.id.startsWith("voice_"));
      setActiveThreadId(remaining[0]?.id || "");
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const sendMessage = async (preset?: string) => {
    const prompt = (preset ?? input).trim();
    if (!prompt || isStreaming) return;
    setErrorMsg("");

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: "user",
      content: prompt,
      timestamp: new Date().toISOString(),
    };

    const assistantId = `msg_${Date.now()}_a`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
      isDemo: demoMode,
    };

    let currentThreadId = activeThread?.id;
    let workingThreads = [...threads];

    if (!activeThread) {
      const newThread: ChatThread = {
        id: `chat_${Date.now()}`,
        title: prompt.slice(0, 44),
        subject,
        mode,
        messages: [userMsg, assistantPlaceholder],
        updatedAt: new Date().toISOString(),
      };
      currentThreadId = newThread.id;
      setActiveThreadId(newThread.id);
      workingThreads = [newThread, ...workingThreads];
    } else {
      workingThreads = workingThreads.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              subject,
              mode,
              messages: [...t.messages, userMsg, assistantPlaceholder],
              updatedAt: new Date().toISOString(),
            }
          : t
      );
    }

    onSaveThreads(workingThreads);
    if (!preset) setInput("");
    setIsStreaming(true);

    if (demoMode) {
      await new Promise((r) => setTimeout(r, 400));
      const demoText = getDemoTutorResponse(prompt, subject, mode);
      const finalized = workingThreads.map((t) =>
        t.id === currentThreadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === assistantId ? { ...m, content: demoText, isDemo: true } : m
              ),
            }
          : t
      );
      onSaveThreads(finalized);
      setIsStreaming(false);
      onLogActivity("AI Chat (Demo)", `${subject}: ${prompt.slice(0, 36)}`);
      return;
    }

    try {
      const priorHistory = (activeThread?.messages ?? []).slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: prompt,
          subject,
          mode,
          style,
          history: priorHistory,
        }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(errBody.error || "Unable to get a response from AI Tutor.");
        onSaveThreads(
          workingThreads.map((t) =>
            t.id === currentThreadId
              ? { ...t, messages: t.messages.filter((m) => m.id !== assistantId) }
              : t
          )
        );
        setIsStreaming(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("Streaming reader unavailable");
      }

      const decoder = new TextDecoder();
      let accumulated = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const evt of events) {
          const line = evt.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          const payload = JSON.parse(line.slice(6)) as {
            type: string;
            text?: string;
            error?: string;
          };
          if (payload.type === "delta" && payload.text) {
            accumulated += payload.text;
            workingThreads = workingThreads.map((t) =>
              t.id === currentThreadId
                ? {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id === assistantId ? { ...m, content: accumulated } : m
                    ),
                  }
                : t
            );
            onSaveThreads(workingThreads);
          } else if (payload.type === "error") {
            setErrorMsg(payload.error || "Streaming interrupted.");
          }
        }
      }

      setIsStreaming(false);
      if (accumulated.trim()) {
        onLogActivity("AI Study Chat", `${subject}: ${prompt.slice(0, 36)}`);
      }
    } catch {
      setErrorMsg("Connection error while contacting AI Tutor. Enable Demo Mode to preview.");
      onSaveThreads(
        workingThreads.map((t) =>
          t.id === currentThreadId
            ? { ...t, messages: t.messages.filter((m) => m.id !== assistantId) }
            : t
        )
      );
      setIsStreaming(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Chat History Rail */}
      <aside className="rounded-2xl border border-slate-200 bg-white/80 p-4 backdrop-blur-md lg:col-span-4 xl:col-span-3 dark:border-slate-800 dark:bg-slate-900/60">
        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          New Study Chat
        </button>

        <h2 className="mt-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Saved Conversations
        </h2>
        <div className="mt-2.5 space-y-1.5">
          {textThreads.length === 0 ? (
            <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
              No saved text chats yet. Ask a question to begin.
            </p>
          ) : (
            textThreads.map((thread) => (
              <div
                key={thread.id}
                className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                  thread.id === activeThreadId
                    ? "border-cyan-500/60 bg-cyan-500/10"
                    : "border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveThreadId(thread.id);
                    setSubject(thread.subject);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {thread.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {thread.subject} · {thread.messages.length} msgs
                  </p>
                </button>
                <button
                  type="button"
                  aria-label="Delete chat thread"
                  onClick={() => handleDeleteThread(thread.id)}
                  className="rounded-lg p-1 text-slate-400 opacity-70 hover:text-rose-500 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <section className="flex min-h-[600px] flex-col justify-between rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-md lg:col-span-8 xl:col-span-9 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div>
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              AI Study Chat
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {modeInfo.label} · {modeInfo.explanationStyle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {modeInfo.subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>

            <select
              aria-label="Explanation style"
              value={style}
              onChange={(e) => setStyle(e.target.value as "step-by-step" | "examples" | "exam-prep")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="step-by-step">Step-by-Step</option>
              <option value="examples">With Examples</option>
              <option value="exam-prep">Exam Prep</option>
            </select>
          </div>
        </div>

        {errorMsg && (
          <div className="my-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => onToggleDemoMode(true)}
              className="rounded-lg bg-amber-500 px-3 py-1 font-semibold text-slate-950"
            >
              Use Demo Mode
            </button>
          </div>
        )}

        <div className="my-4 flex-1 space-y-4 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-6 dark:border-slate-700">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Suggested {subject} Questions ({modeInfo.label})
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {(modeInfo.suggestedQuestions[subject] || []).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-xs font-medium text-slate-700 transition-colors hover:border-cyan-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl p-4 ${
                  msg.role === "user"
                    ? "ml-auto max-w-[82%] bg-gradient-to-r from-violet-600 to-cyan-600 text-white"
                    : "border border-slate-200 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-950/70"
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between text-[11px] opacity-80">
                  <span className="font-semibold">
                    {msg.role === "user" ? "Student" : "StudyMate AI"}
                    {msg.isDemo ? " · Demo Sample" : ""}
                  </span>
                  {msg.role === "assistant" && msg.content && (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="inline-flex items-center gap-1 hover:text-cyan-500"
                    >
                      {copiedId === msg.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedId === msg.id ? "Copied" : "Copy"}
                    </button>
                  )}
                </div>

                {msg.role === "user" ? (
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                ) : msg.content ? (
                  <MarkdownRenderer content={msg.content} />
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">Thinking...</p>
                )}
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-end gap-2.5 border-t border-slate-200/80 pt-3.5 dark:border-slate-800"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={`Ask a ${subject} question...`}
            className="flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </section>
    </div>
  );
};
