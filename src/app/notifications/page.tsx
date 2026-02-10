'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function NotificationsPage() {
  const { status } = useSession();
  const router = useRouter();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/auth/signin');
    if (status === 'authenticated') {
      fetch('/api/notifications').then(r => r.ok ? r.json() : []).then(data => { setNotifications(data); setLoading(false); });
    }
  }, [status, router]);

  async function markAllRead() {
    const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
    if (unreadIds.length === 0) return;
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: unreadIds }),
    });
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }

  const typeIcons: Record<string, string> = {
    BET_LOCKED: '🔒',
    GAME_FINAL: '🏈',
    PAYOUT: '💰',
    WEEK_START: '📅',
    INFO: 'ℹ️',
  };

  return (
    <div className="py-8 space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <button onClick={markAllRead} className="text-sm text-green-400 hover:text-green-300 transition">
          Mark all read
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-gray-400">Loading...</div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-12 bg-gray-800 rounded-xl border border-gray-700">
          <p className="text-gray-400">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => (
            <div key={n.id} className={`p-4 rounded-lg border transition ${n.read ? 'bg-gray-800/50 border-gray-700/50' : 'bg-gray-800 border-gray-600'}`}>
              <div className="flex items-start gap-3">
                <span className="text-lg">{typeIcons[n.type] || 'ℹ️'}</span>
                <div className="flex-1">
                  <p className={`text-sm ${n.read ? 'text-gray-400' : 'text-white'}`}>{n.text}</p>
                  <p className="text-xs text-gray-500 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
                {!n.read && <span className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0 mt-2"></span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
