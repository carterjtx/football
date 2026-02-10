'use client';

import { useEffect, useState, use } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import BetSlip from '@/components/BetSlip';
import { CardSkeleton } from '@/components/LoadingSkeleton';

export default function BettingPage({ params }: { params: Promise<{ seasonId: string }> }) {
  const { seasonId } = use(params);
  const { data: session } = useSession();
  const [season, setSeason] = useState<any>(null);
  const [games, setGames] = useState<any[]>([]);
  const [myBets, setMyBets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGame, setSelectedGame] = useState<string | null>(null);

  const userId = (session?.user as any)?.id;

  useEffect(() => {
    fetchData();
  }, [seasonId]);

  async function fetchData() {
    const [sRes, gRes, bRes] = await Promise.all([
      fetch(`/api/seasons/${seasonId}`),
      fetch(`/api/seasons/${seasonId}/games?week=0`),
      fetch(`/api/seasons/${seasonId}/bets`),
    ]);
    if (sRes.ok) {
      const s = await sRes.json();
      setSeason(s);
      // Fetch next week games
      const nextWeek = s.currentWeek + 1;
      const gamesRes = await fetch(`/api/seasons/${seasonId}/games?week=${nextWeek}`);
      if (gamesRes.ok) setGames(await gamesRes.json());
    }
    if (bRes.ok) setMyBets(await bRes.json());
    setLoading(false);
  }

  function refreshBets() {
    fetch(`/api/seasons/${seasonId}/bets`).then(r => r.ok ? r.json() : []).then(setMyBets);
    fetch(`/api/seasons/${seasonId}`).then(r => r.ok ? r.json() : null).then(s => s && setSeason(s));
  }

  if (loading) return <div className="py-8 space-y-4">{[1,2,3].map(i => <CardSkeleton key={i} />)}</div>;
  if (!season) return <div className="py-8 text-center text-gray-400">Season not found</div>;

  const membership = season.memberships?.find((m: any) => m.userId === userId);
  const balance = membership?.pointsBalance ?? 0;
  const scheduledGames = games.filter(g => g.status === 'SCHEDULED');

  return (
    <div className="py-8 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <Link href={`/seasons/${seasonId}`} className="text-sm text-gray-400 hover:text-white transition">&larr; Back</Link>
          <h1 className="text-2xl font-bold mt-1">Place Bets</h1>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">Balance</p>
          <p className="text-2xl font-bold text-green-400">{balance} <span className="text-sm text-gray-500">pts</span></p>
        </div>
      </div>

      <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-3 text-sm text-yellow-400 text-center">
        Virtual points only. No real money. For fun with friends.
      </div>

      {scheduledGames.length === 0 ? (
        <div className="text-center py-12 bg-gray-800 rounded-xl border border-gray-700">
          <p className="text-gray-400">No games available for betting right now.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {scheduledGames.map(game => {
            const lines = game.lines;
            if (!lines) return null;
            const isExpanded = selectedGame === game.id;

            return (
              <div key={game.id} className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                <button
                  onClick={() => setSelectedGame(isExpanded ? null : game.id)}
                  className="w-full p-4 flex items-center justify-between hover:bg-gray-750 transition"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center text-xs font-bold">{game.awayTeam.abbrev}</div>
                    <span className="text-gray-500 text-sm">@</span>
                    <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center text-xs font-bold">{game.homeTeam.abbrev}</div>
                  </div>
                  <div className="text-right text-sm text-gray-400">
                    <div>Spread: {lines.spread > 0 ? '+' : ''}{lines.spread}</div>
                    <div>O/U: {lines.totalPoints}</div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-4 border-t border-gray-700 space-y-3">
                    <h3 className="text-sm font-semibold text-gray-400 uppercase">Available Markets</h3>

                    {season.enabledMarkets?.includes('MONEYLINE') && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <BetSlip gameId={game.id} seasonId={seasonId} type="MONEYLINE" market="MONEYLINE_AWAY"
                          odds={lines.awayMoneyline > 0 ? 1 + lines.awayMoneyline / 100 : 1 + 100 / Math.abs(lines.awayMoneyline)}
                          label={`${game.awayTeam.abbrev} ML (${lines.awayMoneyline > 0 ? '+' : ''}${lines.awayMoneyline})`}
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                        <BetSlip gameId={game.id} seasonId={seasonId} type="MONEYLINE" market="MONEYLINE_HOME"
                          odds={lines.homeMoneyline > 0 ? 1 + lines.homeMoneyline / 100 : 1 + 100 / Math.abs(lines.homeMoneyline)}
                          label={`${game.homeTeam.abbrev} ML (${lines.homeMoneyline > 0 ? '+' : ''}${lines.homeMoneyline})`}
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                      </div>
                    )}

                    {season.enabledMarkets?.includes('SPREAD') && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <BetSlip gameId={game.id} seasonId={seasonId} type="SPREAD" market={`SPREAD_HOME_${lines.spread}`}
                          odds={1.91} label={`${game.homeTeam.abbrev} ${lines.spread > 0 ? '+' : ''}${lines.spread}`}
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                        <BetSlip gameId={game.id} seasonId={seasonId} type="SPREAD" market={`SPREAD_AWAY_${-lines.spread}`}
                          odds={1.91} label={`${game.awayTeam.abbrev} ${-lines.spread > 0 ? '+' : ''}${-lines.spread}`}
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                      </div>
                    )}

                    {season.enabledMarkets?.includes('OVER_UNDER') && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <BetSlip gameId={game.id} seasonId={seasonId} type="OVER_UNDER" market={`OVER_${lines.totalPoints}`}
                          odds={1.91} label={`Over ${lines.totalPoints}`}
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                        <BetSlip gameId={game.id} seasonId={seasonId} type="OVER_UNDER" market={`UNDER_${lines.totalPoints}`}
                          odds={1.91} label={`Under ${lines.totalPoints}`}
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                      </div>
                    )}

                    {season.enabledMarkets?.includes('TEAM_TOTAL') && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <BetSlip gameId={game.id} seasonId={seasonId} type="TEAM_TOTAL" market={`TEAM_TOTAL_HOME_OVER_${lines.homeTeamTotal}`}
                          odds={1.87} label={`${game.homeTeam.abbrev} Over ${lines.homeTeamTotal}`}
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                        <BetSlip gameId={game.id} seasonId={seasonId} type="TEAM_TOTAL" market={`TEAM_TOTAL_AWAY_OVER_${lines.awayTeamTotal}`}
                          odds={1.87} label={`${game.awayTeam.abbrev} Over ${lines.awayTeamTotal}`}
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                      </div>
                    )}

                    {season.enabledMarkets?.includes('FIRST_TO_10') && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <BetSlip gameId={game.id} seasonId={seasonId} type="FIRST_TO_10" market="FIRST_TO_10_HOME"
                          odds={1.85} label={`${game.homeTeam.abbrev} First to 10`}
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                        <BetSlip gameId={game.id} seasonId={seasonId} type="FIRST_TO_10" market="FIRST_TO_10_AWAY"
                          odds={1.85} label={`${game.awayTeam.abbrev} First to 10`}
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                        <BetSlip gameId={game.id} seasonId={seasonId} type="FIRST_TO_10" market="FIRST_TO_10_NEITHER"
                          odds={8.0} label="Neither First to 10"
                          maxStake={season.maxStakePerBet} balance={balance} onPlaced={refreshBets} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Bets */}
      {myBets.length > 0 && (
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
          <h2 className="font-semibold text-lg mb-3">Your Recent Bets</h2>
          <div className="space-y-2">
            {myBets.slice(0, 10).map((bet: any) => (
              <div key={bet.id} className="flex justify-between items-center text-sm p-3 bg-gray-900/50 rounded-lg">
                <div>
                  <span className="text-gray-300">{bet.type}</span>
                  <span className="text-gray-500 ml-2">{bet.market}</span>
                  {bet.game && <span className="text-gray-600 ml-2 text-xs">{bet.game.awayTeam?.abbrev} @ {bet.game.homeTeam?.abbrev}</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-400">{bet.stake} pts @ {bet.odds.toFixed(2)}x</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    bet.result === 'WON' ? 'bg-green-900/30 text-green-400' :
                    bet.result === 'LOST' ? 'bg-red-900/30 text-red-400' :
                    bet.result === 'PUSH' ? 'bg-yellow-900/30 text-yellow-400' :
                    'bg-gray-700 text-gray-400'
                  }`}>{bet.result}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
