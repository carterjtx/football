'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { TableSkeleton } from '@/components/LoadingSkeleton';

export default function LeaderboardPage({ params }: { params: Promise<{ seasonId: string }> }) {
  const { seasonId } = use(params);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/seasons/${seasonId}/leaderboard`)
      .then(r => r.ok ? r.json() : [])
      .then(data => { setLeaderboard(data); setLoading(false); });
  }, [seasonId]);

  if (loading) return <div className="py-8"><TableSkeleton rows={10} /></div>;

  return (
    <div className="py-8 space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <Link href={`/seasons/${seasonId}`} className="text-sm text-gray-400 hover:text-white transition">&larr; Back</Link>
          <h1 className="text-2xl font-bold mt-1">Leaderboard</h1>
        </div>
      </div>

      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="text-xs text-gray-400 uppercase border-b border-gray-700">
              <th className="text-left px-4 py-3">#</th>
              <th className="text-left px-4 py-3">Player</th>
              <th className="text-center px-3 py-3">Points</th>
              <th className="text-center px-3 py-3 hidden sm:table-cell">Correct</th>
              <th className="text-center px-3 py-3 hidden sm:table-cell">Total Bets</th>
              <th className="text-center px-3 py-3 hidden md:table-cell">ROI</th>
              <th className="text-center px-3 py-3 hidden md:table-cell">Streak</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((entry, idx) => (
              <tr key={entry.userId} className={`border-b border-gray-700/50 ${idx === 0 ? 'bg-yellow-900/10' : idx === 1 ? 'bg-gray-700/10' : idx === 2 ? 'bg-orange-900/5' : ''}`}>
                <td className="px-4 py-3">
                  <span className={`text-sm font-bold ${idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-gray-300' : idx === 2 ? 'text-orange-400' : 'text-gray-500'}`}>
                    {idx + 1}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center text-xs text-gray-400">
                      {entry.name?.[0] || '?'}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{entry.name || 'Unknown'}</p>
                      {entry.role !== 'MEMBER' && <span className="text-xs text-gray-500">{entry.role}</span>}
                    </div>
                  </div>
                </td>
                <td className="text-center px-3 py-3">
                  <span className="text-green-400 font-bold">{entry.points}</span>
                </td>
                <td className="text-center px-3 py-3 hidden sm:table-cell text-sm text-gray-300">{entry.correctPicks}</td>
                <td className="text-center px-3 py-3 hidden sm:table-cell text-sm text-gray-400">{entry.totalBets}</td>
                <td className="text-center px-3 py-3 hidden md:table-cell">
                  <span className={`text-sm font-medium ${entry.roi >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {entry.roi > 0 ? '+' : ''}{entry.roi}%
                  </span>
                </td>
                <td className="text-center px-3 py-3 hidden md:table-cell">
                  {entry.streak > 0 ? (
                    <span className="text-green-400 text-sm font-medium">W{entry.streak}</span>
                  ) : (
                    <span className="text-gray-500 text-sm">-</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {leaderboard.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-sm">No data yet. Place some bets!</div>
        )}
      </div>
    </div>
  );
}
