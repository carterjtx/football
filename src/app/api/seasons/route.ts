import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { createSeasonSchema } from '@/lib/validators';
import { generateRegularSeasonSchedule } from '@/lib/simulator/schedule';
import { v4 as uuid } from 'uuid';


export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const seasons = await prisma.season.findMany({
    where: { memberships: { some: { userId: user.id } } },
    include: { 
      owner: { select: { name: true } },
      memberships: { select: { id: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(seasons);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createSeasonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const joinCode = uuid().slice(0, 8).toUpperCase();
    const data = parsed.data;

    const season = await prisma.season.create({
      data: {
        name: data.name,
        ownerId: user.id,
        joinCode,
        chaosLevel: data.chaosLevel,
        startingPoints: data.startingPoints,
        weeklyBonus: data.weeklyBonus,
        maxStakePerBet: data.maxStakePerBet,
        maxBetsPerWeek: data.maxBetsPerWeek,
        playoffFormat: data.playoffFormat,
        enabledMarkets: data.enabledMarkets,
        seed: data.seed || null,
      },
    });

    // Create owner membership
    await prisma.membership.create({
      data: {
        userId: user.id,
        seasonId: season.id,
        role: 'OWNER',
        pointsBalance: data.startingPoints,
      },
    });

    // Create team stats from baseline
    const teams = await prisma.team.findMany();
    const baselineStats = await prisma.teamSeasonStats.findMany({
      where: { season: { status: 'CREATED' } },
      take: 32,
    });

    for (const team of teams) {
      const baseline = baselineStats.find(b => b.teamId === team.id);
      await prisma.teamSeasonStats.create({
        data: {
          seasonId: season.id,
          teamId: team.id,
          offenseRating: baseline?.offenseRating ?? 50,
          defenseRating: baseline?.defenseRating ?? 50,
          pace: baseline?.pace ?? 50,
          turnoverRate: baseline?.turnoverRate ?? 0.05,
          injuryResilience: baseline?.injuryResilience ?? 0.8,
          specialTeams: baseline?.specialTeams ?? 50,
        },
      });
    }

    // Generate schedule
    const teamInfos = teams.map(t => ({
      id: t.id,
      conference: t.conference,
      division: t.division,
    }));
    const schedule = generateRegularSeasonSchedule(teamInfos);

    const baseDate = new Date();
    for (const entry of schedule) {
      const kickoff = new Date(baseDate);
      kickoff.setDate(kickoff.getDate() + (entry.week - 1) * 7);
      kickoff.setHours(13, 0, 0, 0);

      await prisma.scheduleGame.create({
        data: {
          seasonId: season.id,
          week: entry.week,
          homeTeamId: entry.homeTeamId,
          awayTeamId: entry.awayTeamId,
          kickoffTime: kickoff,
        },
      });
    }

    return NextResponse.json(season, { status: 201 });
  } catch (error) {
    console.error('Create season error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
