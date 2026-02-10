import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';


export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      createdAt: true,
      memberships: {
        include: {
          season: { select: { id: true, name: true, status: true } },
        },
      },
      achievements: true,
      bets: {
        where: { result: { not: 'PENDING' } },
        select: { result: true, stake: true, payout: true, odds: true },
      },
    },
  });

  if (!profile) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const totalBets = profile.bets.length;
  const wins = profile.bets.filter(b => b.result === 'WON').length;
  const totalStaked = profile.bets.reduce((s, b) => s + b.stake, 0);
  const totalPayout = profile.bets.reduce((s, b) => s + b.payout, 0);
  const roi = totalStaked > 0 ? ((totalPayout - totalStaked) / totalStaked * 100) : 0;

  return NextResponse.json({
    ...profile,
    stats: { totalBets, wins, losses: totalBets - wins, roi: Math.round(roi * 10) / 10, totalStaked, totalPayout },
  });
}
