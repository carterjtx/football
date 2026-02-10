'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CardSkeleton } from '@/components/LoadingSkeleton';

interface Season {
  id: string;
  name: string;
  status: string;
  currentWeek: number;
  joinCode: string;
  owner: { name: string | null };
  memberships: { id: string }[];
}

export default function Dashboard() {
  const { data: session, status } = useSession();
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/auth/signin');
    if (status === 'authenticated') fetchSeasons();
  }, [status, router]);

  async function fetchSeasons() {
    const res = await fetch('/api/seasons');
    if (res.ok) setSeasons(await res.json());
    setLoading(false);
  }

  if (status === 'loading' || loading) {
    return (
      <div className="py-8 space-y-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    CREATED: 'bg-blue-900/30 text-blue-400',
    IN_PROGRESS: 'bg-green-900/30 text-green-400',
    PLAYOFFS: 'bg-purple-900/30 text-purple-400',
    SUPER_BOWL: 'bg-yellow-900/30 text-yellow-400',
    COMPLETED: 'bg-gray-700/30 text-gray-400',
  };

  return (
    <div className="py-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">My Seasons</h1>
        <div className="flex gap-2">
          <Link href="/join" className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
            Join Season
          </Link>
          <Link href="/seasons/create" className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
            + Create Season
          </Link>
        </div>
      </div>

      {seasons.length === 0 ? (
        <div className="text-center py-16 bg-gray-800/50 rounded-2xl border border-gray-700">
          <p className="text-4xl mb-4">🏈</p>
          <h2 className="text-xl font-semibold mb-2">No seasons yet</h2>
          <p className="text-gray-400 mb-6">Create your first mock season or join a friend&apos;s league!</p>
          <div className="flex gap-3 justify-center">
            <Link href="/seasons/create" className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-medium transition">
              Create Season
            </Link>
            <Link href="/join" className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-2 rounded-lg font-medium transition">
              Join with Code
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {seasons.map(season => (
            <Link key={season.id} href={`/seasons/${season.id}`}>
              <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 hover:border-gray-600 transition cursor-pointer">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-lg truncate">{season.name}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColors[season.status] || 'bg-gray-700 text-gray-400'}`}>
                    {season.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="space-y-1 text-sm text-gray-400">
                  <p>Owner: {season.owner.name}</p>
                  <p>Week: {season.currentWeek}/18</p>
                  <p>Members: {season.memberships.length}</p>
                  <p className="text-xs text-gray-500">Code: {season.joinCode}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
