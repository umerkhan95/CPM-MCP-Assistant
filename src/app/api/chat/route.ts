import { NextRequest, NextResponse } from 'next/server';
import { chat } from '@/lib/mcp-agent';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { email, message } = body;

  if (!email || !message) {
    return NextResponse.json(
      { error: 'email and message are required' },
      { status: 400 }
    );
  }

  try {
    const response = await chat(email, message);
    return NextResponse.json({ response });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Internal server error';
    console.error('Chat error:', err);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
