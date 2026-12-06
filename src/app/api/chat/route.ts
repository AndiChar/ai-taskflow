import { NextRequest, NextResponse } from 'next/server';

const OLLAMA_URL = 'http://localhost:11434/api/chat';
const MODEL = 'qwen2.5-coder:14b';

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();
    const ollamaRes = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, messages, stream: true }),
    });
    if (!ollamaRes.ok) {
      const errText = await ollamaRes.text();
      return NextResponse.json({ error: errText }, { status: ollamaRes.status });
    }
    return new NextResponse(ollamaRes.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}