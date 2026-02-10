import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';


export async function GET(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;
  const url = new URL(req.url);
  const week = url.searchParams.get('week');

  if (week) {
    const snapshot = await prisma.leaderboardSnapshot.findUnique({
      where: { seasonId_week: { seasonId, week: parseInt(week) } },
    });
    return NextResponse.json(snapshot ? JSON.parse(snapshot.rankingsJson) : []);
  }

  // Current leaderboard
  const members = await prisma.membership.findMany({
    where: { seasonId },
    include: {
      user: { select: { id: true, name: true, image: true } },
    },
    orderBy: { pointsBalance: 'desc' },
  });

  // Compute stats
  const leaderboard = await Promise.all(members.map(async (m, idx) => {
    const bets = await prisma.bet.findMany({
      where: { userId: m.userId, seasonId, result: { not: 'PENDING' } },
    });
    const won = bets.filter(b => b.result === 'WON').length;
    const totalStaked = bets.reduce((sum, b) => sum + b.stake, 0);
    const totalPayout = bets.reduce((sum, b) => sum + b.payout, 0);
    const roi = totalStaked > 0 ? ((totalPayout - totalStaked) / totalStaked * 100) : 0;

    // Streak
    let streak = 0;
    const sortedBets = [...bets].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    for (const bet of sortedBets) {
      if (bet.result === 'WON') streak++;
      else break;
    }

    return {
      rank: idx + 1,
      userId: m.userId,
      name: m.user.name,
      image: m.user.image,
      points: m.pointsBalance,
      correctPicks: won,
      totalBets: bets.length,
      roi: Math.round(roi * 10) / 10,
      streak,
      role: m.role,
    };
  }));

  return NextResponse.json(leaderboard);
}
