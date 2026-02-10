import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';


export async function GET(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;

  const membership = await prisma.membership.findUnique({
    where: { userId_seasonId: { userId: user.id, seasonId } },
  });
  if (!membership || membership.role !== 'OWNER') {
    return NextResponse.json({ error: 'Only owner can export' }, { status: 403 });
  }

  const url = new URL(req.url);
  const type = url.searchParams.get('type') || 'standings';

  if (type === 'standings') {
    const standings = await prisma.teamSeasonStats.findMany({
      where: { seasonId },
      include: { team: { select: { name: true, abbrev: true, conference: true, division: true } } },
      orderBy: [{ wins: 'desc' }, { pointsFor: 'desc' }],
    });

    const csv = [
      'Team,Abbrev,Conference,Division,Wins,Losses,Ties,Points For,Points Against',
      ...standings.map(s =>
        `${s.team.name},${s.team.abbrev},${s.team.conference},${s.team.division},${s.wins},${s.losses},${s.ties},${s.pointsFor},${s.pointsAgainst}`
      ),
    ].join('\n');

    return new NextResponse(csv, {
      headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=standings.csv' },
    });
  }

  if (type === 'results') {
    const games = await prisma.scheduleGame.findMany({
      where: { seasonId, status: 'FINAL' },
      include: { homeTeam: true, awayTeam: true, result: true },
      orderBy: { week: 'asc' },
    });

    const csv = [
      'Week,Home Team,Away Team,Home Score,Away Score,Winner',
      ...games.map(g =>
        `${g.week},${g.homeTeam.abbrev},${g.awayTeam.abbrev},${g.result?.homeScore ?? ''},${g.result?.awayScore ?? ''},${g.result?.winnerTeamId ? (g.result.winnerTeamId === g.homeTeamId ? g.homeTeam.abbrev : g.awayTeam.abbrev) : 'TIE'}`
      ),
    ].join('\n');

    return new NextResponse(csv, {
      headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=results.csv' },
    });
  }

  if (type === 'bets') {
    const bets = await prisma.bet.findMany({
      where: { seasonId },
      include: {
        user: { select: { name: true } },
        game: { include: { homeTeam: true, awayTeam: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    const csv = [
      'User,Type,Market,Odds,Stake,Result,Payout,Game',
      ...bets.map(b =>
        `${b.user.name},${b.type},${b.market},${b.odds},${b.stake},${b.result},${b.payout},${b.game ? `${b.game.homeTeam.abbrev} vs ${b.game.awayTeam.abbrev}` : 'N/A'}`
      ),
    ].join('\n');

    return new NextResponse(csv, {
      headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=bets.csv' },
    });
  }

  return NextResponse.json({ error: 'Invalid export type' }, { status: 400 });
}
