export interface ScheduleEntry {
  week: number;
  homeTeamId: string;
  awayTeamId: string;
}

interface TeamInfo {
  id: string;
  conference: string;
  division: string;
}

export function generateRegularSeasonSchedule(teams: TeamInfo[]): ScheduleEntry[] {
  const schedule: ScheduleEntry[] = [];
  const afcTeams = teams.filter(t => t.conference === 'AFC');
  const nfcTeams = teams.filter(t => t.conference === 'NFC');

  const afcDivisions = groupByDivision(afcTeams);
  const nfcDivisions = groupByDivision(nfcTeams);

  let weekCounter = 1;

  // Division games: each team plays 6 division games (home and away vs 3 division opponents)
  for (const conf of [afcDivisions, nfcDivisions]) {
    for (const divTeams of Object.values(conf)) {
      for (let i = 0; i < divTeams.length; i++) {
        for (let j = i + 1; j < divTeams.length; j++) {
          // Home and away
          schedule.push({ week: 0, homeTeamId: divTeams[i].id, awayTeamId: divTeams[j].id });
          schedule.push({ week: 0, homeTeamId: divTeams[j].id, awayTeamId: divTeams[i].id });
        }
      }
    }
  }

  // Cross-division same conference: each team plays 4 games vs one other division
  const afcDivNames = Object.keys(afcDivisions);
  const nfcDivNames = Object.keys(nfcDivisions);

  for (const divNames of [afcDivNames, nfcDivNames]) {
    const conf = divNames === afcDivNames ? afcDivisions : nfcDivisions;
    for (let i = 0; i < divNames.length; i++) {
      const oppIdx = (i + 1) % divNames.length;
      const div1 = conf[divNames[i]];
      const div2 = conf[divNames[oppIdx]];
      for (let a = 0; a < div1.length; a++) {
        const isHome = a % 2 === 0;
        const opp = div2[a % div2.length];
        schedule.push({
          week: 0,
          homeTeamId: isHome ? div1[a].id : opp.id,
          awayTeamId: isHome ? opp.id : div1[a].id,
        });
      }
    }
  }

  // Interconference games: pair AFC and NFC divisions
  for (let i = 0; i < 4; i++) {
    const afcDiv = afcDivisions[afcDivNames[i]];
    const nfcDiv = nfcDivisions[nfcDivNames[i]];
    for (let a = 0; a < afcDiv.length; a++) {
      const isHome = a % 2 === 0;
      const nfcOpp = nfcDiv[a % nfcDiv.length];
      schedule.push({
        week: 0,
        homeTeamId: isHome ? afcDiv[a].id : nfcOpp.id,
        awayTeamId: isHome ? nfcOpp.id : afcDiv[a].id,
      });
    }
  }

  // Assign weeks (spread games across 18 weeks)
  // Shuffle and distribute
  const shuffled = shuffle(schedule);
  const teamWeekCount: Record<string, Set<number>> = {};
  teams.forEach(t => { teamWeekCount[t.id] = new Set(); });

  const maxWeeks = 18;
  for (const game of shuffled) {
    let assignedWeek = 0;
    for (let w = 1; w <= maxWeeks; w++) {
      const homeWeeks = teamWeekCount[game.homeTeamId];
      const awayWeeks = teamWeekCount[game.awayTeamId];
      if (!homeWeeks.has(w) && !awayWeeks.has(w)) {
        assignedWeek = w;
        break;
      }
    }
    if (assignedWeek === 0) {
      // Find least busy week
      for (let w = 1; w <= maxWeeks; w++) {
        if (!teamWeekCount[game.homeTeamId].has(w) || !teamWeekCount[game.awayTeamId].has(w)) {
          assignedWeek = w;
          break;
        }
      }
      if (assignedWeek === 0) assignedWeek = Math.ceil(Math.random() * maxWeeks);
    }
    game.week = assignedWeek;
    teamWeekCount[game.homeTeamId].add(assignedWeek);
    teamWeekCount[game.awayTeamId].add(assignedWeek);
  }

  return shuffled.sort((a, b) => a.week - b.week);
}

function groupByDivision(teams: TeamInfo[]): Record<string, TeamInfo[]> {
  const divisions: Record<string, TeamInfo[]> = {};
  teams.forEach(t => {
    if (!divisions[t.division]) divisions[t.division] = [];
    divisions[t.division].push(t);
  });
  return divisions;
}

function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface PlayoffBracketGame {
  round: 'WILDCARD' | 'DIVISIONAL' | 'CONFERENCE' | 'SUPERBOWL';
  homeTeamId: string;
  awayTeamId: string;
  week: number;
}

export function generatePlayoffBracket(
  standings: Array<{ teamId: string; conference: string; wins: number; losses: number; pointsFor: number }>,
  startWeek: number
): PlayoffBracketGame[] {
  const games: PlayoffBracketGame[] = [];

  const afcTeams = standings
    .filter(s => s.conference === 'AFC')
    .sort((a, b) => b.wins - a.wins || b.pointsFor - a.pointsFor)
    .slice(0, 7);

  const nfcTeams = standings
    .filter(s => s.conference === 'NFC')
    .sort((a, b) => b.wins - a.wins || b.pointsFor - a.pointsFor)
    .slice(0, 7);

  // Wildcard round: 1-seed gets bye, 2v7, 3v6, 4v5
  for (const confTeams of [afcTeams, nfcTeams]) {
    games.push({ round: 'WILDCARD', homeTeamId: confTeams[1].teamId, awayTeamId: confTeams[6].teamId, week: startWeek });
    games.push({ round: 'WILDCARD', homeTeamId: confTeams[2].teamId, awayTeamId: confTeams[5].teamId, week: startWeek });
    games.push({ round: 'WILDCARD', homeTeamId: confTeams[3].teamId, awayTeamId: confTeams[4].teamId, week: startWeek });
  }

  return games;
}

export function generateDivisionalGames(
  wildcardResults: Array<{ winnerId: string }>,
  afcOneSeed: string,
  nfcOneSeed: string,
  week: number
): PlayoffBracketGame[] {
  // The 1-seed faces the lowest remaining seed
  // This is simplified - in real implementation, we'd track seedings
  const games: PlayoffBracketGame[] = [];

  // AFC divisional (1-seed vs lowest winner, other two winners)
  games.push({ round: 'DIVISIONAL', homeTeamId: afcOneSeed, awayTeamId: wildcardResults[0]?.winnerId || '', week });
  if (wildcardResults[1] && wildcardResults[2]) {
    games.push({ round: 'DIVISIONAL', homeTeamId: wildcardResults[1].winnerId, awayTeamId: wildcardResults[2].winnerId, week });
  }

  // NFC divisional
  games.push({ round: 'DIVISIONAL', homeTeamId: nfcOneSeed, awayTeamId: wildcardResults[3]?.winnerId || '', week });
  if (wildcardResults[4] && wildcardResults[5]) {
    games.push({ round: 'DIVISIONAL', homeTeamId: wildcardResults[4].winnerId, awayTeamId: wildcardResults[5].winnerId, week });
  }

  return games;
}
