import {
  calculateWinProbability,
  simulateGame,
  createRng,
  generateWeather,
  generateInjuryEvent,
  simulateWeek,
} from '../lib/simulator/engine';
import { generateBettingLines, probToAmericanOdds, americanOddsToDecimal, probToDecimalOdds } from '../lib/simulator/odds';
import { generateHighlights, generateRecap } from '../lib/simulator/recap';
import type { TeamRatings, WeatherEffect } from '../lib/simulator/types';

const CLEAR_WEATHER: WeatherEffect = { type: 'clear', severity: 0, passingModifier: 0, rushingModifier: 0, kickingModifier: 0 };
const DOME_WEATHER: WeatherEffect = { type: 'dome', severity: 0, passingModifier: 0, rushingModifier: 0, kickingModifier: 0 };

function makeTeam(overrides: Partial<TeamRatings> = {}): TeamRatings {
  return {
    teamId: 'team-1',
    teamName: 'Test Team',
    abbrev: 'TST',
    offenseRating: 70,
    defenseRating: 70,
    pace: 55,
    turnoverRate: 0.04,
    injuryResilience: 0.8,
    specialTeams: 60,
    offenseModifier: 0,
    defenseModifier: 0,
    modifierWeeksLeft: 0,
    ...overrides,
  };
}

describe('Simulation Engine', () => {
  describe('createRng', () => {
    it('produces deterministic output with same seed', () => {
      const rng1 = createRng('test-seed');
      const rng2 = createRng('test-seed');
      expect(rng1()).toBe(rng2());
      expect(rng1()).toBe(rng2());
    });

    it('produces different output with different seeds', () => {
      const rng1 = createRng('seed-a');
      const rng2 = createRng('seed-b');
      expect(rng1()).not.toBe(rng2());
    });
  });

  describe('calculateWinProbability', () => {
    it('returns ~0.5 for equal teams', () => {
      const team = makeTeam();
      // Home advantage makes it slightly above 0.5 for home team
      const prob = calculateWinProbability(team, team, 0, CLEAR_WEATHER, false);
      expect(prob).toBeGreaterThan(0.45);
      expect(prob).toBeLessThan(0.65);
    });

    it('stronger team has higher win probability', () => {
      const strong = makeTeam({ offenseRating: 85, defenseRating: 80 });
      const weak = makeTeam({ offenseRating: 40, defenseRating: 40 });
      const prob = calculateWinProbability(strong, weak, 0, CLEAR_WEATHER, false);
      expect(prob).toBeGreaterThan(0.7);
    });

    it('chaos level pulls probability toward 0.5', () => {
      const strong = makeTeam({ offenseRating: 90, defenseRating: 85 });
      const weak = makeTeam({ offenseRating: 30, defenseRating: 30 });
      const lowChaos = calculateWinProbability(strong, weak, 0.1, CLEAR_WEATHER, false);
      const highChaos = calculateWinProbability(strong, weak, 0.9, CLEAR_WEATHER, false);
      // High chaos should be closer to 0.5
      expect(Math.abs(highChaos - 0.5)).toBeLessThan(Math.abs(lowChaos - 0.5));
    });

    it('returns value between 0.05 and 0.95', () => {
      const strong = makeTeam({ offenseRating: 99, defenseRating: 99 });
      const weak = makeTeam({ offenseRating: 1, defenseRating: 1 });
      const prob = calculateWinProbability(strong, weak, 0, CLEAR_WEATHER, false);
      expect(prob).toBeGreaterThanOrEqual(0.05);
      expect(prob).toBeLessThanOrEqual(0.95);
    });

    it('playoff games are tighter', () => {
      const strong = makeTeam({ offenseRating: 85, defenseRating: 80 });
      const weak = makeTeam({ offenseRating: 50, defenseRating: 50 });
      const regularProb = calculateWinProbability(strong, weak, 0, CLEAR_WEATHER, false);
      const playoffProb = calculateWinProbability(strong, weak, 0, CLEAR_WEATHER, true);
      expect(Math.abs(playoffProb - 0.5)).toBeLessThanOrEqual(Math.abs(regularProb - 0.5));
    });
  });

  describe('simulateGame', () => {
    it('returns valid scores', () => {
      const home = makeTeam({ teamId: 'home-1', teamName: 'Home Team', abbrev: 'HOM' });
      const away = makeTeam({ teamId: 'away-1', teamName: 'Away Team', abbrev: 'AWY' });
      const result = simulateGame({
        homeTeam: home,
        awayTeam: away,
        chaosLevel: 0.5,
        weather: CLEAR_WEATHER,
        isPlayoff: false,
        seed: 'test-game-1',
      });

      expect(result.homeScore).toBeGreaterThanOrEqual(0);
      expect(result.awayScore).toBeGreaterThanOrEqual(0);
      expect(result.homeScore).toBeLessThan(100);
      expect(result.awayScore).toBeLessThan(100);
    });

    it('determines a winner correctly', () => {
      const home = makeTeam({ teamId: 'home-1' });
      const away = makeTeam({ teamId: 'away-1' });
      const result = simulateGame({
        homeTeam: home,
        awayTeam: away,
        chaosLevel: 0.5,
        weather: CLEAR_WEATHER,
        isPlayoff: false,
        seed: 'test-game-2',
      });

      if (result.homeScore !== result.awayScore) {
        const expectedWinner = result.homeScore > result.awayScore ? 'home-1' : 'away-1';
        expect(result.winnerId).toBe(expectedWinner);
      }
    });

    it('no ties in playoff games', () => {
      const home = makeTeam({ teamId: 'home-1' });
      const away = makeTeam({ teamId: 'away-1' });
      // Run multiple times to increase confidence
      for (let i = 0; i < 20; i++) {
        const result = simulateGame({
          homeTeam: home,
          awayTeam: away,
          chaosLevel: 0.5,
          weather: CLEAR_WEATHER,
          isPlayoff: true,
          seed: `playoff-test-${i}`,
        });
        expect(result.homeScore).not.toBe(result.awayScore);
      }
    });

    it('produces deterministic results with same seed', () => {
      const home = makeTeam({ teamId: 'home-1', teamName: 'Home', abbrev: 'HOM' });
      const away = makeTeam({ teamId: 'away-1', teamName: 'Away', abbrev: 'AWY' });
      const input = {
        homeTeam: home,
        awayTeam: away,
        chaosLevel: 0.5,
        weather: CLEAR_WEATHER,
        isPlayoff: false,
        seed: 'deterministic-seed',
      };

      const result1 = simulateGame(input);
      const result2 = simulateGame(input);
      expect(result1.homeScore).toBe(result2.homeScore);
      expect(result1.awayScore).toBe(result2.awayScore);
    });

    it('generates stats object', () => {
      const result = simulateGame({
        homeTeam: makeTeam({ teamId: 'h', teamName: 'Home', abbrev: 'HOM' }),
        awayTeam: makeTeam({ teamId: 'a', teamName: 'Away', abbrev: 'AWY' }),
        chaosLevel: 0.5,
        weather: CLEAR_WEATHER,
        isPlayoff: false,
        seed: 'stats-test',
      });

      expect(result.stats.home).toBeDefined();
      expect(result.stats.away).toBeDefined();
      expect(result.stats.home.totalYards).toBeGreaterThan(0);
      expect(result.stats.home.passingYards).toBeGreaterThanOrEqual(0);
      expect(result.stats.home.rushingYards).toBeGreaterThanOrEqual(0);
    });

    it('generates highlights', () => {
      const result = simulateGame({
        homeTeam: makeTeam({ teamId: 'h', teamName: 'Home', abbrev: 'HOM' }),
        awayTeam: makeTeam({ teamId: 'a', teamName: 'Away', abbrev: 'AWY' }),
        chaosLevel: 0.5,
        weather: CLEAR_WEATHER,
        isPlayoff: false,
        seed: 'highlights-test',
      });

      expect(result.highlights.length).toBeGreaterThan(0);
      expect(result.highlights.length).toBeLessThanOrEqual(10);
      result.highlights.forEach(h => {
        expect(h.quarter).toBeGreaterThanOrEqual(1);
        expect(h.quarter).toBeLessThanOrEqual(4);
        expect(h.description).toBeTruthy();
        expect(h.team).toBeTruthy();
      });
    });

    it('generates a recap string', () => {
      const result = simulateGame({
        homeTeam: makeTeam({ teamId: 'h', teamName: 'Home', abbrev: 'HOM' }),
        awayTeam: makeTeam({ teamId: 'a', teamName: 'Away', abbrev: 'AWY' }),
        chaosLevel: 0.5,
        weather: CLEAR_WEATHER,
        isPlayoff: false,
        seed: 'recap-test',
      });

      expect(typeof result.recap).toBe('string');
      expect(result.recap.length).toBeGreaterThan(20);
    });
  });

  describe('generateWeather', () => {
    it('returns dome for dome stadiums', () => {
      const rng = createRng('weather-dome');
      const weather = generateWeather(true, 10, rng);
      expect(weather.type).toBe('dome');
      expect(weather.severity).toBe(0);
    });

    it('returns valid weather object', () => {
      const rng = createRng('weather-test');
      const weather = generateWeather(false, 15, rng);
      expect(['clear', 'rain', 'snow', 'wind', 'dome']).toContain(weather.type);
      expect(weather.severity).toBeGreaterThanOrEqual(0);
      expect(weather.severity).toBeLessThanOrEqual(1);
    });
  });

  describe('generateInjuryEvent', () => {
    it('sometimes returns null (no injury)', () => {
      let nullCount = 0;
      for (let i = 0; i < 100; i++) {
        const rng = createRng(`injury-${i}`);
        const result = generateInjuryEvent('team-1', 'Test Team', 0.9, rng);
        if (result === null) nullCount++;
      }
      expect(nullCount).toBeGreaterThan(0);
    });

    it('returns valid injury when one occurs', () => {
      let injury = null;
      for (let i = 0; i < 200; i++) {
        const rng = createRng(`injury-find-${i}`);
        injury = generateInjuryEvent('team-1', 'Test Team', 0.3, rng);
        if (injury) break;
      }
      if (injury) {
        expect(injury.teamId).toBe('team-1');
        expect(injury.weeksOut).toBeGreaterThan(0);
        expect(injury.description).toBeTruthy();
      }
    });
  });

  describe('simulateWeek', () => {
    it('simulates multiple games', () => {
      const games = [
        {
          id: 'game-1',
          homeTeam: makeTeam({ teamId: 'h1', teamName: 'Home1', abbrev: 'H1' }),
          awayTeam: makeTeam({ teamId: 'a1', teamName: 'Away1', abbrev: 'A1' }),
          homeDome: false,
          isPlayoff: false,
        },
        {
          id: 'game-2',
          homeTeam: makeTeam({ teamId: 'h2', teamName: 'Home2', abbrev: 'H2' }),
          awayTeam: makeTeam({ teamId: 'a2', teamName: 'Away2', abbrev: 'A2' }),
          homeDome: true,
          isPlayoff: false,
        },
      ];

      const results = simulateWeek(games, 0.5, 1, 'week-seed');
      expect(results.length).toBe(2);
      results.forEach(r => {
        expect(r.gameId).toBeTruthy();
        expect(r.result.homeScore).toBeGreaterThanOrEqual(0);
        expect(r.result.awayScore).toBeGreaterThanOrEqual(0);
        expect(Array.isArray(r.injuries)).toBe(true);
      });
    });
  });
});

describe('Odds Generator', () => {
  describe('probToAmericanOdds', () => {
    it('returns negative for favorites', () => {
      expect(probToAmericanOdds(0.7)).toBeLessThan(0);
    });

    it('returns positive for underdogs', () => {
      expect(probToAmericanOdds(0.3)).toBeGreaterThan(0);
    });

    it('returns -100 for even odds', () => {
      expect(probToAmericanOdds(0.5)).toBe(-100);
    });
  });

  describe('americanOddsToDecimal', () => {
    it('converts negative odds correctly', () => {
      const decimal = americanOddsToDecimal(-200);
      expect(decimal).toBe(1.5);
    });

    it('converts positive odds correctly', () => {
      const decimal = americanOddsToDecimal(200);
      expect(decimal).toBe(3.0);
    });
  });

  describe('probToDecimalOdds', () => {
    it('returns odds greater than 1', () => {
      expect(probToDecimalOdds(0.5)).toBeGreaterThan(1);
    });

    it('higher probability = lower odds', () => {
      const highProb = probToDecimalOdds(0.8);
      const lowProb = probToDecimalOdds(0.3);
      expect(highProb).toBeLessThan(lowProb);
    });
  });

  describe('generateBettingLines', () => {
    it('generates valid betting lines', () => {
      const home = makeTeam({ teamId: 'h', teamName: 'Home', abbrev: 'HOM', offenseRating: 80, defenseRating: 75 });
      const away = makeTeam({ teamId: 'a', teamName: 'Away', abbrev: 'AWY', offenseRating: 60, defenseRating: 55 });

      const lines = generateBettingLines('game-1', home, away, 0.5, 5, false, 'odds-seed');

      expect(lines.gameId).toBe('game-1');
      expect(lines.homeWinProb).toBeGreaterThan(0);
      expect(lines.homeWinProb).toBeLessThan(1);
      expect(lines.awayWinProb).toBeCloseTo(1 - lines.homeWinProb, 5);
      expect(typeof lines.spread).toBe('number');
      expect(lines.totalPoints).toBeGreaterThan(20);
      expect(lines.totalPoints).toBeLessThan(70);
    });

    it('stronger home team has negative spread (favored)', () => {
      const strong = makeTeam({ teamId: 'h', teamName: 'Strong', abbrev: 'STR', offenseRating: 85, defenseRating: 80 });
      const weak = makeTeam({ teamId: 'a', teamName: 'Weak', abbrev: 'WEK', offenseRating: 40, defenseRating: 40 });

      const lines = generateBettingLines('game-1', strong, weak, 0.3, 5, false, 'spread-seed');
      expect(lines.spread).toBeLessThan(0); // Negative = home favored
    });
  });
});
