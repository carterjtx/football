'use client';

import Link from 'next/link';

interface GameCardProps {
  game: {
    id: string;
    week: number;
    status: string;
    isPlayoff: boolean;
    playoffRound?: string | null;
    homeTeam: { name: string; abbrev: string };
    awayTeam: { name: string; abbrev: string };
    result?: { homeScore: number; awayScore: number; winnerTeamId?: string | null } | null;
    lines?: {
      homeMoneyline: number;
      awayMoneyline: number;
      spread: number;
      totalPoints: number;
    } | null;
  };
  seasonId: string;
}

export default function GameCard({ game, seasonId }: GameCardProps) {
  const isFinal = game.status === 'FINAL';
  const isScheduled = game.status === 'SCHEDULED';

  return (
    <Link href={`/seasons/${seasonId}/games/${game.id}`}>
      <div className="bg-gray-800 rounded-xl p-4 hover:bg-gray-750 transition cursor-pointer border border-gray-700/50 hover:border-gray-600">
        {game.isPlayoff && (
          <div className="text-xs text-purple-400 font-semibold mb-2 uppercase">
            {game.playoffRound?.replace('_', ' ') || 'Playoff'}
          </div>
        )}
        <div className="flex items-center justify-between">
          <div className="flex-1 text-center">
            <div className="w-12 h-12 bg-gray-700 rounded-full mx-auto flex items-center justify-center text-sm font-bold text-gray-300 mb-1">
              {game.awayTeam.abbrev}
            </div>
            <p className="text-sm text-gray-300 hidden sm:block">{game.awayTeam.name}</p>
            <p className="text-sm text-gray-300 sm:hidden">{game.awayTeam.abbrev}</p>
            {isFinal && game.result && (
              <p className={`text-2xl font-bold mt-1 ${game.result.awayScore > game.result.homeScore ? 'text-green-400' : 'text-gray-400'}`}>
                {game.result.awayScore}
              </p>
            )}
          </div>

          <div className="px-4 text-center">
            {isFinal ? (
              <span className="text-xs font-semibold text-red-400 bg-red-900/30 px-2 py-1 rounded">FINAL</span>
            ) : (
              <>
                <span className="text-xs text-gray-500 uppercase">
                  {isScheduled ? 'Upcoming' : 'Live'}
                </span>
                {game.lines && (
                  <div className="text-xs text-gray-400 mt-1 space-y-0.5">
                    <div>O/U {game.lines.totalPoints}</div>
                    <div>Spread {game.lines.spread > 0 ? '+' : ''}{game.lines.spread}</div>
                  </div>
                )}
              </>
            )}
            <p className="text-xs text-gray-500 mt-1">@</p>
          </div>

          <div className="flex-1 text-center">
            <div className="w-12 h-12 bg-gray-700 rounded-full mx-auto flex items-center justify-center text-sm font-bold text-gray-300 mb-1">
              {game.homeTeam.abbrev}
            </div>
            <p className="text-sm text-gray-300 hidden sm:block">{game.homeTeam.name}</p>
            <p className="text-sm text-gray-300 sm:hidden">{game.homeTeam.abbrev}</p>
            {isFinal && game.result && (
              <p className={`text-2xl font-bold mt-1 ${game.result.homeScore > game.result.awayScore ? 'text-green-400' : 'text-gray-400'}`}>
                {game.result.homeScore}
              </p>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
