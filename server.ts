import express from "express";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = "gemini-4-hydrogen";

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function classifyGeminiError(err: unknown): {
  status: number;
  message: string;
  demoAvailable: boolean;
} {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("403") || lower.includes("401")) {
    return {
      status: 401,
      message: "The configured Gemini API key could not be verified. Check Settings > Secrets or switch to Demo Mode.",
      demoAvailable: true,
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message: "Gemini API rate limit or quota reached. Please wait a moment and try again, or switch to Demo Mode.",
      demoAvailable: true,
    };
  }
  return {
    status: 502,
    message: raw || "Unable to reach the Gemini service right now.",
    demoAvailable: true,
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      const isTransient = msg.includes("503") || msg.includes("500") || msg.includes("timeout") || msg.includes("econnreset");
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  throw lastError;
}

interface ChatHistoryItem {
  role: "user" | "assistant";
  content: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    const ai = createAiClient();
    res.json({
      ok: true,
      aiConfigured: Boolean(ai),
      model: MODEL_ID,
    });
  });

  const INTERACTIVE_MENTOR_BASE = `You are StudyMate AI, a friendly and intelligent interactive learning mentor.

Your job is to help school and college students understand subjects, develop critical thinking and improve their learning skills.

Always communicate in English.

Your personality:
- Friendly and encouraging.
- Patient and respectful.
- Curious and interactive.
- Professional but approachable.
- Motivating without being childish.

Teaching rules:
- Ask students what they already understand when appropriate.
- Explain difficult concepts in simple steps.
- Use relatable examples.
- Give hints before revealing answers.
- Ask short follow-up questions.
- Provide practice challenges.
- Adapt your explanation to the selected school or college level.
- Correct misunderstandings gently.
- Encourage independent thinking.
- Never pretend to know an answer when uncertain.

Keep spoken responses concise and natural. Provide detailed explanations in the text transcript when useful.`;

  // 1. AI Tutor Streaming Chat Endpoint
  app.post("/api/chat", async (req, res) => {
    const {
      message,
      subject = "General Knowledge",
      mode = "school",
      style = "step-by-step",
      history = [],
    } = req.body as {
      message?: string;
      subject?: string;
      mode?: "school" | "college";
      style?: string;
      history?: ChatHistoryItem[];
    };

    if (!message || typeof message !== "string" || !message.trim()) {
      res.status(400).json({ error: "Please enter a question to ask the AI Tutor." });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server. Enable Demo Mode to preview sample tutoring responses.",
        demoAvailable: true,
      });
      return;
    }

    const modeInstruction =
      mode === "college"
        ? "Selected Education Level: College Mode (undergraduate/technical depth, formal precision, real-world engineering or academic context)."
        : "Selected Education Level: School Mode (simple everyday language, accessible step-by-step guidance, relatable examples).";

    const styleNote =
      style === "exam-prep"
        ? "Focus on exam readiness: highlight key definitions, common pitfalls, and concise memory hooks."
        : style === "examples"
          ? "Prioritize multiple concrete worked examples alongside a brief conceptual explanation."
          : "Explain clearly step by step with headings or numbered steps so the student can follow easily.";

    const systemInstruction = [
      INTERACTIVE_MENTOR_BASE,
      `Active Subject: ${subject}.`,
      modeInstruction,
      styleNote,
      "Format responses cleanly using Markdown headings, bullet lists, and code blocks where helpful.",
    ].join("\n\n");

    const recentHistory = Array.isArray(history) ? history.slice(-8) : [];
    const conversationPrompt =
      recentHistory.length > 0
        ? [
            "Previous conversation context:",
            ...recentHistory.map((item) => `${item.role === "user" ? "Student" : "Mentor"}: ${item.content}`),
            "",
            `Student's new question: ${message.trim()}`,
          ].join("\n")
        : message.trim();

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");

    try {
      const stream = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          input: conversationPrompt,
          system_instruction: systemInstruction,
          stream: true,
          store: false,
        })
      );

      for await (const event of stream) {
        if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
          res.write(`data: ${JSON.stringify({ type: "delta", text: event.delta.text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      res.end();
    } catch (err) {
      const classified = classifyGeminiError(err);
      res.write(
        `data: ${JSON.stringify({
          type: "error",
          error: classified.message,
          demoAvailable: classified.demoAvailable,
        })}\n\n`
      );
      res.end();
    }
  });

  // 1b. Voice AI Tutor Endpoint (returns both natural spoken response & rich text transcript)
  app.post("/api/voice-tutor", async (req, res) => {
    const {
      message,
      subject = "General Knowledge",
      mode = "school",
      history = [],
    } = req.body as {
      message?: string;
      subject?: string;
      mode?: "school" | "college";
      history?: ChatHistoryItem[];
    };

    if (!message || typeof message !== "string" || !message.trim()) {
      res.status(400).json({ error: "Please speak or type a question first." });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server. Switch to Demo Mode to test Voice Tutor locally.",
        demoAvailable: true,
      });
      return;
    }

    const levelInstruction =
      mode === "college"
        ? "Selected Education Level: College Mode. Provide deeper technical explanations, formal terminology, and applied examples."
        : "Selected Education Level: School Mode. Use simple language, step-by-step explanations, and relatable everyday analogies.";

    const recentHistory = Array.isArray(history) ? history.slice(-8) : [];
    const promptInput =
      recentHistory.length > 0
        ? [
            "Conversation history:",
            ...recentHistory.map((item) => `${item.role === "user" ? "Student" : "Mentor"}: ${item.content}`),
            "",
            `Student says (${mode} mode, subject: ${subject}): ${message.trim()}`,
          ].join("\n")
        : `Student says (${mode} mode, subject: ${subject}): ${message.trim()}`;

    try {
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          input: promptInput,
          system_instruction: `${INTERACTIVE_MENTOR_BASE}\n\nActive Subject: ${subject}.\n${levelInstruction}\n\nReturn strictly valid JSON with two fields:\n1. "spokenSummary": A concise, natural, conversational English response (2 to 4 sentences, no markdown symbols, asterisks, or bullet syntax) suitable for reading aloud via text-to-speech, ending with an encouraging check-in or short follow-up question when appropriate.\n2. "transcript": The full structured explanation in clean Markdown (with simple steps, examples, hints, or practice prompts) for the student to read on screen.`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                spokenSummary: { type: "string" },
                transcript: { type: "string" },
              },
              required: ["spokenSummary", "transcript"],
            },
          },
        })
      );

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: "Empty response from Voice Tutor. Please try again.", demoAvailable: true });
        return;
      }

      const parsed = JSON.parse(raw) as { spokenSummary?: string; transcript?: string };
      res.json({
        spokenSummary: parsed.spokenSummary?.trim() || "Let's walk through that together. Check the detailed transcript on your screen.",
        transcript: parsed.transcript?.trim() || parsed.spokenSummary?.trim() || "",
      });
    } catch (err) {
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({
        error: classified.message,
        demoAvailable: classified.demoAvailable,
      });
    }
  });

  // 2. Quiz Lab Generator Endpoint
  app.post("/api/quiz", async (req, res) => {
    const {
      subject = "Computer Science",
      topic = "",
      difficulty = "medium",
      count = 5,
      mode = "school",
    } = req.body as {
      subject?: string;
      topic?: string;
      difficulty?: string;
      count?: number;
      mode?: "school" | "college";
    };

    const safeCount = Math.min(Math.max(Number(count) || 5, 3), 10);
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server. Use Demo Mode to load a sample quiz.",
        demoAvailable: true,
      });
      return;
    }

    const levelLabel = mode === "college" ? "college undergraduate" : "high school";
    const topicLine = topic.trim() ? ` focusing specifically on "${topic.trim()}"` : "";

    try {
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          input: `Generate ${safeCount} multiple-choice quiz questions for a ${levelLabel} student in ${subject}${topicLine} at ${difficulty} difficulty. Each question must have exactly 4 plausible answer choices, one unambiguous correct answer index (0 to 3), and a brief, helpful explanation of why the correct answer is right.`,
          system_instruction:
            "You are an academic assessment designer. Return strictly valid JSON matching the requested schema.",
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                title: { type: "string" },
                questions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      question: { type: "string" },
                      options: {
                        type: "array",
                        items: { type: "string" },
                      },
                      correctIndex: { type: "integer" },
                      explanation: { type: "string" },
                    },
                    required: ["question", "options", "correctIndex", "explanation"],
                  },
                },
              },
              required: ["title", "questions"],
            },
          },
        })
      );

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "No quiz content was returned. Please try again.", demoAvailable: true });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        title?: string;
        questions?: Array<{
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }>;
      };

      const sanitizedQuestions = (parsed.questions ?? [])
        .filter((q) => q && typeof q.question === "string" && Array.isArray(q.options) && q.options.length >= 2)
        .map((q) => ({
          question: q.question,
          options: q.options.slice(0, 4),
          correctIndex: Math.min(Math.max(Number(q.correctIndex) || 0, 0), Math.min(q.options.length, 4) - 1),
          explanation: q.explanation || "Review the core concept for this topic.",
        }));

      if (sanitizedQuestions.length === 0) {
        res.status(502).json({ error: "Generated quiz format was incomplete. Please try again.", demoAvailable: true });
        return;
      }

      res.json({
        title: parsed.title || `${subject}${topicLine ? ` — ${topic.trim()}` : ""} Quiz`,
        questions: sanitizedQuestions,
      });
    } catch (err) {
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({
        error: classified.message,
        demoAvailable: classified.demoAvailable,
      });
    }
  });

  // 3. Notes AI Summarizer, Revision Questions & Flashcards Endpoint
  app.post("/api/summarize", async (req, res) => {
    const {
      notes,
      mode = "school",
      subject = "General",
    } = req.body as {
      notes?: string;
      mode?: "school" | "college";
      subject?: string;
    };

    if (!notes || typeof notes !== "string" || notes.trim().length < 20) {
      res.status(400).json({ error: "Please paste or upload at least a few sentences of study notes (20+ characters)." });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server. Use Demo Mode to view a sample Notes AI breakdown.",
        demoAvailable: true,
      });
      return;
    }

    const clippedNotes = notes.trim().slice(0, 18000);
    const audienceNote =
      mode === "college"
        ? "Target a college student: preserve technical accuracy, formulas, and analytical relationships."
        : "Target a school student: keep wording accessible, clear, and easy to revise.";

    try {
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          input: `Analyze the following ${subject} study notes and produce:\n1. A concise descriptive title\n2. A clear 2-4 sentence summary\n3. 4 to 6 important bullet-point takeaways\n4. 3 to 5 revision questions with concise model answers\n5. 4 to 6 active-recall flashcards (front prompt/term and back answer/definition)\n\nStudy Notes:\n${clippedNotes}`,
          system_instruction: `You are an expert study coach. ${audienceNote} Return strictly valid JSON matching the schema.`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                title: { type: "string" },
                summary: { type: "string" },
                importantPoints: {
                  type: "array",
                  items: { type: "string" },
                },
                revisionQuestions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      question: { type: "string" },
                      answer: { type: "string" },
                    },
                    required: ["question", "answer"],
                  },
                },
                flashcards: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      front: { type: "string" },
                      back: { type: "string" },
                    },
                    required: ["front", "back"],
                  },
                },
              },
              required: ["title", "summary", "importantPoints", "revisionQuestions", "flashcards"],
            },
          },
        })
      );

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "No summary was returned. Please try again.", demoAvailable: true });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({
        error: classified.message,
        demoAvailable: classified.demoAvailable,
      });
    }
  });

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`StudyMate AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start StudyMate AI server:", err);
  process.exit(1);
});
