'use client';

import { useEffect, useState, use } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import BetSlip from '@/components/BetSlip';
import { CardSkeleton } from '@/components/LoadingSkeleton';

export default function GameDetail({ params }: { params: Promise<{ seasonId: string; gameId: string }> }) {
  const { seasonId, gameId } = use(params);
  const { data: session } = useSession();
  const [game, setGame] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGame();
  }, [gameId]);

  async function fetchGame() {
    const res = await fetch(`/api/seasons/${seasonId}/games/${gameId}`);
    if (res.ok) setGame(await res.json());
    setLoading(false);
  }

  if (loading) return <div className="py-8"><CardSkeleton /><CardSkeleton /></div>;
  if (!game) return <div className="py-8 text-center text-gray-400">Game not found</div>;

  const isFinal = game.status === 'FINAL';
  const result = game.result;
  const stats = result?.simulatedStatsJson ? JSON.parse(result.simulatedStatsJson) : null;
  const highlights = result?.highlightsJson ? JSON.parse(result.highlightsJson) : [];

  return (
    <div className="py-8 space-y-6 max-w-4xl mx-auto">
      <Link href={`/seasons/${seasonId}`} className="text-sm text-gray-400 hover:text-white transition">&larr; Back to Season</Link>

      {/* Scoreboard */}
      <div className={`rounded-2xl p-6 border ${game.isPlayoff ? 'border-purple-700 bg-purple-900/10' : 'border-gray-700 bg-gray-800'}`}>
        {game.isPlayoff && <p className="text-purple-400 text-xs font-semibold uppercase mb-3">{game.playoffRound?.replace('_', ' ')}</p>}
        <div className="flex items-center justify-around">
          <div className="text-center">
            <div className="w-16 h-16 bg-gray-700 rounded-full mx-auto flex items-center justify-center text-lg font-bold text-gray-300 mb-2">{game.awayTeam.abbrev}</div>
            <p className="font-semibold text-gray-200">{game.awayTeam.name}</p>
            {isFinal && <p className={`text-4xl font-bold mt-2 ${result.awayScore > result.homeScore ? 'text-green-400' : 'text-gray-500'}`}>{result.awayScore}</p>}
          </div>
          <div className="text-center px-6">
            {isFinal ? (
              <span className="text-red-400 font-bold text-sm bg-red-900/30 px-3 py-1 rounded-full">FINAL</span>
            ) : (
              <span className="text-gray-500 text-lg">VS</span>
            )}
            <p className="text-xs text-gray-500 mt-2">Week {game.week}</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-gray-700 rounded-full mx-auto flex items-center justify-center text-lg font-bold text-gray-300 mb-2">{game.homeTeam.abbrev}</div>
            <p className="font-semibold text-gray-200">{game.homeTeam.name}</p>
            {isFinal && <p className={`text-4xl font-bold mt-2 ${result.homeScore > result.awayScore ? 'text-green-400' : 'text-gray-500'}`}>{result.homeScore}</p>}
          </div>
        </div>
      </div>

      {/* Recap */}
      {isFinal && result.recapText && (
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
          <h2 className="font-semibold text-lg mb-2">Game Recap</h2>
          <p className="text-gray-300 text-sm leading-relaxed">{result.recapText}</p>
        </div>
      )}

      {/* Box Score */}
      {isFinal && stats && (
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
          <h2 className="font-semibold text-lg mb-3">Box Score</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 text-xs uppercase border-b border-gray-700">
                  <th className="text-left py-2 px-2">Stat</th>
                  <th className="text-center py-2 px-2">{game.awayTeam.abbrev}</th>
                  <th className="text-center py-2 px-2">{game.homeTeam.abbrev}</th>
                </tr>
              </thead>
              <tbody className="text-gray-300">
                {[
                  ['Total Yards', stats.away?.totalYards, stats.home?.totalYards],
                  ['Passing Yards', stats.away?.passingYards, stats.home?.passingYards],
                  ['Rushing Yards', stats.away?.rushingYards, stats.home?.rushingYards],
                  ['First Downs', stats.away?.firstDowns, stats.home?.firstDowns],
                  ['Turnovers', stats.away?.turnovers, stats.home?.turnovers],
                  ['Sacks', stats.away?.sacks, stats.home?.sacks],
                  ['3rd Down', stats.away?.thirdDownConv, stats.home?.thirdDownConv],
                  ['Penalties', `${stats.away?.penalties}-${stats.away?.penaltyYards}`, `${stats.home?.penalties}-${stats.home?.penaltyYards}`],
                  ['Time of Possession', stats.away?.timeOfPossession, stats.home?.timeOfPossession],
                ].map(([label, away, home]) => (
                  <tr key={String(label)} className="border-b border-gray-700/50">
                    <td className="py-2 px-2 text-gray-400">{label}</td>
                    <td className="text-center py-2 px-2">{away}</td>
                    <td className="text-center py-2 px-2">{home}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Highlights Feed */}
      {isFinal && highlights.length > 0 && (
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
          <h2 className="font-semibold text-lg mb-3">Highlight Plays</h2>
          <div className="space-y-3">
            {highlights.map((h: any, i: number) => (
              <div key={i} className="flex gap-3 items-start">
                <div className="flex-shrink-0 w-10 text-center">
                  <span className="text-xs text-gray-500">Q{h.quarter}</span>
                  <br />
                  <span className="text-xs text-gray-600">{h.time}</span>
                </div>
                <div className={`flex-1 text-sm px-3 py-2 rounded-lg ${
                  h.type === 'touchdown' ? 'bg-green-900/20 border-l-2 border-green-500' :
                  h.type === 'field_goal' ? 'bg-blue-900/20 border-l-2 border-blue-500' :
                  h.type === 'turnover' ? 'bg-red-900/20 border-l-2 border-red-500' :
                  'bg-gray-700/30 border-l-2 border-gray-600'
                }`}>
                  <span className="text-gray-300">{h.description}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Your Bets on this game */}
      {game.bets && game.bets.length > 0 && (
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
          <h2 className="font-semibold text-lg mb-3">Your Bets</h2>
          <div className="space-y-2">
            {game.bets.map((bet: any) => (
              <div key={bet.id} className="flex justify-between items-center text-sm p-3 bg-gray-750 rounded-lg">
                <div>
                  <span className="text-gray-300">{bet.type} - {bet.market}</span>
                  <span className="text-gray-500 ml-2">@ {bet.odds.toFixed(2)}x</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-400">{bet.stake} pts</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    bet.result === 'WON' ? 'bg-green-900/30 text-green-400' :
                    bet.result === 'LOST' ? 'bg-red-900/30 text-red-400' :
                    bet.result === 'PUSH' ? 'bg-yellow-900/30 text-yellow-400' :
                    'bg-gray-700 text-gray-400'
                  }`}>{bet.result}</span>
                  {bet.result === 'WON' && <span className="text-green-400 text-sm font-semibold">+{bet.payout}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
