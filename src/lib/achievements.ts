import { prisma } from '@/lib/db';


export const BADGES = {
  PERFECT_WEEK: { name: 'Perfect Week', description: 'Won every bet in a single week', icon: '🎯' },
  UNDERDOG_KING: { name: 'Underdog King', description: 'Won 3+ underdog bets', icon: '👑' },
  HOT_STREAK_3: { name: 'Hot Streak', description: 'Won 3 bets in a row', icon: '🔥' },
  HOT_STREAK_5: { name: 'On Fire', description: 'Won 5 bets in a row', icon: '💥' },
  HOT_STREAK_10: { name: 'Unstoppable', description: 'Won 10 bets in a row', icon: '⚡' },
  FIRST_BET: { name: 'Rookie', description: 'Placed your first bet', icon: '🏈' },
  HIGH_ROLLER: { name: 'High Roller', description: 'Placed a max stake bet', icon: '💰' },
  COMEBACK_KID: { name: 'Comeback Kid', description: 'Recovered from negative ROI to positive', icon: '📈' },
  FORTUNE_TELLER: { name: 'Fortune Teller', description: 'Correctly predicted 10 games', icon: '🔮' },
  LOYAL_FAN: { name: 'Loyal Fan', description: 'Bet on the same team 5 times', icon: '❤️' },
  RISK_TAKER: { name: 'Risk Taker', description: 'Won a bet at 5.0+ odds', icon: '🎲' },
  SUPER_BOWL_WINNER: { name: 'Champion', description: 'Won the most points by Super Bowl', icon: '🏆' },
} as const;

export async function checkAndAwardAchievements(
  userId: string,
  seasonId: string
): Promise<string[]> {
  const awarded: string[] = [];

  const bets = await prisma.bet.findMany({
    where: { userId, seasonId },
    orderBy: { createdAt: 'asc' },
  });

  const wonBets = bets.filter(b => b.result === 'WON');
  const totalBets = bets.length;
  const settledBets = bets.filter(b => b.result !== 'PENDING' && b.result !== 'CANCELLED');

  // First bet
  if (totalBets >= 1) {
    await tryAward(userId, 'FIRST_BET', seasonId);
    awarded.push('FIRST_BET');
  }

  // Win streaks
  let maxStreak = 0;
  let currentStreak = 0;
  for (const bet of bets) {
    if (bet.result === 'WON') {
      currentStreak++;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else if (bet.result === 'LOST') {
      currentStreak = 0;
    }
  }

  if (maxStreak >= 3) { await tryAward(userId, 'HOT_STREAK_3', seasonId); awarded.push('HOT_STREAK_3'); }
  if (maxStreak >= 5) { await tryAward(userId, 'HOT_STREAK_5', seasonId); awarded.push('HOT_STREAK_5'); }
  if (maxStreak >= 10) { await tryAward(userId, 'HOT_STREAK_10', seasonId); awarded.push('HOT_STREAK_10'); }

  // Fortune teller
  if (wonBets.length >= 10) {
    await tryAward(userId, 'FORTUNE_TELLER', seasonId);
    awarded.push('FORTUNE_TELLER');
  }

  // Risk taker
  const bigOddsWin = wonBets.find(b => b.odds >= 5.0);
  if (bigOddsWin) {
    await tryAward(userId, 'RISK_TAKER', seasonId);
    awarded.push('RISK_TAKER');
  }

  // Underdog king (won 3+ bets with odds >= 2.5)
  const underdogWins = wonBets.filter(b => b.odds >= 2.5);
  if (underdogWins.length >= 3) {
    await tryAward(userId, 'UNDERDOG_KING', seasonId);
    awarded.push('UNDERDOG_KING');
  }

  return awarded;
}

async function tryAward(userId: string, badge: string, seasonId: string): Promise<void> {
  try {
    await prisma.userAchievement.upsert({
      where: { userId_badge_seasonId: { userId, badge, seasonId } },
      create: { userId, badge, seasonId },
      update: {},
    });
  } catch {
    // Already exists, ignore
  }
}
