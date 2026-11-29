import { NextRequest, NextResponse } from "next/server";
import { readJSON, writeJSON } from "@/lib/storage";
import { ChatMessage, Note } from "@/lib/types";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

const FILE = "chat-history.json";
const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434/api/chat";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3";

export async function GET() {
  const history = readJSON<ChatMessage[]>(FILE, []);
  return NextResponse.json(history);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { message, useNotes } = body;

  if (!message?.trim()) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  const history = readJSON<ChatMessage[]>(FILE, []);

  // System prompt (optionally enriched with the student's notes)
  let system =
    "You are Lumina AI, a helpful study assistant for students. Be concise and helpful.";
  if (useNotes) {
    const notes = readJSON<Note[]>("notes.json", []);
    if (notes.length > 0) {
      const notesSummary = notes
        .slice(0, 5)
        .map((n) => `Title: ${n.title}\nContent: ${n.content.slice(0, 2000)}`)
        .join("\n\n---\n\n");
      system += `\n\nHere are some of the student's notes for context. Use them when relevant:\n\n${notesSummary}`;
    }
  }

  const userMsg: ChatMessage = {
    id: randomUUID(),
    role: "user",
    content: message,
    timestamp: new Date().toISOString(),
  };

  // Send recent turns so the model actually remembers the conversation
  const recent = [...history, userMsg]
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content }));

  try {
    const ollamaRes = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: [{ role: "system", content: system }, ...recent],
        stream: false,
      }),
      signal: AbortSignal.timeout(120000),
    });

    if (!ollamaRes.ok) {
      throw new Error(`Ollama responded with ${ollamaRes.status}`);
    }

    const data = await ollamaRes.json();
    const aiContent = data.message?.content || "Sorry, I couldn't generate a response.";

    const aiMsg: ChatMessage = {
      id: randomUUID(),
      role: "assistant",
      content: aiContent,
      timestamp: new Date().toISOString(),
    };
    history.push(userMsg, aiMsg);
    writeJSON(FILE, history);

    return NextResponse.json({ message: aiMsg, history });
  } catch (error: unknown) {
    // Don't persist failures into the history (they polluted future prompts);
    // report them to the client with a proper error status instead.
    const errMsg: ChatMessage = {
      id: randomUUID(),
      role: "assistant",
      content: `⚠️ Could not reach Ollama. Make sure it is running (\`ollama serve\`) and the model is installed (\`ollama pull ${OLLAMA_MODEL}\`).`,
      timestamp: new Date().toISOString(),
    };
    return NextResponse.json(
      { message: errMsg, history: [...history, userMsg, errMsg], error: String(error) },
      { status: 502 }
    );
  }
}

export async function DELETE() {
  writeJSON(FILE, []);
  return NextResponse.json({ success: true });
}
