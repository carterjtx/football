import { z } from 'zod';

export const signUpSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  ageVerified: z.literal(true, {
    errorMap: () => ({ message: 'You must confirm you are 13+ with permission to play' }),
  }),
});

export const createSeasonSchema = z.object({
  name: z.string().min(3).max(50),
  chaosLevel: z.number().min(0).max(1),
  startingPoints: z.number().min(100).max(10000),
  weeklyBonus: z.number().min(0).max(1000),
  maxStakePerBet: z.number().min(10).max(5000),
  maxBetsPerWeek: z.number().min(1).max(50),
  playoffFormat: z.enum(['STANDARD']),
  enabledMarkets: z.array(z.enum(['MONEYLINE', 'SPREAD', 'OVER_UNDER', 'TEAM_TOTAL', 'FIRST_TO_10'])),
  seed: z.string().optional(),
});

export const placeBetSchema = z.object({
  gameId: z.string(),
  type: z.enum(['MONEYLINE', 'SPREAD', 'OVER_UNDER', 'TEAM_TOTAL', 'FIRST_TO_10']),
  market: z.string(),
  odds: z.number().positive(),
  stake: z.number().positive().int(),
});

export const chatMessageSchema = z.object({
  text: z.string().min(1).max(500),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type CreateSeasonInput = z.infer<typeof createSeasonSchema>;
export type PlaceBetInput = z.infer<typeof placeBetSchema>;
