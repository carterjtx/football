import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';


export async function GET(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;
  const invites = await prisma.invite.findMany({
    where: { seasonId },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(invites);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;
  const membership = await prisma.membership.findUnique({
    where: { userId_seasonId: { userId: user.id, seasonId } },
  });

  if (!membership || membership.role === 'MEMBER') {
    return NextResponse.json({ error: 'Only owners can invite' }, { status: 403 });
  }

  const { email } = await req.json();
  const season = await prisma.season.findUnique({ where: { id: seasonId } });
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });

  const shareLink = `${process.env.NEXTAUTH_URL}/join?code=${season.joinCode}`;

  const invite = await prisma.invite.create({
    data: { seasonId, email: email || null, shareLink },
  });

  return NextResponse.json(invite, { status: 201 });
}
