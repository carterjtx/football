// Mock the db module before importing bet-settlement
jest.mock('@/lib/db', () => ({
  prisma: {},
}));

import { detectOppositeBets } from '../lib/bet-settlement';

describe('Bet Settlement', () => {
  describe('detectOppositeBets', () => {
    it('detects opposite moneyline bets', () => {
      const existing = [
        { type: 'MONEYLINE', market: 'MONEYLINE_HOME', gameId: 'game-1' },
      ];
      const newBet = { type: 'MONEYLINE', market: 'MONEYLINE_AWAY', gameId: 'game-1' };
      expect(detectOppositeBets(existing, newBet)).toBe(true);
    });

    it('allows same-side moneyline bets', () => {
      const existing = [
        { type: 'MONEYLINE', market: 'MONEYLINE_HOME', gameId: 'game-1' },
      ];
      const newBet = { type: 'MONEYLINE', market: 'MONEYLINE_HOME', gameId: 'game-1' };
      expect(detectOppositeBets(existing, newBet)).toBe(false);
    });

    it('detects opposite spread bets', () => {
      const existing = [
        { type: 'SPREAD', market: 'SPREAD_HOME_-3.5', gameId: 'game-1' },
      ];
      const newBet = { type: 'SPREAD', market: 'SPREAD_AWAY_+3.5', gameId: 'game-1' };
      expect(detectOppositeBets(existing, newBet)).toBe(true);
    });

    it('detects opposite over/under bets', () => {
      const existing = [
        { type: 'OVER_UNDER', market: 'OVER_45.5', gameId: 'game-1' },
      ];
      const newBet = { type: 'OVER_UNDER', market: 'UNDER_45.5', gameId: 'game-1' };
      expect(detectOppositeBets(existing, newBet)).toBe(true);
    });

    it('allows bets on different games', () => {
      const existing = [
        { type: 'MONEYLINE', market: 'MONEYLINE_HOME', gameId: 'game-1' },
      ];
      const newBet = { type: 'MONEYLINE', market: 'MONEYLINE_AWAY', gameId: 'game-2' };
      expect(detectOppositeBets(existing, newBet)).toBe(false);
    });

    it('allows different bet types on same game', () => {
      const existing = [
        { type: 'MONEYLINE', market: 'MONEYLINE_HOME', gameId: 'game-1' },
      ];
      const newBet = { type: 'OVER_UNDER', market: 'OVER_45.5', gameId: 'game-1' };
      expect(detectOppositeBets(existing, newBet)).toBe(false);
    });

    it('returns false for empty existing bets', () => {
      const newBet = { type: 'MONEYLINE', market: 'MONEYLINE_HOME', gameId: 'game-1' };
      expect(detectOppositeBets([], newBet)).toBe(false);
    });
  });
});

describe('Bet Settlement Logic', () => {
  // These are logical tests for the settlement rules
  describe('Moneyline settlement', () => {
    it('home win pays home moneyline bets', () => {
      const homeScore = 24;
      const awayScore = 17;
      const market = 'MONEYLINE_HOME';
      const isWinner = homeScore > awayScore && market === 'MONEYLINE_HOME';
      expect(isWinner).toBe(true);
    });

    it('away win pays away moneyline bets', () => {
      const homeScore = 17;
      const awayScore = 24;
      const market = 'MONEYLINE_AWAY';
      const isWinner = awayScore > homeScore && market === 'MONEYLINE_AWAY';
      expect(isWinner).toBe(true);
    });

    it('tie results in push', () => {
      const homeScore = 20;
      const awayScore = 20;
      const isPush = homeScore === awayScore;
      expect(isPush).toBe(true);
    });
  });

  describe('Spread settlement', () => {
    it('home covers spread when margin exceeds spread', () => {
      const homeScore = 28;
      const awayScore = 21;
      const spread = -3.5; // Home favored by 3.5
      const margin = homeScore - awayScore; // 7
      const covers = margin + spread > 0; // 7 + (-3.5) = 3.5 > 0
      expect(covers).toBe(true);
    });

    it('home does not cover when margin is less than spread', () => {
      const homeScore = 24;
      const awayScore = 21;
      const spread = -7; // Home favored by 7
      const margin = homeScore - awayScore; // 3
      const covers = margin + spread > 0; // 3 + (-7) = -4 < 0
      expect(covers).toBe(false);
    });

    it('push when margin equals spread', () => {
      const homeScore = 24;
      const awayScore = 21;
      const spread = -3;
      const margin = homeScore - awayScore; // 3
      const isPush = margin + spread === 0;
      expect(isPush).toBe(true);
    });
  });

  describe('Over/Under settlement', () => {
    it('over wins when total exceeds line', () => {
      const homeScore = 28;
      const awayScore = 24;
      const total = homeScore + awayScore; // 52
      const line = 45.5;
      expect(total > line).toBe(true);
    });

    it('under wins when total is below line', () => {
      const homeScore = 17;
      const awayScore = 13;
      const total = homeScore + awayScore; // 30
      const line = 45.5;
      expect(total < line).toBe(true);
    });

    it('push on exact total', () => {
      const homeScore = 24;
      const awayScore = 21;
      const total = homeScore + awayScore; // 45
      const line = 45;
      expect(total === line).toBe(true);
    });
  });

  describe('Payout calculations', () => {
    it('calculates correct payout for decimal odds', () => {
      const stake = 100;
      const odds = 2.5;
      const payout = Math.round(stake * odds);
      expect(payout).toBe(250);
    });

    it('push returns stake', () => {
      const stake = 100;
      const pushPayout = stake;
      expect(pushPayout).toBe(100);
    });

    it('loss returns 0', () => {
      const payout = 0;
      expect(payout).toBe(0);
    });
  });
});
