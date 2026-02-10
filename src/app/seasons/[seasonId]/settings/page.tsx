'use client';

import { useEffect, useState, use } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';

export default function SettingsPage({ params }: { params: Promise<{ seasonId: string }> }) {
  const { seasonId } = use(params);
  const { data: session } = useSession();
  const [season, setSeason] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const userId = (session?.user as any)?.id;

  useEffect(() => {
    fetch(`/api/seasons/${seasonId}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { setSeason(data); setLoading(false); });
  }, [seasonId]);

  async function handleSave(updates: Record<string, any>) {
    setSaving(true);
    setMessage('');
    const res = await fetch(`/api/seasons/${seasonId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      setSeason(await res.json());
      setMessage('Saved!');
    } else {
      setMessage('Error saving');
    }
    setSaving(false);
  }

  async function handleMemberAction(memberId: string, action: string, amount?: number) {
    await fetch(`/api/seasons/${seasonId}/members/${memberId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, amount }),
    });
    const res = await fetch(`/api/seasons/${seasonId}`);
    if (res.ok) setSeason(await res.json());
  }

  async function handleExport(type: string) {
    window.open(`/api/seasons/${seasonId}/export?type=${type}`, '_blank');
  }

  if (loading) return <div className="py-8 text-center text-gray-400">Loading...</div>;
  if (!season) return <div className="py-8 text-center text-gray-400">Season not found</div>;

  const membership = season.memberships?.find((m: any) => m.userId === userId);
  if (!membership || membership.role !== 'OWNER') {
    return <div className="py-8 text-center text-gray-400">Only the season owner can access settings.</div>;
  }

  return (
    <div className="py-8 space-y-6 max-w-3xl mx-auto">
      <div>
        <Link href={`/seasons/${seasonId}`} className="text-sm text-gray-400 hover:text-white transition">&larr; Back</Link>
        <h1 className="text-2xl font-bold mt-1">Season Settings</h1>
      </div>

      {message && <p className={`text-sm ${message === 'Saved!' ? 'text-green-400' : 'text-red-400'}`}>{message}</p>}

      {/* Season Info */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 space-y-4">
        <h2 className="text-lg font-semibold">Season Info</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-400">Join Code</p>
            <p className="text-lg font-mono text-green-400">{season.joinCode}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Status</p>
            <p className="text-sm text-gray-200">{season.status}</p>
          </div>
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1">Chaos Level ({Math.round(season.chaosLevel * 100)}%)</label>
          <input
            type="range" min={0} max={1} step={0.05} value={season.chaosLevel}
            onChange={(e) => handleSave({ chaosLevel: parseFloat(e.target.value) })}
            className="w-full accent-green-500"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleSave({ status: 'IN_PROGRESS' })}
            disabled={saving || season.status !== 'CREATED'}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            Start Season
          </button>
          <button
            onClick={() => handleSave({ status: 'CREATED' })}
            disabled={saving || season.status === 'CREATED' || season.status === 'COMPLETED'}
            className="bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            Pause Season
          </button>
        </div>
      </div>

      {/* Members */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 space-y-4">
        <h2 className="text-lg font-semibold">Members ({season.memberships.length})</h2>
        <div className="space-y-2">
          {season.memberships.map((m: any) => (
            <div key={m.id} className="flex items-center justify-between p-3 bg-gray-900/50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center text-xs">{m.user.name?.[0]}</div>
                <div>
                  <p className="text-sm font-medium text-white">{m.user.name}</p>
                  <p className="text-xs text-gray-500">{m.role} - {m.pointsBalance} pts</p>
                </div>
              </div>
              {m.userId !== userId && (
                <div className="flex gap-1">
                  <button onClick={() => handleMemberAction(m.id, 'promote')} className="text-xs bg-blue-700 hover:bg-blue-600 text-white px-2 py-1 rounded transition">Promote</button>
                  <button onClick={() => handleMemberAction(m.id, 'adjustPoints', 100)} className="text-xs bg-green-700 hover:bg-green-600 text-white px-2 py-1 rounded transition">+100pts</button>
                  <button onClick={() => handleMemberAction(m.id, 'kick')} className="text-xs bg-red-700 hover:bg-red-600 text-white px-2 py-1 rounded transition">Kick</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Invites */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 space-y-4">
        <h2 className="text-lg font-semibold">Invite Friends</h2>
        <p className="text-sm text-gray-400">Share this link: <code className="text-green-400 bg-gray-900 px-2 py-0.5 rounded">{typeof window !== 'undefined' ? window.location.origin : ''}/join?code={season.joinCode}</code></p>
        <button
          onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/join?code=${season.joinCode}`); setMessage('Link copied!'); }}
          className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
        >
          Copy Invite Link
        </button>
      </div>

      {/* Data Export */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 space-y-4">
        <h2 className="text-lg font-semibold">Export Data (CSV)</h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => handleExport('standings')} className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition">Export Standings</button>
          <button onClick={() => handleExport('results')} className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition">Export Results</button>
          <button onClick={() => handleExport('bets')} className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition">Export Bets</button>
        </div>
      </div>
    </div>
  );
}
