import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';


export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { joinCode } = await req.json();
  if (!joinCode) return NextResponse.json({ error: 'Join code required' }, { status: 400 });

  const season = await prisma.season.findUnique({ where: { joinCode: joinCode.toUpperCase() } });
  if (!season) return NextResponse.json({ error: 'Invalid join code' }, { status: 404 });

  const existing = await prisma.membership.findUnique({
    where: { userId_seasonId: { userId: user.id, seasonId: season.id } },
  });
  if (existing) return NextResponse.json({ error: 'Already a member', seasonId: season.id }, { status: 409 });

  const membership = await prisma.membership.create({
    data: {
      userId: user.id,
      seasonId: season.id,
      role: 'MEMBER',
      pointsBalance: season.startingPoints,
    },
  });

  return NextResponse.json({ ...membership, seasonId: season.id }, { status: 201 });
}
