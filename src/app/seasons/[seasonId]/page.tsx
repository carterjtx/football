'use client';

import { useEffect, useState, use } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import GameCard from '@/components/GameCard';
import StandingsTable from '@/components/StandingsTable';
import ChatBox from '@/components/ChatBox';
import { CardSkeleton } from '@/components/LoadingSkeleton';

interface SeasonData {
  id: string;
  name: string;
  status: string;
  currentWeek: number;
  joinCode: string;
  chaosLevel: number;
  seed: string | null;
  weeklyBonus: number;
  owner: { id: string; name: string | null };
  memberships: Array<{
    id: string;
    userId: string;
    role: string;
    pointsBalance: number;
    user: { id: string; name: string | null; image: string | null };
  }>;
  teamStats: Array<{
    teamId: string;
    wins: number;
    losses: number;
    ties: number;
    pointsFor: number;
    pointsAgainst: number;
    streak: number;
    team: { name: string; abbrev: string; conference: string; division: string };
  }>;
}

export default function SeasonDashboard({ params }: { params: Promise<{ seasonId: string }> }) {
  const { seasonId } = use(params);
  const { data: session } = useSession();
  const router = useRouter();
  const [season, setSeason] = useState<SeasonData | null>(null);
  const [games, setGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [simMode, setSimMode] = useState<'week' | 'single'>('week');
  const [confTab, setConfTab] = useState<'AFC' | 'NFC'>('AFC');
  const [showSimConfirm, setShowSimConfirm] = useState(false);

  const userId = (session?.user as any)?.id;
  const membership = season?.memberships.find(m => m.userId === userId);
  const isOwner = membership?.role === 'OWNER' || membership?.role === 'CO_OWNER';
  const nextWeek = (season?.currentWeek ?? 0) + 1;

  useEffect(() => {
    fetchData();
  }, [seasonId]);

  async function fetchData() {
    const [sRes, gRes] = await Promise.all([
      fetch(`/api/seasons/${seasonId}`),
      fetch(`/api/seasons/${seasonId}/games?week=${((await fetch(`/api/seasons/${seasonId}`).then(r => r.json())).currentWeek ?? 0) + 1}`),
    ]);
    if (sRes.ok) setSeason(await sRes.json());
    if (gRes.ok) setGames(await gRes.json());
    setLoading(false);
  }

  async function fetchSeason() {
    const res = await fetch(`/api/seasons/${seasonId}`);
    if (res.ok) setSeason(await res.json());
  }

  async function fetchGames(week: number) {
    const res = await fetch(`/api/seasons/${seasonId}/games?week=${week}`);
    if (res.ok) setGames(await res.json());
  }

  async function handleSimulate(mode: 'week' | 'single', gameId?: string) {
    setSimulating(true);
    setShowSimConfirm(false);
    try {
      const res = await fetch(`/api/seasons/${seasonId}/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, gameId }),
      });
      if (res.ok) {
        await fetchSeason();
        await fetchGames(nextWeek);
      }
    } finally {
      setSimulating(false);
    }
  }

  if (loading) {
    return (
      <div className="py-8 space-y-4">
        {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
      </div>
    );
  }

  if (!season) return <div className="py-8 text-center text-gray-400">Season not found</div>;

  return (
    <div className="py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{season.name}</h1>
          <div className="flex items-center gap-3 mt-2 text-sm text-gray-400">
            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
              season.status === 'IN_PROGRESS' ? 'bg-green-900/30 text-green-400' :
              season.status === 'PLAYOFFS' ? 'bg-purple-900/30 text-purple-400' :
              season.status === 'SUPER_BOWL' ? 'bg-yellow-900/30 text-yellow-400' :
              'bg-gray-700 text-gray-400'
            }`}>{season.status.replace('_', ' ')}</span>
            <span>Week {season.currentWeek}/18</span>
            <span>Join Code: <code className="text-green-400 font-mono">{season.joinCode}</code></span>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {(season.status === 'PLAYOFFS' || season.status === 'SUPER_BOWL') && (
            <Link href={`/seasons/${seasonId}/playoffs`} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
              Playoffs Bracket
            </Link>
          )}
          <Link href={`/seasons/${seasonId}/leaderboard`} className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
            Leaderboard
          </Link>
          <Link href={`/seasons/${seasonId}/timeline`} className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
            Timeline
          </Link>
          {isOwner && (
            <Link href={`/seasons/${seasonId}/settings`} className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
              Settings
            </Link>
          )}
        </div>
      </div>

      {/* User Stats Bar */}
      {membership && (
        <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 flex flex-wrap gap-6 items-center">
          <div>
            <p className="text-xs text-gray-400">Your Balance</p>
            <p className="text-2xl font-bold text-green-400">{membership.pointsBalance} <span className="text-sm text-gray-500">pts</span></p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Role</p>
            <p className="text-sm font-medium text-gray-200">{membership.role}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Members</p>
            <p className="text-sm font-medium text-gray-200">{season.memberships.length}</p>
          </div>
          <div className="ml-auto flex gap-2">
            <Link href={`/seasons/${seasonId}/betting`} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
              Place Bets
            </Link>
          </div>
        </div>
      )}

      {/* Simulate Controls */}
      {isOwner && season.status !== 'COMPLETED' && (
        <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
          <h2 className="text-lg font-semibold mb-3">Simulation Controls</h2>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setShowSimConfirm(true)}
              disabled={simulating}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-6 py-2 rounded-lg text-sm font-medium transition"
            >
              {simulating ? 'Simulating...' : `Simulate Week ${nextWeek} (All Games)`}
            </button>
            {games.filter(g => g.status === 'SCHEDULED').slice(0, 1).map(game => (
              <button
                key={game.id}
                onClick={() => handleSimulate('single', game.id)}
                disabled={simulating}
                className="bg-gray-600 hover:bg-gray-500 disabled:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
              >
                Sim: {game.awayTeam.abbrev} @ {game.homeTeam.abbrev}
              </button>
            ))}
          </div>
          {showSimConfirm && (
            <div className="mt-3 p-3 bg-yellow-900/20 border border-yellow-700/50 rounded-lg">
              <p className="text-sm text-yellow-400 mb-2">Simulate all Week {nextWeek} games? This will lock all bets and generate results.</p>
              <div className="flex gap-2">
                <button onClick={() => handleSimulate('week')} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded text-sm font-medium">Confirm</button>
                <button onClick={() => setShowSimConfirm(false)} className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-1.5 rounded text-sm font-medium">Cancel</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Games Grid */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Week {nextWeek} Games</h2>
        {games.length === 0 ? (
          <p className="text-gray-400 text-sm">No games scheduled for this week.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {games.map(game => (
              <GameCard key={game.id} game={game} seasonId={seasonId} />
            ))}
          </div>
        )}
      </div>

      {/* Standings */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Standings</h2>
        <div className="flex gap-2 mb-4">
          <button onClick={() => setConfTab('AFC')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${confTab === 'AFC' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>AFC</button>
          <button onClick={() => setConfTab('NFC')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${confTab === 'NFC' ? 'bg-red-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>NFC</button>
        </div>
        <StandingsTable standings={season.teamStats} conference={confTab} />
      </div>

      {/* Chat */}
      {userId && (
        <div>
          <h2 className="text-xl font-semibold mb-4">Season Chat</h2>
          <ChatBox seasonId={seasonId} currentUserId={userId} />
        </div>
      )}
    </div>
  );
}
