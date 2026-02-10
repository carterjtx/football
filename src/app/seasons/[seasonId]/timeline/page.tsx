'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';

export default function TimelinePage({ params }: { params: Promise<{ seasonId: string }> }) {
  const { seasonId } = use(params);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/seasons/${seasonId}/timeline`)
      .then(r => r.ok ? r.json() : [])
      .then(data => { setEvents(data); setLoading(false); });
  }, [seasonId]);

  const typeColors: Record<string, string> = {
    UPSET: 'border-red-500 bg-red-900/10',
    BLOWOUT: 'border-blue-500 bg-blue-900/10',
    INJURY: 'border-yellow-500 bg-yellow-900/10',
    STREAK: 'border-green-500 bg-green-900/10',
    STANDINGS: 'border-purple-500 bg-purple-900/10',
  };

  const weeks = [...new Set(events.map(e => e.week))].sort((a, b) => b - a);

  return (
    <div className="py-8 space-y-6 max-w-3xl mx-auto">
      <div>
        <Link href={`/seasons/${seasonId}`} className="text-sm text-gray-400 hover:text-white transition">&larr; Back</Link>
        <h1 className="text-2xl font-bold mt-1">Season Timeline</h1>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-12 bg-gray-800 rounded-xl border border-gray-700">
          <p className="text-gray-400">No events yet. Start simulating games!</p>
        </div>
      ) : (
        <div className="space-y-8">
          {weeks.map(week => (
            <div key={week}>
              <h2 className="text-lg font-semibold text-gray-300 mb-3">Week {week}</h2>
              <div className="space-y-2">
                {events.filter(e => e.week === week).map(event => (
                  <div key={event.id} className={`border-l-4 rounded-r-lg p-3 ${typeColors[event.type] || 'border-gray-600 bg-gray-800'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold text-gray-400 uppercase">{event.type}</span>
                      <span className="text-sm font-medium text-white">{event.title}</span>
                    </div>
                    <p className="text-sm text-gray-400">{event.body}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
