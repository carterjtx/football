import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';


export async function POST(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;
  const { joinCode } = await req.json();

  const season = await prisma.season.findUnique({ where: { id: seasonId } });
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });
  if (season.joinCode !== joinCode) return NextResponse.json({ error: 'Invalid join code' }, { status: 403 });

  const existing = await prisma.membership.findUnique({
    where: { userId_seasonId: { userId: user.id, seasonId } },
  });
  if (existing) return NextResponse.json({ error: 'Already a member' }, { status: 409 });

  const membership = await prisma.membership.create({
    data: {
      userId: user.id,
      seasonId,
      role: 'MEMBER',
      pointsBalance: season.startingPoints,
    },
  });

  // Update any pending invites
  await prisma.invite.updateMany({
    where: { seasonId, email: user.email ?? undefined, status: 'PENDING' },
    data: { status: 'ACCEPTED' },
  });

  return NextResponse.json(membership, { status: 201 });
}
