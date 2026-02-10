export interface TeamRatings {
  teamId: string;
  teamName: string;
  abbrev: string;
  offenseRating: number;
  defenseRating: number;
  pace: number;
  turnoverRate: number;
  injuryResilience: number;
  specialTeams: number;
  offenseModifier: number;
  defenseModifier: number;
  modifierWeeksLeft: number;
}

export interface GameSimInput {
  homeTeam: TeamRatings;
  awayTeam: TeamRatings;
  chaosLevel: number; // 0-1
  weather: WeatherEffect;
  isPlayoff: boolean;
  seed?: string;
}

export interface GameSimResult {
  homeScore: number;
  awayScore: number;
  winnerId: string;
  stats: GameStats;
  highlights: Highlight[];
  recap: string;
  keyEvents: KeyEvent[];
}

export interface GameStats {
  home: TeamGameStats;
  away: TeamGameStats;
}

export interface TeamGameStats {
  totalYards: number;
  passingYards: number;
  rushingYards: number;
  turnovers: number;
  sacks: number;
  thirdDownConv: string;
  timeOfPossession: string;
  firstDowns: number;
  penalties: number;
  penaltyYards: number;
}

export interface Highlight {
  quarter: number;
  time: string;
  description: string;
  team: string;
  type: 'touchdown' | 'field_goal' | 'turnover' | 'sack' | 'big_play' | 'defensive';
}

export interface KeyEvent {
  type: string;
  description: string;
  impact: string;
}

export interface WeatherEffect {
  type: 'clear' | 'rain' | 'snow' | 'wind' | 'dome';
  severity: number; // 0-1
  passingModifier: number;
  rushingModifier: number;
  kickingModifier: number;
}

export interface InjuryEvent {
  teamId: string;
  offenseImpact: number;
  defenseImpact: number;
  weeksOut: number;
  description: string;
}

export interface BettingLine {
  gameId: string;
  homeWinProb: number;
  awayWinProb: number;
  spread: number;
  totalPoints: number;
  homeMoneyline: number;
  awayMoneyline: number;
  homeTeamTotal: number;
  awayTeamTotal: number;
}
