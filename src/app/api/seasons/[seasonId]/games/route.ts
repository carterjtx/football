import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { generateBettingLines } from '@/lib/simulator/odds';
import type { TeamRatings } from '@/lib/simulator/types';


export async function GET(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;
  const url = new URL(req.url);
  const week = url.searchParams.get('week');

  const games = await prisma.scheduleGame.findMany({
    where: {
      seasonId,
      ...(week ? { week: parseInt(week) } : {}),
    },
    include: {
      homeTeam: true,
      awayTeam: true,
      result: true,
    },
    orderBy: [{ week: 'asc' }, { kickoffTime: 'asc' }],
  });

  // If games are scheduled, generate betting lines
  const season = await prisma.season.findUnique({ where: { id: seasonId } });
  const teamStats = await prisma.teamSeasonStats.findMany({ where: { seasonId } });
  const statsMap = new Map(teamStats.map(s => [s.teamId, s]));

  const gamesWithLines = games.map(game => {
    if (game.status !== 'SCHEDULED' || !season) return { ...game, lines: null };

    const homeStat = statsMap.get(game.homeTeamId);
    const awayStat = statsMap.get(game.awayTeamId);
    if (!homeStat || !awayStat) return { ...game, lines: null };

    const homeRatings: TeamRatings = {
      teamId: game.homeTeamId,
      teamName: game.homeTeam.name,
      abbrev: game.homeTeam.abbrev,
      offenseRating: homeStat.offenseRating,
      defenseRating: homeStat.defenseRating,
      pace: homeStat.pace,
      turnoverRate: homeStat.turnoverRate,
      injuryResilience: homeStat.injuryResilience,
      specialTeams: homeStat.specialTeams,
      offenseModifier: homeStat.offenseModifier,
      defenseModifier: homeStat.defenseModifier,
      modifierWeeksLeft: homeStat.modifierWeeksLeft,
    };

    const awayRatings: TeamRatings = {
      teamId: game.awayTeamId,
      teamName: game.awayTeam.name,
      abbrev: game.awayTeam.abbrev,
      offenseRating: awayStat.offenseRating,
      defenseRating: awayStat.defenseRating,
      pace: awayStat.pace,
      turnoverRate: awayStat.turnoverRate,
      injuryResilience: awayStat.injuryResilience,
      specialTeams: awayStat.specialTeams,
      offenseModifier: awayStat.offenseModifier,
      defenseModifier: awayStat.defenseModifier,
      modifierWeeksLeft: awayStat.modifierWeeksLeft,
    };

    const lines = generateBettingLines(
      game.id, homeRatings, awayRatings,
      season.chaosLevel, game.week, game.homeTeam.dome,
      season.seed || undefined
    );

    return { ...game, lines };
  });

  return NextResponse.json(gamesWithLines);
}
