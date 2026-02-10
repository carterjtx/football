'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { CardSkeleton } from '@/components/LoadingSkeleton';

export default function SuperBowlPage({ params }: { params: Promise<{ seasonId: string }> }) {
  const { seasonId } = use(params);
  const [game, setGame] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/seasons/${seasonId}/games`)
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        const sb = data.find((g: any) => g.playoffRound === 'SUPERBOWL');
        setGame(sb || null);
        setLoading(false);
      });
  }, [seasonId]);

  if (loading) return <div className="py-8"><CardSkeleton /></div>;

  return (
    <div className="py-8 space-y-6 max-w-3xl mx-auto">
      <Link href={`/seasons/${seasonId}`} className="text-sm text-gray-400 hover:text-white transition">&larr; Back</Link>

      <div className="text-center">
        <h1 className="text-4xl font-extrabold bg-gradient-to-r from-yellow-400 to-yellow-200 bg-clip-text text-transparent">
          SUPER BOWL
        </h1>
        <p className="text-gray-400 mt-1">The Championship Game</p>
      </div>

      {!game ? (
        <div className="text-center py-16 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl border border-yellow-700/30">
          <p className="text-6xl mb-4">🏆</p>
          <p className="text-xl text-gray-300">The Super Bowl hasn&apos;t been set yet</p>
          <p className="text-sm text-gray-500 mt-2">Complete the conference championships first</p>
        </div>
      ) : (
        <div className="bg-gradient-to-br from-gray-800 via-gray-900 to-gray-800 rounded-2xl border border-yellow-700/30 p-8 space-y-8">
          {/* Big Matchup Display */}
          <div className="flex items-center justify-around">
            <div className="text-center">
              <div className="w-24 h-24 bg-gray-700 rounded-full mx-auto flex items-center justify-center text-2xl font-bold text-gray-200 mb-3 border-2 border-yellow-600/30">
                {game.awayTeam.abbrev}
              </div>
              <p className="text-lg font-bold text-white">{game.awayTeam.name}</p>
              {game.result && (
                <p className={`text-5xl font-extrabold mt-3 ${game.result.awayScore > game.result.homeScore ? 'text-yellow-400' : 'text-gray-500'}`}>
                  {game.result.awayScore}
                </p>
              )}
            </div>

            <div className="text-center">
              {game.status === 'FINAL' ? (
                <div>
                  <span className="text-yellow-400 font-bold text-lg">FINAL</span>
                  <p className="text-3xl mt-2">🏆</p>
                </div>
              ) : (
                <div>
                  <p className="text-yellow-400 text-4xl font-bold">VS</p>
                  <p className="text-xs text-gray-500 mt-2">Championship</p>
                </div>
              )}
            </div>

            <div className="text-center">
              <div className="w-24 h-24 bg-gray-700 rounded-full mx-auto flex items-center justify-center text-2xl font-bold text-gray-200 mb-3 border-2 border-yellow-600/30">
                {game.homeTeam.abbrev}
              </div>
              <p className="text-lg font-bold text-white">{game.homeTeam.name}</p>
              {game.result && (
                <p className={`text-5xl font-extrabold mt-3 ${game.result.homeScore > game.result.awayScore ? 'text-yellow-400' : 'text-gray-500'}`}>
                  {game.result.homeScore}
                </p>
              )}
            </div>
          </div>

          {/* Winner Banner */}
          {game.status === 'FINAL' && game.result && (
            <div className="text-center bg-yellow-900/20 rounded-xl p-6 border border-yellow-700/50">
              <p className="text-yellow-400 text-sm uppercase font-semibold tracking-wider mb-2">Champion</p>
              <p className="text-3xl font-extrabold text-white">
                {game.result.homeScore > game.result.awayScore ? game.homeTeam.name : game.awayTeam.name}
              </p>
              <p className="text-yellow-400 mt-2">
                {Math.max(game.result.homeScore, game.result.awayScore)} - {Math.min(game.result.homeScore, game.result.awayScore)}
              </p>
            </div>
          )}

          {/* Recap */}
          {game.result?.recapText && (
            <div className="bg-gray-900/50 rounded-xl p-5">
              <h2 className="font-semibold text-lg mb-2 text-yellow-400">Game Recap</h2>
              <p className="text-gray-300 text-sm leading-relaxed">{game.result.recapText}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
