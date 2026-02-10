'use client';

interface BracketGame {
  id: string;
  playoffRound: string | null;
  homeTeam: { abbrev: string; name: string };
  awayTeam: { abbrev: string; name: string };
  result?: { homeScore: number; awayScore: number; winnerTeamId?: string | null } | null;
  status: string;
  homeTeamId: string;
}

export default function PlayoffBracket({ games }: { games: BracketGame[] }) {
  const rounds = ['WILDCARD', 'DIVISIONAL', 'CONFERENCE', 'SUPERBOWL'];
  const roundNames: Record<string, string> = {
    WILDCARD: 'Wild Card',
    DIVISIONAL: 'Divisional',
    CONFERENCE: 'Conference Championship',
    SUPERBOWL: 'Super Bowl',
  };

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-8 min-w-[800px] p-4">
        {rounds.map(round => {
          const roundGames = games.filter(g => g.playoffRound === round);
          if (roundGames.length === 0) return null;

          return (
            <div key={round} className="flex-1 min-w-[180px]">
              <h3 className={`text-center text-sm font-bold mb-4 uppercase ${
                round === 'SUPERBOWL' ? 'text-yellow-400' : 'text-gray-400'
              }`}>
                {roundNames[round]}
              </h3>
              <div className="space-y-4 flex flex-col justify-around h-full">
                {roundGames.map(game => (
                  <div key={game.id} className={`rounded-lg overflow-hidden border ${
                    round === 'SUPERBOWL' ? 'border-yellow-600 bg-yellow-900/10' : 'border-gray-700 bg-gray-800'
                  }`}>
                    <div className={`flex items-center justify-between px-3 py-2 ${
                      game.result && game.result.awayScore > game.result.homeScore ? 'bg-green-900/20' : ''
                    }`}>
                      <span className="text-sm font-medium text-gray-200">{game.awayTeam.abbrev}</span>
                      {game.result && (
                        <span className={`text-sm font-bold ${
                          game.result.awayScore > game.result.homeScore ? 'text-green-400' : 'text-gray-500'
                        }`}>{game.result.awayScore}</span>
                      )}
                    </div>
                    <div className="border-t border-gray-700/50"></div>
                    <div className={`flex items-center justify-between px-3 py-2 ${
                      game.result && game.result.homeScore > game.result.awayScore ? 'bg-green-900/20' : ''
                    }`}>
                      <span className="text-sm font-medium text-gray-200">{game.homeTeam.abbrev}</span>
                      {game.result && (
                        <span className={`text-sm font-bold ${
                          game.result.homeScore > game.result.awayScore ? 'text-green-400' : 'text-gray-500'
                        }`}>{game.result.homeScore}</span>
                      )}
                    </div>
                    {game.status === 'FINAL' && (
                      <div className="bg-gray-900/50 text-center py-1">
                        <span className="text-xs text-red-400 font-semibold">FINAL</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
