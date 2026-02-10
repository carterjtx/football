import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';


export async function GET(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;

  const season = await prisma.season.findUnique({
    where: { id: seasonId },
    include: {
      owner: { select: { id: true, name: true, image: true } },
      memberships: {
        include: { user: { select: { id: true, name: true, image: true } } },
        orderBy: { pointsBalance: 'desc' },
      },
      teamStats: {
        include: { team: true },
        orderBy: [{ wins: 'desc' }, { pointsFor: 'desc' }],
      },
    },
  });

  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });

  const membership = season.memberships.find(m => m.userId === user.id);
  if (!membership) return NextResponse.json({ error: 'Not a member' }, { status: 403 });

  return NextResponse.json(season);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;

  const membership = await prisma.membership.findUnique({
    where: { userId_seasonId: { userId: user.id, seasonId } },
  });

  if (!membership || (membership.role !== 'OWNER' && membership.role !== 'CO_OWNER')) {
    return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
  }

  const body = await req.json();
  const season = await prisma.season.update({
    where: { id: seasonId },
    data: body,
  });

  return NextResponse.json(season);
}
