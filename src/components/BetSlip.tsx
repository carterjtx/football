'use client';

import { useState } from 'react';

interface BetSlipProps {
  gameId: string;
  seasonId: string;
  type: string;
  market: string;
  odds: number;
  label: string;
  maxStake: number;
  balance: number;
  onPlaced: () => void;
}

export default function BetSlip({ gameId, seasonId, type, market, odds, label, maxStake, balance, onPlaced }: BetSlipProps) {
  const [stake, setStake] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const potentialPayout = Math.round(stake * odds);
  const maxAllowed = Math.min(maxStake, balance);

  async function handleSubmit() {
    if (stake <= 0 || stake > maxAllowed) return;
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const res = await fetch(`/api/seasons/${seasonId}/bets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId, type, market, odds, stake }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to place bet');
        return;
      }

      setSuccess(true);
      setStake(0);
      onPlaced();
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-gray-750 rounded-lg p-3 border border-gray-600">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm text-gray-300">{label}</span>
        <span className="text-sm font-semibold text-green-400">{odds.toFixed(2)}x</span>
      </div>
      <div className="flex gap-2 items-center">
        <input
          type="number"
          min={0}
          max={maxAllowed}
          value={stake || ''}
          onChange={(e) => setStake(Math.min(parseInt(e.target.value) || 0, maxAllowed))}
          placeholder="Stake"
          className="flex-1 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
        />
        <button
          onClick={handleSubmit}
          disabled={loading || stake <= 0}
          className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-4 py-2 rounded text-sm font-medium transition"
        >
          {loading ? '...' : 'Bet'}
        </button>
      </div>
      {stake > 0 && (
        <p className="text-xs text-gray-400 mt-1">Potential payout: <span className="text-green-400">{potentialPayout}</span> pts</p>
      )}
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
      {success && <p className="text-xs text-green-400 mt-1">Bet placed!</p>}
    </div>
  );
}
