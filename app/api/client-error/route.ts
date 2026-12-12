import { NextResponse } from 'next/server';

/** Logs browser errors so they show up in Vercel's runtime logs. */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : undefined);

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 8_000) return new NextResponse(null, { status: 413 });
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    console.error('[client-error]', {
      source: clip(data.source, 40),
      message: clip(data.message, 500),
      digest: clip(data.digest, 80),
      path: clip(data.path, 200),
      stack: clip(data.stack, 2000),
      userAgent: request.headers.get('user-agent')?.slice(0, 200),
    });
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  return new NextResponse(null, { status: 204 });
}
