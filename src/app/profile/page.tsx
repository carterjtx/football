'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CardSkeleton } from '@/components/LoadingSkeleton';

const BADGE_INFO: Record<string, { name: string; icon: string }> = {
  PERFECT_WEEK: { name: 'Perfect Week', icon: '🎯' },
  UNDERDOG_KING: { name: 'Underdog King', icon: '👑' },
  HOT_STREAK_3: { name: 'Hot Streak', icon: '🔥' },
  HOT_STREAK_5: { name: 'On Fire', icon: '💥' },
  HOT_STREAK_10: { name: 'Unstoppable', icon: '⚡' },
  FIRST_BET: { name: 'Rookie', icon: '🏈' },
  HIGH_ROLLER: { name: 'High Roller', icon: '💰' },
  COMEBACK_KID: { name: 'Comeback Kid', icon: '📈' },
  FORTUNE_TELLER: { name: 'Fortune Teller', icon: '🔮' },
  LOYAL_FAN: { name: 'Loyal Fan', icon: '❤️' },
  RISK_TAKER: { name: 'Risk Taker', icon: '🎲' },
  SUPER_BOWL_WINNER: { name: 'Champion', icon: '🏆' },
};

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/auth/signin');
    if (status === 'authenticated') {
      fetch('/api/profile').then(r => r.ok ? r.json() : null).then(data => { setProfile(data); setLoading(false); });
    }
  }, [status, router]);

  if (loading) return <div className="py-8 space-y-4"><CardSkeleton /><CardSkeleton /></div>;
  if (!profile) return <div className="py-8 text-center text-gray-400">Profile not found</div>;

  return (
    <div className="py-8 space-y-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold">Profile</h1>

      {/* User Info */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 flex items-center gap-4">
        <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center text-2xl text-gray-400">
          {profile.name?.[0] || '?'}
        </div>
        <div>
          <h2 className="text-xl font-bold">{profile.name}</h2>
          <p className="text-sm text-gray-400">{profile.email}</p>
          <p className="text-xs text-gray-500">Member since {new Date(profile.createdAt).toLocaleDateString()}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold mb-4">Betting Stats</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-white">{profile.stats.totalBets}</p>
            <p className="text-xs text-gray-400">Total Bets</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-400">{profile.stats.wins}</p>
            <p className="text-xs text-gray-400">Wins</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-red-400">{profile.stats.losses}</p>
            <p className="text-xs text-gray-400">Losses</p>
          </div>
          <div className="text-center">
            <p className={`text-2xl font-bold ${profile.stats.roi >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {profile.stats.roi > 0 ? '+' : ''}{profile.stats.roi}%
            </p>
            <p className="text-xs text-gray-400">ROI</p>
          </div>
        </div>
      </div>

      {/* Achievements */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold mb-4">Achievements</h2>
        {profile.achievements.length === 0 ? (
          <p className="text-gray-400 text-sm">No achievements yet. Keep betting!</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {profile.achievements.map((a: any) => {
              const info = BADGE_INFO[a.badge] || { name: a.badge, icon: '🏅' };
              return (
                <div key={a.id} className="bg-gray-900/50 rounded-lg p-3 text-center border border-gray-700/50">
                  <p className="text-2xl mb-1">{info.icon}</p>
                  <p className="text-sm font-medium text-white">{info.name}</p>
                  <p className="text-xs text-gray-500">{new Date(a.unlockedAt).toLocaleDateString()}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Seasons */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold mb-4">My Seasons</h2>
        <div className="space-y-2">
          {profile.memberships.map((m: any) => (
            <Link key={m.season.id} href={`/seasons/${m.season.id}`}>
              <div className="flex items-center justify-between p-3 bg-gray-900/50 rounded-lg hover:bg-gray-700/50 transition">
                <span className="text-sm font-medium text-white">{m.season.name}</span>
                <span className="text-xs text-gray-400">{m.season.status}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
