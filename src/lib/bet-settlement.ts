import { prisma } from '@/lib/db';
import type { BetResult } from '@prisma/client';


interface GameOutcome {
  gameId: string;
  homeScore: number;
  awayScore: number;
  homeTeamId: string;
  awayTeamId: string;
}

export async function settleBetsForGame(outcome: GameOutcome): Promise<void> {
  const bets = await prisma.bet.findMany({
    where: { gameId: outcome.gameId, result: 'PENDING' },
    include: { user: true },
  });

  const totalScore = outcome.homeScore + outcome.awayScore;
  const margin = outcome.homeScore - outcome.awayScore;

  for (const bet of bets) {
    let result: BetResult = 'LOST';
    let payout = 0;

    switch (bet.type) {
      case 'MONEYLINE': {
        if (bet.market === 'MONEYLINE_HOME') {
          if (outcome.homeScore > outcome.awayScore) {
            result = 'WON';
            payout = Math.round(bet.stake * bet.odds);
          } else if (outcome.homeScore === outcome.awayScore) {
            result = 'PUSH';
            payout = bet.stake;
          }
        } else if (bet.market === 'MONEYLINE_AWAY') {
          if (outcome.awayScore > outcome.homeScore) {
            result = 'WON';
            payout = Math.round(bet.stake * bet.odds);
          } else if (outcome.homeScore === outcome.awayScore) {
            result = 'PUSH';
            payout = bet.stake;
          }
        }
        break;
      }

      case 'SPREAD': {
        // Market format: "SPREAD_HOME_-3.5" or "SPREAD_AWAY_+3.5"
        const parts = bet.market.split('_');
        const spreadValue = parseFloat(parts[parts.length - 1]);
        const isHome = parts[1] === 'HOME';

        if (isHome) {
          const adjustedMargin = margin + spreadValue;
          if (adjustedMargin > 0) {
            result = 'WON';
            payout = Math.round(bet.stake * bet.odds);
          } else if (adjustedMargin === 0) {
            result = 'PUSH';
            payout = bet.stake;
          }
        } else {
          const adjustedMargin = -margin + spreadValue;
          if (adjustedMargin > 0) {
            result = 'WON';
            payout = Math.round(bet.stake * bet.odds);
          } else if (adjustedMargin === 0) {
            result = 'PUSH';
            payout = bet.stake;
          }
        }
        break;
      }

      case 'OVER_UNDER': {
        // Market format: "OVER_45.5" or "UNDER_45.5"
        const [direction, lineStr] = bet.market.split('_');
        const line = parseFloat(lineStr);

        if (direction === 'OVER') {
          if (totalScore > line) {
            result = 'WON';
            payout = Math.round(bet.stake * bet.odds);
          } else if (totalScore === line) {
            result = 'PUSH';
            payout = bet.stake;
          }
        } else {
          if (totalScore < line) {
            result = 'WON';
            payout = Math.round(bet.stake * bet.odds);
          } else if (totalScore === line) {
            result = 'PUSH';
            payout = bet.stake;
          }
        }
        break;
      }

      case 'TEAM_TOTAL': {
        // Market format: "TEAM_TOTAL_HOME_OVER_24.5"
        const ttParts = bet.market.split('_');
        const team = ttParts[2]; // HOME or AWAY
        const dir = ttParts[3]; // OVER or UNDER
        const ttLine = parseFloat(ttParts[4]);
        const teamScore = team === 'HOME' ? outcome.homeScore : outcome.awayScore;

        if (dir === 'OVER') {
          if (teamScore > ttLine) {
            result = 'WON';
            payout = Math.round(bet.stake * bet.odds);
          } else if (teamScore === ttLine) {
            result = 'PUSH';
            payout = bet.stake;
          }
        } else {
          if (teamScore < ttLine) {
            result = 'WON';
            payout = Math.round(bet.stake * bet.odds);
          } else if (teamScore === ttLine) {
            result = 'PUSH';
            payout = bet.stake;
          }
        }
        break;
      }

      case 'FIRST_TO_10': {
        // Market format: "FIRST_TO_10_HOME" or "FIRST_TO_10_AWAY" or "FIRST_TO_10_NEITHER"
        const ftTeam = bet.market.replace('FIRST_TO_10_', '');
        // Simplified: team with higher score is assumed to have scored first
        // In a real sim we'd track scoring order
        const homeFirst = outcome.homeScore >= outcome.awayScore;
        const neitherReach10 = outcome.homeScore < 10 && outcome.awayScore < 10;

        if (ftTeam === 'NEITHER' && neitherReach10) {
          result = 'WON';
          payout = Math.round(bet.stake * bet.odds);
        } else if (ftTeam === 'HOME' && !neitherReach10 && homeFirst) {
          result = 'WON';
          payout = Math.round(bet.stake * bet.odds);
        } else if (ftTeam === 'AWAY' && !neitherReach10 && !homeFirst) {
          result = 'WON';
          payout = Math.round(bet.stake * bet.odds);
        }
        break;
      }
    }

    // Update bet
    await prisma.bet.update({
      where: { id: bet.id },
      data: { result, payout, settledAt: new Date() },
    });

    // Update user points balance
    if (payout > 0) {
      const membership = await prisma.membership.findFirst({
        where: { userId: bet.userId, seasonId: bet.seasonId },
      });
      if (membership) {
        await prisma.membership.update({
          where: { id: membership.id },
          data: { pointsBalance: { increment: payout } },
        });
      }
    }

    // Create notification
    await prisma.notification.create({
      data: {
        userId: bet.userId,
        seasonId: bet.seasonId,
        type: 'PAYOUT',
        text: result === 'WON'
          ? `Your ${bet.type} bet won! +${payout} points`
          : result === 'PUSH'
          ? `Your ${bet.type} bet pushed. ${payout} points returned.`
          : `Your ${bet.type} bet lost. -${bet.stake} points`,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: bet.userId,
        action: 'BET_SETTLED',
        details: JSON.stringify({ betId: bet.id, result, payout, gameId: outcome.gameId }),
      },
    });
  }
}

export function detectOppositeBets(
  existingBets: Array<{ type: string; market: string; gameId: string | null }>,
  newBet: { type: string; market: string; gameId: string }
): boolean {
  for (const existing of existingBets) {
    if (existing.gameId !== newBet.gameId || existing.type !== newBet.type) continue;

    // Check for opposite bets on same market
    if (newBet.type === 'MONEYLINE') {
      if (
        (existing.market === 'MONEYLINE_HOME' && newBet.market === 'MONEYLINE_AWAY') ||
        (existing.market === 'MONEYLINE_AWAY' && newBet.market === 'MONEYLINE_HOME')
      ) {
        return true;
      }
    }

    if (newBet.type === 'SPREAD') {
      const existingSide = existing.market.includes('HOME') ? 'HOME' : 'AWAY';
      const newSide = newBet.market.includes('HOME') ? 'HOME' : 'AWAY';
      if (existingSide !== newSide) return true;
    }

    if (newBet.type === 'OVER_UNDER') {
      const existingDir = existing.market.startsWith('OVER') ? 'OVER' : 'UNDER';
      const newDir = newBet.market.startsWith('OVER') ? 'OVER' : 'UNDER';
      if (existingDir !== newDir) return true;
    }
  }
  return false;
}
