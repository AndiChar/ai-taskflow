import { NextRequest, NextResponse } from 'next/server';

const OLLAMA_URL = process.env.OLLAMA_URL ?? 'http://localhost:11434/api/chat';
const MODEL = process.env.OLLAMA_MODEL ?? 'qwen2.5-coder:14b';
const HISTORY_LIMIT = 30;

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'messages must be a non-empty array' },
        { status: 400 }
      );
    }

    // Не даём истории переполнить контекст модели
    const trimmed = messages.slice(-HISTORY_LIMIT);

    const ollamaRes = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, messages: trimmed, stream: true }),
      signal: AbortSignal.timeout(180_000),
    });

    if (!ollamaRes.ok) {
      const errText = await ollamaRes.text();
      return NextResponse.json({ error: errText }, { status: ollamaRes.status });
    }

    if (!ollamaRes.body) {
      return NextResponse.json(
        { error: 'Ollama returned empty body' },
        { status: 502 }
      );
    }

    return new NextResponse(ollamaRes.body, {
      headers: {
        'Content-Type': 'application/x-ndjson',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
