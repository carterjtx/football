import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { simulateWeek } from '@/lib/simulator/engine';
import { settleBetsForGame } from '@/lib/bet-settlement';
import { checkAndAwardAchievements } from '@/lib/achievements';
import type { TeamRatings } from '@/lib/simulator/types';


export async function POST(req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { seasonId } = await params;

  const membership = await prisma.membership.findUnique({
    where: { userId_seasonId: { userId: user.id, seasonId } },
  });
  if (!membership || membership.role === 'MEMBER') {
    return NextResponse.json({ error: 'Only owners/co-owners can simulate' }, { status: 403 });
  }

  const season = await prisma.season.findUnique({
    where: { id: seasonId },
    include: { teamStats: { include: { team: true } } },
  });
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });

  const { mode, gameId } = await req.json();
  const nextWeek = season.currentWeek + 1;

  const games = await prisma.scheduleGame.findMany({
    where: {
      seasonId,
      week: nextWeek,
      status: 'SCHEDULED',
      ...(mode === 'single' && gameId ? { id: gameId } : {}),
    },
    include: { homeTeam: true, awayTeam: true },
  });

  if (games.length === 0) {
    return NextResponse.json({ error: 'No games to simulate' }, { status: 400 });
  }

  // Lock bets for these games
  await prisma.bet.updateMany({
    where: {
      gameId: { in: games.map(g => g.id) },
      result: 'PENDING',
    },
    data: {},
  });

  // Notify bet locks
  const affectedBets = await prisma.bet.findMany({
    where: { gameId: { in: games.map(g => g.id) }, result: 'PENDING' },
    select: { userId: true, seasonId: true },
  });
  for (const bet of affectedBets) {
    await prisma.notification.create({
      data: { userId: bet.userId, seasonId: bet.seasonId, type: 'BET_LOCKED', text: 'Your bets have been locked for simulation.' },
    });
  }

  const statsMap = new Map(season.teamStats.map(s => [s.teamId, s]));

  const simInputs = games.map(game => {
    const homeStat = statsMap.get(game.homeTeamId)!;
    const awayStat = statsMap.get(game.awayTeamId)!;
    return {
      id: game.id,
      homeTeam: {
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
      } as TeamRatings,
      awayTeam: {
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
      } as TeamRatings,
      homeDome: game.homeTeam.dome,
      isPlayoff: game.isPlayoff,
    };
  });

  const results = simulateWeek(simInputs, season.chaosLevel, nextWeek, season.seed || undefined);

  const gameResults = [];
  for (const { gameId: gId, result, injuries } of results) {
    // Save game result
    const gameResult = await prisma.gameResult.create({
      data: {
        gameId: gId,
        homeScore: result.homeScore,
        awayScore: result.awayScore,
        winnerTeamId: result.winnerId || null,
        simulatedStatsJson: JSON.stringify(result.stats),
        recapText: result.recap,
        highlightsJson: JSON.stringify(result.highlights),
        keyEvents: JSON.stringify(result.keyEvents),
      },
    });

    // Update game status
    await prisma.scheduleGame.update({
      where: { id: gId },
      data: { status: 'FINAL' },
    });

    // Get game info for settlement
    const game = games.find(g => g.id === gId)!;

    // Settle bets
    await settleBetsForGame({
      gameId: gId,
      homeScore: result.homeScore,
      awayScore: result.awayScore,
      homeTeamId: game.homeTeamId,
      awayTeamId: game.awayTeamId,
    });

    // Update team standings
    const winnerId = result.winnerId;
    const loserId = winnerId === game.homeTeamId ? game.awayTeamId : game.homeTeamId;
    const isTie = !winnerId;

    if (isTie) {
      await prisma.teamSeasonStats.update({
        where: { seasonId_teamId: { seasonId, teamId: game.homeTeamId } },
        data: { ties: { increment: 1 }, pointsFor: { increment: result.homeScore }, pointsAgainst: { increment: result.awayScore }, streak: 0 },
      });
      await prisma.teamSeasonStats.update({
        where: { seasonId_teamId: { seasonId, teamId: game.awayTeamId } },
        data: { ties: { increment: 1 }, pointsFor: { increment: result.awayScore }, pointsAgainst: { increment: result.homeScore }, streak: 0 },
      });
    } else {
      const winnerPF = winnerId === game.homeTeamId ? result.homeScore : result.awayScore;
      const winnerPA = winnerId === game.homeTeamId ? result.awayScore : result.homeScore;
      const loserPF = winnerPA;
      const loserPA = winnerPF;

      const winnerStat = statsMap.get(winnerId);
      const loserStat = statsMap.get(loserId);

      await prisma.teamSeasonStats.update({
        where: { seasonId_teamId: { seasonId, teamId: winnerId } },
        data: {
          wins: { increment: 1 },
          pointsFor: { increment: winnerPF },
          pointsAgainst: { increment: winnerPA },
          streak: (winnerStat?.streak ?? 0) > 0 ? { increment: 1 } : 1,
        },
      });
      await prisma.teamSeasonStats.update({
        where: { seasonId_teamId: { seasonId, teamId: loserId } },
        data: {
          losses: { increment: 1 },
          pointsFor: { increment: loserPF },
          pointsAgainst: { increment: loserPA },
          streak: (loserStat?.streak ?? 0) < 0 ? { decrement: 1 } : -1,
        },
      });
    }

    // Apply injuries
    for (const injury of injuries) {
      await prisma.teamSeasonStats.update({
        where: { seasonId_teamId: { seasonId, teamId: injury.teamId } },
        data: {
          offenseModifier: { increment: injury.offenseImpact },
          defenseModifier: { increment: injury.defenseImpact },
          modifierWeeksLeft: injury.weeksOut,
        },
      });

      await prisma.timelineEvent.create({
        data: {
          seasonId,
          week: nextWeek,
          type: 'INJURY',
          title: 'Injury Report',
          body: injury.description,
        },
      });
    }

    gameResults.push(gameResult);
  }

  // Decay injury modifiers
  await prisma.$executeRaw`
    UPDATE "TeamSeasonStats" 
    SET "modifierWeeksLeft" = "modifierWeeksLeft" - 1
    WHERE "seasonId" = ${seasonId} AND "modifierWeeksLeft" > 0
  `;
  await prisma.$executeRaw`
    UPDATE "TeamSeasonStats"
    SET "offenseModifier" = 0, "defenseModifier" = 0
    WHERE "seasonId" = ${seasonId} AND "modifierWeeksLeft" <= 0 AND ("offenseModifier" != 0 OR "defenseModifier" != 0)
  `;

  // Check if all games for this week are done
  const remainingGames = await prisma.scheduleGame.count({
    where: { seasonId, week: nextWeek, status: 'SCHEDULED' },
  });

  if (remainingGames === 0) {
    // Update season week
    let newStatus = season.status;
    if (nextWeek >= 18 && season.status === 'IN_PROGRESS') {
      newStatus = 'PLAYOFFS';
    }
    if (season.status === 'CREATED') {
      newStatus = 'IN_PROGRESS';
    }

    await prisma.season.update({
      where: { id: seasonId },
      data: { currentWeek: nextWeek, status: newStatus },
    });

    // Award weekly bonus
    await prisma.membership.updateMany({
      where: { seasonId },
      data: { pointsBalance: { increment: season.weeklyBonus } },
    });

    // Create leaderboard snapshot
    const members = await prisma.membership.findMany({
      where: { seasonId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { pointsBalance: 'desc' },
    });

    const rankings = members.map((m, idx) => ({
      userId: m.userId,
      name: m.user.name,
      rank: idx + 1,
      points: m.pointsBalance,
    }));

    await prisma.leaderboardSnapshot.upsert({
      where: { seasonId_week: { seasonId, week: nextWeek } },
      create: { seasonId, week: nextWeek, rankingsJson: JSON.stringify(rankings) },
      update: { rankingsJson: JSON.stringify(rankings) },
    });

    // Check achievements for all members
    for (const member of members) {
      await checkAndAwardAchievements(member.userId, seasonId);
    }

    // Notifications
    for (const member of members) {
      await prisma.notification.create({
        data: {
          userId: member.userId,
          seasonId,
          type: 'WEEK_START',
          text: `Week ${nextWeek} is complete! ${season.weeklyBonus > 0 ? `+${season.weeklyBonus} bonus points.` : ''}`,
        },
      });
    }
  }

  return NextResponse.json({ results: gameResults, week: nextWeek });
}
