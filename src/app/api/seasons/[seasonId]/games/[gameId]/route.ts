import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';


export async function GET(req: NextRequest, { params }: { params: Promise<{ seasonId: string; gameId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId, gameId } = await params;

  const game = await prisma.scheduleGame.findUnique({
    where: { id: gameId },
    include: {
      homeTeam: true,
      awayTeam: true,
      result: true,
      bets: {
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!game || game.seasonId !== seasonId) {
    return NextResponse.json({ error: 'Game not found' }, { status: 404 });
  }

  return NextResponse.json(game);
}
