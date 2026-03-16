import { NextRequest, NextResponse } from 'next/server';
import { getChatHistory } from '@/lib/mcp-agent';

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get('email');

  if (!email) {
    return NextResponse.json(
      { error: 'email query parameter is required' },
      { status: 400 }
    );
  }

  try {
    const history = await getChatHistory(email);
    return NextResponse.json({ history });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Internal server error';
    console.error('Chat history error:', err);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
