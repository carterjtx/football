'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import PlayoffBracket from '@/components/PlayoffBracket';
import { CardSkeleton } from '@/components/LoadingSkeleton';

export default function PlayoffsPage({ params }: { params: Promise<{ seasonId: string }> }) {
  const { seasonId } = use(params);
  const [games, setGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/seasons/${seasonId}/games`)
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        setGames(data.filter((g: any) => g.isPlayoff));
        setLoading(false);
      });
  }, [seasonId]);

  if (loading) return <div className="py-8"><CardSkeleton /><CardSkeleton /></div>;

  return (
    <div className="py-8 space-y-6">
      <div>
        <Link href={`/seasons/${seasonId}`} className="text-sm text-gray-400 hover:text-white transition">&larr; Back</Link>
        <h1 className="text-3xl font-bold mt-1">Playoff Bracket</h1>
      </div>

      {games.length === 0 ? (
        <div className="text-center py-16 bg-gray-800 rounded-xl border border-gray-700">
          <p className="text-4xl mb-3">🏆</p>
          <p className="text-gray-400">Playoffs haven&apos;t started yet. Complete the regular season first!</p>
        </div>
      ) : (
        <>
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
            <h2 className="text-lg font-semibold mb-4 text-center text-blue-400">AFC Bracket</h2>
            <PlayoffBracket games={games.filter(g => {
              // Filter AFC games - simplified check
              return g.homeTeam?.conference === 'AFC' || g.awayTeam?.conference === 'AFC';
            })} />
          </div>

          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
            <h2 className="text-lg font-semibold mb-4 text-center text-red-400">NFC Bracket</h2>
            <PlayoffBracket games={games.filter(g => {
              return g.homeTeam?.conference === 'NFC' || g.awayTeam?.conference === 'NFC';
            })} />
          </div>

          {/* Super Bowl */}
          {games.filter(g => g.playoffRound === 'SUPERBOWL').length > 0 && (
            <div className="bg-gradient-to-r from-yellow-900/20 to-purple-900/20 rounded-xl border border-yellow-700/50 p-6">
              <h2 className="text-2xl font-bold text-center text-yellow-400 mb-4">Super Bowl</h2>
              <PlayoffBracket games={games.filter(g => g.playoffRound === 'SUPERBOWL')} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
