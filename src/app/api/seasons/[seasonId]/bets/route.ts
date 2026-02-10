import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { placeBetSchema } from '@/lib/validators';
import { detectOppositeBets } from '@/lib/bet-settlement';


export async function GET(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;
  const url = new URL(req.url);
  const week = url.searchParams.get('week');

  const bets = await prisma.bet.findMany({
    where: {
      seasonId,
      userId: user.id,
      ...(week ? { game: { week: parseInt(week) } } : {}),
    },
    include: {
      game: { include: { homeTeam: true, awayTeam: true, result: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(bets);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;

  try {
    const body = await req.json();
    const parsed = placeBetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const { gameId, type, market, odds, stake } = parsed.data;

    // Get season and membership
    const season = await prisma.season.findUnique({ where: { id: seasonId } });
    if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });

    // Check market is enabled
    if (!season.enabledMarkets.includes(type)) {
      return NextResponse.json({ error: 'This market is not enabled for this season' }, { status: 400 });
    }

    const membership = await prisma.membership.findUnique({
      where: { userId_seasonId: { userId: user.id, seasonId } },
    });
    if (!membership) return NextResponse.json({ error: 'Not a member' }, { status: 403 });

    // Check game is still open
    const game = await prisma.scheduleGame.findUnique({ where: { id: gameId } });
    if (!game || game.status !== 'SCHEDULED') {
      return NextResponse.json({ error: 'Game is not open for betting' }, { status: 400 });
    }

    // Check kickoff time
    if (game.kickoffTime && new Date() >= game.kickoffTime) {
      return NextResponse.json({ error: 'Bets are locked after kickoff' }, { status: 400 });
    }

    // Check stake limits
    if (stake > season.maxStakePerBet) {
      return NextResponse.json({ error: `Max stake is ${season.maxStakePerBet}` }, { status: 400 });
    }

    // Check balance
    if (stake > membership.pointsBalance) {
      return NextResponse.json({ error: 'Insufficient points' }, { status: 400 });
    }

    // Check weekly bet limit
    const weekBets = await prisma.bet.count({
      where: { userId: user.id, seasonId, game: { week: game.week } },
    });
    if (weekBets >= season.maxBetsPerWeek) {
      return NextResponse.json({ error: `Max ${season.maxBetsPerWeek} bets per week` }, { status: 400 });
    }

    // Anti-cheese: check for opposite bets
    const existingBets = await prisma.bet.findMany({
      where: { userId: user.id, seasonId, gameId, result: 'PENDING' },
      select: { type: true, market: true, gameId: true },
    });

    if (detectOppositeBets(existingBets, { type, market, gameId })) {
      return NextResponse.json({ error: 'Cannot place opposite bets on the same market' }, { status: 400 });
    }

    // Deduct points
    await prisma.membership.update({
      where: { id: membership.id },
      data: { pointsBalance: { decrement: stake } },
    });

    // Create bet
    const bet = await prisma.bet.create({
      data: { seasonId, userId: user.id, gameId, type, market, odds, stake },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'BET_PLACED',
        details: JSON.stringify({ betId: bet.id, type, market, odds, stake, gameId }),
      },
    });

    return NextResponse.json(bet, { status: 201 });
  } catch (error) {
    console.error('Place bet error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
