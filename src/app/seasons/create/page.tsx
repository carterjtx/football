'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

const MARKETS = [
  { key: 'MONEYLINE', label: 'Moneyline (Pick Winner)' },
  { key: 'SPREAD', label: 'Point Spread' },
  { key: 'OVER_UNDER', label: 'Over/Under (Total Points)' },
  { key: 'TEAM_TOTAL', label: 'Team Scores Over X' },
  { key: 'FIRST_TO_10', label: 'First to 10 Points' },
];

export default function CreateSeason() {
  const { status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [chaosLevel, setChaosLevel] = useState(0.5);
  const [startingPoints, setStartingPoints] = useState(1000);
  const [weeklyBonus, setWeeklyBonus] = useState(100);
  const [maxStakePerBet, setMaxStakePerBet] = useState(500);
  const [maxBetsPerWeek, setMaxBetsPerWeek] = useState(10);
  const [enabledMarkets, setEnabledMarkets] = useState<string[]>(MARKETS.map(m => m.key));
  const [seed, setSeed] = useState('');

  if (status === 'unauthenticated') {
    router.push('/auth/signin');
    return null;
  }

  function toggleMarket(key: string) {
    setEnabledMarkets(prev =>
      prev.includes(key) ? prev.filter(m => m !== key) : [...prev, key]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/seasons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          chaosLevel,
          startingPoints,
          weeklyBonus,
          maxStakePerBet,
          maxBetsPerWeek,
          playoffFormat: 'STANDARD',
          enabledMarkets,
          seed: seed || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to create season');
      } else {
        const season = await res.json();
        router.push(`/seasons/${season.id}`);
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  const chaosLabels = ['Realistic', 'Mild Chaos', 'Balanced', 'Wild', 'Total Chaos'];
  const chaosLabel = chaosLabels[Math.min(4, Math.floor(chaosLevel * 5))];

  return (
    <div className="max-w-2xl mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Create a New Season</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 space-y-4">
          <h2 className="text-lg font-semibold text-gray-200">Basic Info</h2>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Season Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={50}
              placeholder="e.g. Sunday Crew Season 1"
              className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-green-500 transition"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              Chaos Level: <span className="text-green-400 font-medium">{chaosLabel}</span> ({Math.round(chaosLevel * 100)}%)
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={chaosLevel}
              onChange={(e) => setChaosLevel(parseFloat(e.target.value))}
              className="w-full accent-green-500"
            />
            <p className="text-xs text-gray-500 mt-1">Low = outcomes match team strength. High = anything can happen.</p>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Deterministic Seed (optional)</label>
            <input
              type="text"
              value={seed}
              onChange={(e) => setSeed(e.target.value)}
              placeholder="Leave blank for random"
              className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-green-500 transition"
            />
            <p className="text-xs text-gray-500 mt-1">Same seed = same results every time. Good for replays.</p>
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 space-y-4">
          <h2 className="text-lg font-semibold text-gray-200">House Rules</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Starting Points</label>
              <input type="number" value={startingPoints} onChange={(e) => setStartingPoints(parseInt(e.target.value) || 0)} min={100} max={10000} className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-green-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Weekly Bonus</label>
              <input type="number" value={weeklyBonus} onChange={(e) => setWeeklyBonus(parseInt(e.target.value) || 0)} min={0} max={1000} className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-green-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Max Stake Per Bet</label>
              <input type="number" value={maxStakePerBet} onChange={(e) => setMaxStakePerBet(parseInt(e.target.value) || 0)} min={10} max={5000} className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-green-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Max Bets Per Week</label>
              <input type="number" value={maxBetsPerWeek} onChange={(e) => setMaxBetsPerWeek(parseInt(e.target.value) || 0)} min={1} max={50} className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-green-500" />
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 space-y-4">
          <h2 className="text-lg font-semibold text-gray-200">Betting Markets</h2>
          <div className="space-y-2">
            {MARKETS.map(market => (
              <label key={market.key} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabledMarkets.includes(market.key)}
                  onChange={() => toggleMarket(market.key)}
                  className="accent-green-500"
                />
                <span className="text-sm text-gray-300">{market.label}</span>
              </label>
            ))}
          </div>
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading || !name.trim() || enabledMarkets.length === 0}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white py-3 rounded-xl text-lg font-semibold transition"
        >
          {loading ? 'Creating Season...' : 'Create Season'}
        </button>
      </form>
    </div>
  );
}
