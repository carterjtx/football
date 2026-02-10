import seedrandom from 'seedrandom';
import type {
  TeamRatings,
  GameSimInput,
  GameSimResult,
  GameStats,
  TeamGameStats,
  Highlight,
  KeyEvent,
  WeatherEffect,
  InjuryEvent,
} from './types';
import { generateRecap, generateHighlights } from './recap';

const HOME_FIELD_ADVANTAGE = 2.5;
const BASE_POINTS_PER_GAME = 22;
const PLAYOFF_INTENSITY_BONUS = 1.05;

export function createRng(seed?: string): () => number {
  if (seed) {
    return seedrandom(seed);
  }
  return seedrandom(Date.now().toString() + Math.random().toString());
}

function gaussianRandom(rng: () => number, mean: number, stdDev: number): number {
  const u1 = rng();
  const u2 = rng();
  const z0 = Math.sqrt(-2 * Math.log(u1 || 0.0001)) * Math.cos(2 * Math.PI * u2);
  return z0 * stdDev + mean;
}

export function calculateWinProbability(
  homeTeam: TeamRatings,
  awayTeam: TeamRatings,
  chaosLevel: number,
  weather: WeatherEffect,
  isPlayoff: boolean
): number {
  const homeOff = homeTeam.offenseRating + homeTeam.offenseModifier;
  const homeDef = homeTeam.defenseRating + homeTeam.defenseModifier;
  const awayOff = awayTeam.offenseRating + awayTeam.offenseModifier;
  const awayDef = awayTeam.defenseRating + awayTeam.defenseModifier;

  let homeStrength = homeOff * 0.55 + homeDef * 0.35 + homeTeam.specialTeams * 0.10;
  let awayStrength = awayOff * 0.55 + awayDef * 0.35 + awayTeam.specialTeams * 0.10;

  homeStrength += HOME_FIELD_ADVANTAGE;

  // Weather penalizes passing teams more
  if (weather.type !== 'dome' && weather.type !== 'clear') {
    const homePaceReliance = homeTeam.pace / 100;
    const awayPaceReliance = awayTeam.pace / 100;
    homeStrength -= weather.severity * homePaceReliance * 3;
    awayStrength -= weather.severity * awayPaceReliance * 3;
  }

  // Playoff games are tighter
  if (isPlayoff) {
    const diff = Math.abs(homeStrength - awayStrength);
    homeStrength = homeStrength > awayStrength
      ? awayStrength + diff * 0.7
      : homeStrength;
    awayStrength = awayStrength > homeStrength
      ? homeStrength + diff * 0.7
      : awayStrength;
  }

  const ratingDiff = homeStrength - awayStrength;

  // Chaos level pulls probability toward 50/50
  const baseProbability = 1 / (1 + Math.pow(10, -ratingDiff / 20));
  const chaosProbability = baseProbability * (1 - chaosLevel) + 0.5 * chaosLevel;

  return Math.max(0.05, Math.min(0.95, chaosProbability));
}

export function simulateGame(input: GameSimInput): GameSimResult {
  const { homeTeam, awayTeam, chaosLevel, weather, isPlayoff, seed } = input;
  const rng = createRng(seed);

  const homeWinProb = calculateWinProbability(homeTeam, awayTeam, chaosLevel, weather, isPlayoff);

  // Calculate expected points
  const homeOffPower = (homeTeam.offenseRating + homeTeam.offenseModifier) / 100;
  const awayDefWeakness = 1 - (awayTeam.defenseRating + awayTeam.defenseModifier) / 100;
  const awayOffPower = (awayTeam.offenseRating + awayTeam.offenseModifier) / 100;
  const homeDefWeakness = 1 - (homeTeam.defenseRating + homeTeam.defenseModifier) / 100;

  let expectedHomePoints = BASE_POINTS_PER_GAME * (0.5 + homeOffPower * 0.3 + awayDefWeakness * 0.2);
  let expectedAwayPoints = BASE_POINTS_PER_GAME * (0.5 + awayOffPower * 0.3 + homeDefWeakness * 0.2);

  expectedHomePoints += HOME_FIELD_ADVANTAGE * 0.5;

  // Weather effects on scoring
  if (weather.type !== 'dome') {
    expectedHomePoints *= (1 - weather.severity * 0.15);
    expectedAwayPoints *= (1 - weather.severity * 0.15);
  }

  if (isPlayoff) {
    expectedHomePoints *= PLAYOFF_INTENSITY_BONUS;
    expectedAwayPoints *= PLAYOFF_INTENSITY_BONUS;
  }

  // Chaos adds variance
  const variance = 5 + chaosLevel * 10;
  let homeScore = Math.round(gaussianRandom(rng, expectedHomePoints, variance));
  let awayScore = Math.round(gaussianRandom(rng, expectedAwayPoints, variance));

  homeScore = Math.max(0, homeScore);
  awayScore = Math.max(0, awayScore);

  // Adjust to realistic NFL scores (scores are usually 3 or 7 multiples-ish)
  homeScore = adjustToRealisticScore(homeScore, rng);
  awayScore = adjustToRealisticScore(awayScore, rng);

  // Ensure no ties in playoffs
  if (isPlayoff && homeScore === awayScore) {
    if (rng() < homeWinProb) {
      homeScore += 3 + (rng() < 0.4 ? 4 : 0);
    } else {
      awayScore += 3 + (rng() < 0.4 ? 4 : 0);
    }
  }

  const winnerId = homeScore > awayScore ? homeTeam.teamId :
                   awayScore > homeScore ? awayTeam.teamId :
                   ''; // tie

  const stats = generateGameStats(homeTeam, awayTeam, homeScore, awayScore, weather, rng);
  const highlights = generateHighlights(homeTeam, awayTeam, homeScore, awayScore, stats, rng);
  const recap = generateRecap(homeTeam, awayTeam, homeScore, awayScore, highlights);
  const keyEvents = generateKeyEvents(homeTeam, awayTeam, homeScore, awayScore, highlights, rng);

  return {
    homeScore,
    awayScore,
    winnerId,
    stats,
    highlights,
    recap,
    keyEvents,
  };
}

function adjustToRealisticScore(raw: number, rng: () => number): number {
  if (raw <= 0) return 0;
  // Decompose into touchdowns (7), field goals (3), and safeties (2)
  const tds = Math.floor(raw / 7);
  const remainder = raw % 7;
  let score = tds * 7;

  if (remainder >= 5) {
    score += rng() < 0.6 ? 7 : 3; // likely another td or fg
  } else if (remainder >= 2) {
    score += 3; // field goal
  }
  // Small chance of safety
  if (rng() < 0.03) {
    score += 2;
  }
  return score;
}

function generateGameStats(
  home: TeamRatings,
  away: TeamRatings,
  homeScore: number,
  awayScore: number,
  weather: WeatherEffect,
  rng: () => number
): GameStats {
  const generateTeamStats = (team: TeamRatings, score: number, oppDef: number): TeamGameStats => {
    const offPower = (team.offenseRating + team.offenseModifier) / 100;
    const passRatio = team.pace / 100;
    const totalYards = Math.round(250 + offPower * 200 + score * 3 + gaussianRandom(rng, 0, 30));
    const passingYards = Math.round(totalYards * (0.4 + passRatio * 0.3) * (1 - weather.passingModifier * 0.3));
    const rushingYards = totalYards - passingYards;
    const turnovers = Math.max(0, Math.round(gaussianRandom(rng, team.turnoverRate * 30, 1)));
    const sacks = Math.max(0, Math.round(gaussianRandom(rng, (1 - offPower) * 4, 1)));
    const thirdDownAtt = Math.round(10 + gaussianRandom(rng, 4, 2));
    const thirdDownConv = Math.round(thirdDownAtt * (0.3 + offPower * 0.2) + gaussianRandom(rng, 0, 1));
    const minutes = Math.round(25 + (0.5 - passRatio * 0.3) * 10 + gaussianRandom(rng, 0, 2));

    return {
      totalYards: Math.max(100, totalYards),
      passingYards: Math.max(50, passingYards),
      rushingYards: Math.max(20, rushingYards),
      turnovers,
      sacks,
      thirdDownConv: `${Math.max(0, Math.min(thirdDownConv, thirdDownAtt))}/${thirdDownAtt}`,
      timeOfPossession: `${Math.min(38, Math.max(22, minutes))}:${String(Math.floor(rng() * 60)).padStart(2, '0')}`,
      firstDowns: Math.max(8, Math.round(totalYards / 25 + gaussianRandom(rng, 0, 2))),
      penalties: Math.max(0, Math.round(gaussianRandom(rng, 6, 2))),
      penaltyYards: 0, // filled below
    };
  };

  const homeStats = generateTeamStats(home, homeScore, away.defenseRating);
  const awayStats = generateTeamStats(away, awayScore, home.defenseRating);
  homeStats.penaltyYards = homeStats.penalties * Math.round(5 + rng() * 8);
  awayStats.penaltyYards = awayStats.penalties * Math.round(5 + rng() * 8);

  return { home: homeStats, away: awayStats };
}

function generateKeyEvents(
  home: TeamRatings,
  away: TeamRatings,
  homeScore: number,
  awayScore: number,
  highlights: Highlight[],
  rng: () => number
): KeyEvent[] {
  const events: KeyEvent[] = [];
  const margin = Math.abs(homeScore - awayScore);

  if (margin >= 21) {
    events.push({
      type: 'BLOWOUT',
      description: `${homeScore > awayScore ? home.teamName : away.teamName} dominated with a ${margin}-point victory`,
      impact: 'high',
    });
  }

  if (margin <= 3) {
    events.push({
      type: 'NAIL_BITER',
      description: `The game came down to the wire with just a ${margin}-point margin`,
      impact: 'high',
    });
  }

  const turnovers = highlights.filter(h => h.type === 'turnover');
  if (turnovers.length >= 3) {
    events.push({
      type: 'TURNOVER_FEST',
      description: `A sloppy game with ${turnovers.length} turnovers`,
      impact: 'medium',
    });
  }

  return events;
}

export function generateWeather(
  dome: boolean,
  week: number,
  rng: () => number
): WeatherEffect {
  if (dome) {
    return { type: 'dome', severity: 0, passingModifier: 0, rushingModifier: 0, kickingModifier: 0 };
  }

  // Later weeks = worse weather probability
  const badWeatherChance = Math.min(0.4, week * 0.02);
  const roll = rng();

  if (roll < badWeatherChance * 0.4) {
    const severity = 0.3 + rng() * 0.7;
    return { type: 'snow', severity, passingModifier: severity * 0.6, rushingModifier: -severity * 0.2, kickingModifier: severity * 0.4 };
  } else if (roll < badWeatherChance * 0.7) {
    const severity = 0.2 + rng() * 0.6;
    return { type: 'rain', severity, passingModifier: severity * 0.4, rushingModifier: -severity * 0.1, kickingModifier: severity * 0.3 };
  } else if (roll < badWeatherChance) {
    const severity = 0.3 + rng() * 0.5;
    return { type: 'wind', severity, passingModifier: severity * 0.5, rushingModifier: 0, kickingModifier: severity * 0.6 };
  }

  return { type: 'clear', severity: 0, passingModifier: 0, rushingModifier: 0, kickingModifier: 0 };
}

export function generateInjuryEvent(
  teamId: string,
  teamName: string,
  injuryResilience: number,
  rng: () => number
): InjuryEvent | null {
  const injuryChance = 0.15 * (1 - injuryResilience * 0.5);
  if (rng() > injuryChance) return null;

  const isOffense = rng() < 0.5;
  const severity = rng();
  let weeksOut: number;
  let impact: number;
  let position: string;

  if (severity < 0.5) {
    weeksOut = 1;
    impact = -2 - rng() * 3;
    position = isOffense ? 'wide receiver' : 'cornerback';
  } else if (severity < 0.8) {
    weeksOut = 2 + Math.floor(rng() * 2);
    impact = -4 - rng() * 4;
    position = isOffense ? 'offensive lineman' : 'linebacker';
  } else {
    weeksOut = 3 + Math.floor(rng() * 4);
    impact = -6 - rng() * 6;
    position = isOffense ? 'quarterback' : 'defensive end';
  }

  return {
    teamId,
    offenseImpact: isOffense ? impact : 0,
    defenseImpact: isOffense ? 0 : impact,
    weeksOut,
    description: `${teamName} lost their starting ${position} for ${weeksOut} week${weeksOut > 1 ? 's' : ''}`,
  };
}

export function simulateWeek(
  games: Array<{
    id: string;
    homeTeam: TeamRatings;
    awayTeam: TeamRatings;
    homeDome: boolean;
    isPlayoff: boolean;
  }>,
  chaosLevel: number,
  week: number,
  seed?: string
): Array<{ gameId: string; result: GameSimResult; injuries: InjuryEvent[] }> {
  const weekSeed = seed ? `${seed}-week-${week}` : undefined;
  const rng = createRng(weekSeed);

  return games.map((game, idx) => {
    const gameSeed = weekSeed ? `${weekSeed}-game-${idx}` : undefined;
    const weather = generateWeather(game.homeDome, week, rng);

    const result = simulateGame({
      homeTeam: game.homeTeam,
      awayTeam: game.awayTeam,
      chaosLevel,
      weather,
      isPlayoff: game.isPlayoff,
      seed: gameSeed,
    });

    const injuries: InjuryEvent[] = [];
    const homeInjury = generateInjuryEvent(game.homeTeam.teamId, game.homeTeam.teamName, game.homeTeam.injuryResilience, rng);
    const awayInjury = generateInjuryEvent(game.awayTeam.teamId, game.awayTeam.teamName, game.awayTeam.injuryResilience, rng);
    if (homeInjury) injuries.push(homeInjury);
    if (awayInjury) injuries.push(awayInjury);

    return { gameId: game.id, result, injuries };
  });
}
