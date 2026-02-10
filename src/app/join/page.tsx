'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';

function JoinForm() {
  const searchParams = useSearchParams();
  const [code, setCode] = useState(searchParams.get('code') || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { status } = useSession();

  if (status === 'unauthenticated') {
    router.push('/auth/signin');
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/seasons/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ joinCode: code.trim().toUpperCase() }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.seasonId) {
          router.push(`/seasons/${data.seasonId}`);
          return;
        }
        setError(data.error || 'Failed to join');
      } else {
        router.push(`/seasons/${data.seasonId}`);
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-16">
      <div className="bg-gray-800 rounded-2xl p-8 border border-gray-700">
        <h1 className="text-2xl font-bold text-center mb-2">Join a Season</h1>
        <p className="text-gray-400 text-center text-sm mb-6">Enter the join code from your friend</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Enter join code"
            maxLength={8}
            className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-3 text-white text-center text-2xl tracking-widest font-mono uppercase focus:outline-none focus:border-green-500 transition"
          />
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white py-3 rounded-lg font-semibold transition"
          >
            {loading ? 'Joining...' : 'Join Season'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<div className="text-center py-16 text-gray-400">Loading...</div>}>
      <JoinForm />
    </Suspense>
  );
}
