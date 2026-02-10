'use client';

interface TeamStanding {
  team: { name: string; abbrev: string; conference: string; division: string };
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  streak: number;
}

export default function StandingsTable({ standings, conference }: { standings: TeamStanding[]; conference?: string }) {
  const filtered = conference ? standings.filter(s => s.team.conference === conference) : standings;
  const divisions = [...new Set(filtered.map(s => s.team.division))].sort();

  return (
    <div className="space-y-6">
      {divisions.map(div => {
        const divTeams = filtered
          .filter(s => s.team.division === div)
          .sort((a, b) => b.wins - a.wins || a.losses - b.losses || b.pointsFor - a.pointsFor);

        return (
          <div key={div} className="bg-gray-800 rounded-xl overflow-hidden">
            <div className="bg-gray-750 px-4 py-2 border-b border-gray-700">
              <h3 className="text-sm font-semibold text-gray-300 uppercase">
                {conference} {div}
              </h3>
            </div>
            <table className="w-full">
              <thead>
                <tr className="text-xs text-gray-400 uppercase">
                  <th className="text-left px-4 py-2">Team</th>
                  <th className="text-center px-2 py-2">W</th>
                  <th className="text-center px-2 py-2">L</th>
                  <th className="text-center px-2 py-2">T</th>
                  <th className="text-center px-2 py-2 hidden sm:table-cell">PF</th>
                  <th className="text-center px-2 py-2 hidden sm:table-cell">PA</th>
                  <th className="text-center px-2 py-2 hidden md:table-cell">Streak</th>
                </tr>
              </thead>
              <tbody>
                {divTeams.map((s, idx) => (
                  <tr key={s.team.abbrev} className={`border-t border-gray-700/50 ${idx === 0 ? 'bg-green-900/10' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center text-xs font-bold text-gray-300">
                          {s.team.abbrev}
                        </div>
                        <span className="text-sm font-medium text-white hidden sm:inline">{s.team.name}</span>
                        <span className="text-sm font-medium text-white sm:hidden">{s.team.abbrev}</span>
                      </div>
                    </td>
                    <td className="text-center text-sm text-green-400 font-semibold">{s.wins}</td>
                    <td className="text-center text-sm text-red-400 font-semibold">{s.losses}</td>
                    <td className="text-center text-sm text-gray-400">{s.ties}</td>
                    <td className="text-center text-sm text-gray-300 hidden sm:table-cell">{s.pointsFor}</td>
                    <td className="text-center text-sm text-gray-300 hidden sm:table-cell">{s.pointsAgainst}</td>
                    <td className="text-center text-sm hidden md:table-cell">
                      {s.streak > 0 ? (
                        <span className="text-green-400">W{s.streak}</span>
                      ) : s.streak < 0 ? (
                        <span className="text-red-400">L{Math.abs(s.streak)}</span>
                      ) : (
                        <span className="text-gray-500">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
