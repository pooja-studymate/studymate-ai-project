import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { ChatMessage, ChatThread, LearningMode } from "../types/study";
import { MODE_CONFIG, getDemoTutorResponse } from "../data/studyConfig";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoiceTutorViewProps {
  mode: LearningMode;
  demoMode: boolean;
  threads: ChatThread[];
  onSaveThreads: (threads: ChatThread[]) => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onLogActivity: (title: string, detail: string) => void;
  onNotify: (type: "success" | "info" | "warning" | "error", title: string, description?: string) => void;
}

const FOLLOW_UP_PROMPTS = [
  "Test my understanding",
  "Give me an example",
  "Explain more simply",
  "Give me a practice question",
  "Explore a related topic",
];

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "Code example provided on screen.")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[#>*_~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const VoiceTutorView: React.FC<VoiceTutorViewProps> = ({
  mode,
  demoMode,
  threads,
  onSaveThreads,
  onToggleDemoMode,
  onLogActivity,
  onNotify,
}) => {
  const modeInfo = MODE_CONFIG[mode];
  const [subject, setSubject] = useState<string>(modeInfo.subjects[0]);
  const [activeThreadId, setActiveThreadId] = useState<string>(
    () => threads.find((t) => t.id.startsWith("voice_"))?.id || ""
  );

  // Voice Input state
  const [isListening, setIsListening] = useState(false);
  const [micPermission, setMicPermission] = useState<"idle" | "granted" | "denied" | "unsupported">("idle");
  const [transcriptInput, setTranscriptInput] = useState("");
  const [interimText, setInterimText] = useState("");
  const [waveformBars, setWaveformBars] = useState<number[]>(() => Array(18).fill(14));

  // Gemini Processing state
  const [isThinking, setIsThinking] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Voice Output (Speech Synthesis) state
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [speechRate, setSpeechRate] = useState(1.0);
  const [ttsStatus, setTtsStatus] = useState<"idle" | "speaking" | "paused">("idle");
  const [lastSpokenText, setLastSpokenText] = useState("");

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!modeInfo.subjects.includes(subject)) {
      setSubject(modeInfo.subjects[0]);
    }
  }, [mode, modeInfo.subjects, subject]);

  // Load English SpeechSynthesis voices
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      const english = all.filter((v) => v.lang.toLowerCase().startsWith("en"));
      const list = english.length > 0 ? english : all;
      setVoices(list);
      if (!selectedVoiceURI && list.length > 0) {
        const preferred = list.find((v) => v.lang === "en-US") || list[0];
        setSelectedVoiceURI(preferred.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [selectedVoiceURI]);

  // Clean up mic and speech synthesis on unmount
  useEffect(() => {
    return () => {
      stopListeningSession();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const activeThread = threads.find((t) => t.id === activeThreadId) || null;
  const messages = activeThread?.messages ?? [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isThinking]);

  const stopWaveformAndMic = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setWaveformBars(Array(18).fill(14));
  };

  const stopListeningSession = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    stopWaveformAndMic();
    setIsListening(false);
    setInterimText("");
  };

  const startListeningSession = async () => {
    setErrorMsg("");
    if (isListening) {
      stopListeningSession();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setMicPermission("unsupported");
      onNotify(
        "warning",
        "Voice recognition unavailable in this browser",
        "You can type or edit your question directly in the transcript box below."
      );
      return;
    }

    // Explicitly request microphone access for permission & real-time waveform
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        setMicPermission("granted");

        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);

          const tick = () => {
            analyser.getByteFrequencyData(data);
            const bars: number[] = [];
            for (let i = 0; i < 18; i++) {
              const val = data[i % data.length] || 0;
              bars.push(Math.max(12, Math.min(100, Math.round((val / 255) * 100))));
            }
            setWaveformBars(bars);
            rafRef.current = requestAnimationFrame(tick);
          };
          tick();
        }
      } catch {
        setMicPermission("denied");
        onNotify(
          "error",
          "Microphone permission denied",
          "Allow microphone access in your browser or use the manual text input fallback."
        );
        return;
      }
    }

    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript || "";
        if (res.isFinal) {
          finalChunk += text + " ";
        } else {
          interimChunk += text;
        }
      }
      if (finalChunk.trim()) {
        setTranscriptInput((prev) => (prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()));
      }
      setInterimText(interimChunk);
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setMicPermission("denied");
        setErrorMsg("Microphone access was blocked. Please enable permissions or type your question.");
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        setErrorMsg(`Voice input paused (${event.error}). You can edit or type your question below.`);
      }
      stopListeningSession();
    };

    recognition.onend = () => {
      stopWaveformAndMic();
      setIsListening(false);
      setInterimText("");
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      stopListeningSession();
      setErrorMsg("Could not start voice recognition. Please use the text input fallback.");
    }
  };

  // Speech Synthesis Output Controls
  const speakText = (textToSpeak: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onNotify("warning", "Speech playback not supported in this browser");
      return;
    }
    const clean = stripMarkdownForSpeech(textToSpeak);
    if (!clean) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "en-US";
    utterance.rate = speechRate;
    const chosenVoice = voices.find((v) => v.voiceURI === selectedVoiceURI);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }
    utterance.onstart = () => setTtsStatus("speaking");
    utterance.onpause = () => setTtsStatus("paused");
    utterance.onresume = () => setTtsStatus("speaking");
    utterance.onend = () => setTtsStatus("idle");
    utterance.onerror = () => setTtsStatus("idle");

    setLastSpokenText(clean);
    window.speechSynthesis.speak(utterance);
  };

  const handlePauseSpeech = () => {
    if ("speechSynthesis" in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setTtsStatus("paused");
    }
  };

  const handleResumeSpeech = () => {
    if ("speechSynthesis" in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setTtsStatus("speaking");
    }
  };

  const handleStopSpeech = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setTtsStatus("idle");
    }
  };

  const handleRepeatSpeech = () => {
    const latestAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    const target = latestAssistant?.spokenSummary || latestAssistant?.content || lastSpokenText;
    if (target) {
      speakText(target);
    }
  };

  const sendQuestion = async (rawQuestion?: string) => {
    const questionText = (rawQuestion ?? transcriptInput).trim();
    if (!questionText || isThinking) return;

    if (isListening) {
      stopListeningSession();
    }
    setErrorMsg("");

    const userMsg: ChatMessage = {
      id: `vmsg_${Date.now()}_u`,
      role: "user",
      content: questionText,
      timestamp: new Date().toISOString(),
    };

    let targetThread = activeThread;
    let updatedThreads: ChatThread[];

    if (!targetThread) {
      const newThread: ChatThread = {
        id: `voice_${Date.now()}`,
        title: questionText.slice(0, 42),
        subject,
        mode,
        messages: [userMsg],
        updatedAt: new Date().toISOString(),
      };
      targetThread = newThread;
      updatedThreads = [newThread, ...threads];
      setActiveThreadId(newThread.id);
    } else {
      targetThread = {
        ...targetThread,
        subject,
        mode,
        messages: [...targetThread.messages, userMsg],
        updatedAt: new Date().toISOString(),
      };
      updatedThreads = threads.map((t) => (t.id === targetThread!.id ? targetThread! : t));
    }

    onSaveThreads(updatedThreads);
    if (!rawQuestion) {
      setTranscriptInput("");
    }
    setIsThinking(true);

    const historyPayload = targetThread.messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    if (demoMode) {
      await new Promise((r) => setTimeout(r, 450));
      const demoReply = getDemoTutorResponse(questionText, subject, mode);
      const demoSpoken = `Here is a quick ${mode === "college" ? "technical" : "step-by-step"} overview for ${subject} in Demo Mode. Take a look at the steps on your screen, and tell me which part you would like to explore next.`;
      const assistantMsg: ChatMessage = {
        id: `vmsg_${Date.now()}_a`,
        role: "assistant",
        content: demoReply,
        spokenSummary: demoSpoken,
        timestamp: new Date().toISOString(),
        isDemo: true,
      };
      const withReply = updatedThreads.map((t) =>
        t.id === targetThread!.id
          ? { ...t, messages: [...t.messages, assistantMsg], updatedAt: new Date().toISOString() }
          : t
      );
      onSaveThreads(withReply);
      setIsThinking(false);
      onLogActivity("Voice Tutor (Demo)", `${subject}: ${questionText.slice(0, 40)}`);
      if (autoSpeak) speakText(demoSpoken);
      return;
    }

    try {
      const response = await fetch("/api/voice-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: questionText,
          subject,
          mode,
          history: historyPayload.slice(0, -1),
        }),
      });

      const data = (await response.json()) as {
        spokenSummary?: string;
        transcript?: string;
        error?: string;
        demoAvailable?: boolean;
      };

      if (!response.ok) {
        setErrorMsg(data.error || "Unable to reach Voice Tutor.");
        setIsThinking(false);
        return;
      }

      const transcriptText = data.transcript || data.spokenSummary || "";
      const spokenText = data.spokenSummary || transcriptText;

      const assistantMsg: ChatMessage = {
        id: `vmsg_${Date.now()}_a`,
        role: "assistant",
        content: transcriptText,
        spokenSummary: spokenText,
        timestamp: new Date().toISOString(),
      };

      const withReply = updatedThreads.map((t) =>
        t.id === targetThread!.id
          ? { ...t, messages: [...t.messages, assistantMsg], updatedAt: new Date().toISOString() }
          : t
      );
      onSaveThreads(withReply);
      setIsThinking(false);
      onLogActivity("Voice Tutor", `${subject}: ${questionText.slice(0, 40)}`);
      if (autoSpeak) {
        speakText(spokenText);
      }
    } catch {
      setErrorMsg("Network error connecting to Voice AI Tutor. Check your connection or try Demo Mode.");
      setIsThinking(false);
    }
  };

  const handleDeleteConversation = () => {
    stopListeningSession();
    handleStopSpeech();
    if (!activeThread) return;
    const filtered = threads.filter((t) => t.id !== activeThread.id);
    onSaveThreads(filtered);
    setActiveThreadId(filtered.find((t) => t.id.startsWith("voice_"))?.id || "");
    onNotify("info", "Voice conversation deleted", "Transcript cleared from local browser storage.");
  };

  const latestAssistantMsg = [...messages].reverse().find((m) => m.role === "assistant");

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-md lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900/60">
        <div>
          <p className="text-xs font-medium text-cyan-600 dark:text-cyan-300">
            Interactive Mentor · English (en-US) · {modeInfo.label}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            StudyMate AI Voice Tutor
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Your AI Learning Partner. Speak, Explore, Grow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {modeInfo.subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              autoSpeak
                ? "border-cyan-500/60 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300"
                : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
            }`}
          >
            {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            Auto-Speak {autoSpeak ? "On" : "Off"}
          </button>

          {activeThread && (
            <button
              type="button"
              onClick={handleDeleteConversation}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Chat
            </button>
          )}
        </div>
      </div>

      {/* Main Split Stage: Voice Studio (Left) + Live Transcript & Interactive Mentor (Right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Glowing Microphone, Waveform, Voice Output Controls & Editable Transcript */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md lg:col-span-5 dark:border-slate-800 dark:bg-slate-900/60">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{isListening ? "Listening (en-US)" : "Microphone Ready"}</span>
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                No audio saved
              </span>
            </div>

            {/* Glowing Mic Stage */}
            <div className="my-6 flex flex-col items-center">
              <div className="relative flex items-center justify-center">
                {isListening && (
                  <span
                    aria-hidden="true"
                    className="absolute h-28 w-28 animate-ping rounded-full bg-cyan-500/20"
                  />
                )}
                <button
                  type="button"
                  onClick={startListeningSession}
                  aria-label={isListening ? "Stop listening" : "Start voice input"}
                  className={`relative flex h-24 w-24 items-center justify-center rounded-full transition-all ${
                    isListening
                      ? "bg-gradient-to-br from-rose-500 to-violet-600 text-white shadow-xl shadow-cyan-500/30 ring-4 ring-cyan-400/40"
                      : "bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-lg shadow-violet-600/30 hover:scale-105"
                  }`}
                >
                  {isListening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
                </button>
              </div>

              <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
                {isListening
                  ? "Speak now in English — tap to stop"
                  : "Tap microphone to ask a question"}
              </p>

              {/* Smooth Waveform Bars */}
              <div
                aria-hidden="true"
                className="mt-4 flex h-10 items-center justify-center gap-1"
              >
                {waveformBars.map((height, idx) => (
                  <span
                    key={idx}
                    className={`w-1.5 rounded-full transition-all duration-100 ${
                      isListening
                        ? "bg-gradient-to-t from-violet-500 to-cyan-400"
                        : "bg-slate-300 dark:bg-slate-700"
                    }`}
                    style={{ height: `${isListening ? height : 18}%` }}
                  />
                ))}
              </div>
            </div>

            {micPermission === "denied" && (
              <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
                Microphone access is denied. Enable microphone permission in browser settings or
                type your question below.
              </div>
            )}

            {micPermission === "unsupported" && (
              <div className="mb-4 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                Speech recognition is unavailable in this browser. Type your question manually below.
              </div>
            )}

            {/* Editable Speech Transcript / Manual Text Fallback */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="voice-transcript-input"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Editable Transcript & Text Input
                </label>
                {transcriptInput && (
                  <button
                    type="button"
                    onClick={() => setTranscriptInput("")}
                    className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>
              <textarea
                id="voice-transcript-input"
                rows={3}
                value={interimText ? `${transcriptInput} ${interimText}`.trim() : transcriptInput}
                onChange={(e) => {
                  setInterimText("");
                  setTranscriptInput(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendQuestion();
                  }
                }}
                placeholder={`Ask anything about ${subject} in English...`}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => sendQuestion()}
                  disabled={isThinking || !transcriptInput.trim()}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isThinking ? "Mentor Thinking..." : "Ask Voice Mentor"}
                </button>
              </div>
            </div>
          </div>

          {/* Speech Synthesis Voice Output Controls */}
          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Spoken Output Controls
              </span>
              <span className="font-mono text-[11px] text-cyan-600 capitalize dark:text-cyan-300">
                {ttsStatus}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRepeatSpeech}
                disabled={!latestAssistantMsg}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-500 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
              >
                <Play className="h-3 w-3" />
                Play
              </button>
              <button
                type="button"
                onClick={handlePauseSpeech}
                disabled={ttsStatus !== "speaking"}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-500 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
              >
                <Pause className="h-3 w-3" />
                Pause
              </button>
              <button
                type="button"
                onClick={handleResumeSpeech}
                disabled={ttsStatus !== "paused"}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-500 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
              >
                <Play className="h-3 w-3" />
                Resume
              </button>
              <button
                type="button"
                onClick={handleRepeatSpeech}
                disabled={!latestAssistantMsg}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-500 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
              >
                <RotateCcw className="h-3 w-3" />
                Repeat
              </button>
              <button
                type="button"
                onClick={handleStopSpeech}
                disabled={ttsStatus === "idle"}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-rose-500 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
              >
                <Square className="h-3 w-3" />
                Stop
              </button>
            </div>

            {voices.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                <select
                  aria-label="Select English voice"
                  value={selectedVoiceURI}
                  onChange={(e) => setSelectedVoiceURI(e.target.value)}
                  className="col-span-2 truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Playback speed"
                  value={speechRate}
                  onChange={(e) => setSpeechRate(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  <option value={0.9}>0.9x</option>
                  <option value={1.0}>1.0x</option>
                  <option value={1.15}>1.15x</option>
                </select>
              </div>
            )}
          </div>
        </section>

        {/* Right: Simultaneous Text Transcript & Interactive Follow-Up Buttons */}
        <section className="flex min-h-[540px] flex-col justify-between rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md lg:col-span-7 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Mentor Conversation Transcript
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {subject} · {modeInfo.label}
              </p>
            </div>
            {demoMode && (
              <span className="text-xs font-medium text-amber-600 dark:text-amber-300">
                Demo Mode Active
              </span>
            )}
          </div>

          {errorMsg && (
            <div className="my-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => onToggleDemoMode(true)}
                className="rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-slate-950 whitespace-nowrap"
              >
                Enable Demo Mode
              </button>
            </div>
          )}

          <div className="my-4 flex-1 space-y-4 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 dark:border-slate-700">
                <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Start a spoken or typed conversation
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  StudyMate AI adapts to {modeInfo.label}, checks what you already know, and guides
                  you step by step. Try one of these starter questions:
                </p>
                <div className="mt-4 space-y-2">
                  {(modeInfo.suggestedQuestions[subject] || []).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendQuestion(q)}
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-cyan-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200"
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
                      ? "ml-auto max-w-[85%] bg-gradient-to-r from-violet-600 to-cyan-600 text-white"
                      : "border border-slate-200 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-950/70"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px] opacity-80">
                    <span className="font-semibold">
                      {msg.role === "user" ? "You" : "StudyMate Mentor"}
                      {msg.isDemo ? " · Demo Sample" : ""}
                    </span>
                    {msg.role === "assistant" && (
                      <button
                        type="button"
                        onClick={() => speakText(msg.spokenSummary || msg.content)}
                        className="inline-flex items-center gap-1 text-cyan-600 hover:underline dark:text-cyan-300"
                      >
                        <Volume2 className="h-3 w-3" />
                        Listen
                      </button>
                    )}
                  </div>
                  {msg.role === "user" ? (
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                  ) : (
                    <MarkdownRenderer content={msg.content} />
                  )}
                </div>
              ))
            )}

            {isThinking && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                Mentor is preparing your explanation...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* 5 Interactive Learning Follow-up Prompts */}
          <div className="border-t border-slate-200/80 pt-3.5 dark:border-slate-800">
            <p className="mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Interactive Learning Follow-Ups
            </p>
            <div className="flex flex-wrap gap-2">
              {FOLLOW_UP_PROMPTS.map((action) => (
                <button
                  key={action}
                  type="button"
                  disabled={isThinking || messages.length === 0}
                  onClick={() => sendQuestion(action)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-cyan-500 hover:text-cyan-700 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-cyan-300 whitespace-nowrap"
                >
                  {action}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
