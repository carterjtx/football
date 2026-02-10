import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { chatMessageSchema } from '@/lib/validators';


export async function GET(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;
  const url = new URL(req.url);
  const limit = parseInt(url.searchParams.get('limit') || '50');
  const cursor = url.searchParams.get('cursor');

  const messages = await prisma.chatMessage.findMany({
    where: { seasonId, muted: false, ...(cursor ? { id: { lt: cursor } } : {}) },
    include: { user: { select: { id: true, name: true, image: true } } },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return NextResponse.json(messages.reverse());
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;
  const body = await req.json();
  const parsed = chatMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const membership = await prisma.membership.findUnique({
    where: { userId_seasonId: { userId: user.id, seasonId } },
  });
  if (!membership) return NextResponse.json({ error: 'Not a member' }, { status: 403 });

  const message = await prisma.chatMessage.create({
    data: { seasonId, userId: user.id, text: parsed.data.text },
    include: { user: { select: { id: true, name: true, image: true } } },
  });

  return NextResponse.json(message, { status: 201 });
}
