import type { TeamRatings, WeatherEffect, BettingLine } from './types';
import { calculateWinProbability, generateWeather, createRng } from './engine';

export function generateBettingLines(
  gameId: string,
  homeTeam: TeamRatings,
  awayTeam: TeamRatings,
  chaosLevel: number,
  week: number,
  homeDome: boolean,
  seed?: string
): BettingLine {
  const rng = createRng(seed);
  const weather = generateWeather(homeDome, week, rng);
  const homeWinProb = calculateWinProbability(homeTeam, awayTeam, chaosLevel, weather, false);
  const awayWinProb = 1 - homeWinProb;

  // Convert probability to American odds
  const homeMoneyline = probToAmericanOdds(homeWinProb);
  const awayMoneyline = probToAmericanOdds(awayWinProb);

  // Calculate spread from probability
  const spread = Math.round((homeWinProb - 0.5) * 28 * 2) / 2; // half-point increments

  // Calculate total points expectation
  const homeOff = (homeTeam.offenseRating + homeTeam.offenseModifier) / 100;
  const awayOff = (awayTeam.offenseRating + awayTeam.offenseModifier) / 100;
  const homeDef = (homeTeam.defenseRating + homeTeam.defenseModifier) / 100;
  const awayDef = (awayTeam.defenseRating + awayTeam.defenseModifier) / 100;

  const expectedHomePoints = 22 * (0.5 + homeOff * 0.3 + (1 - awayDef) * 0.2) + 1.25;
  const expectedAwayPoints = 22 * (0.5 + awayOff * 0.3 + (1 - homeDef) * 0.2);
  const totalPoints = Math.round((expectedHomePoints + expectedAwayPoints) * 2) / 2;

  const homeTeamTotal = Math.round(expectedHomePoints * 2) / 2;
  const awayTeamTotal = Math.round(expectedAwayPoints * 2) / 2;

  return {
    gameId,
    homeWinProb,
    awayWinProb,
    spread: -spread, // negative means home is favored
    totalPoints,
    homeMoneyline,
    awayMoneyline,
    homeTeamTotal,
    awayTeamTotal,
  };
}

export function probToAmericanOdds(prob: number): number {
  if (prob >= 0.5) {
    return Math.round(-prob / (1 - prob) * 100);
  } else {
    return Math.round((1 - prob) / prob * 100);
  }
}

export function americanOddsToDecimal(american: number): number {
  if (american < 0) {
    return 1 + 100 / Math.abs(american);
  } else {
    return 1 + american / 100;
  }
}

export function probToDecimalOdds(prob: number): number {
  // Add a small vig (5%)
  const vigProb = prob * 1.05;
  return Math.round((1 / Math.min(0.95, vigProb)) * 100) / 100;
}

export function calculateSpreadOdds(spread: number): { homeOdds: number; awayOdds: number } {
  // Standard -110 on both sides
  return { homeOdds: 1.91, awayOdds: 1.91 };
}

export function calculateOverUnderOdds(total: number): { overOdds: number; underOdds: number } {
  return { overOdds: 1.91, underOdds: 1.91 };
}

export function calculateTeamTotalOdds(teamTotal: number): { overOdds: number; underOdds: number } {
  return { overOdds: 1.87, underOdds: 1.87 };
}

export function calculateFirstTo10Odds(
  homeTeam: TeamRatings,
  awayTeam: TeamRatings
): { homeOdds: number; awayOdds: number; neitherOdds: number } {
  const homeOff = homeTeam.offenseRating / 100;
  const awayOff = awayTeam.offenseRating / 100;
  const total = homeOff + awayOff;
  const homeProb = homeOff / total * 0.9;
  const awayProb = awayOff / total * 0.9;
  const neitherProb = 0.1;

  return {
    homeOdds: probToDecimalOdds(homeProb),
    awayOdds: probToDecimalOdds(awayProb),
    neitherOdds: probToDecimalOdds(neitherProb),
  };
}
