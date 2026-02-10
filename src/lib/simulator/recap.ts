import type { TeamRatings, GameStats, Highlight } from './types';

const TOUCHDOWN_PLAYS = [
  '{team} QB fires a {dist}-yard strike to the end zone for a touchdown!',
  '{team} breaks free for a {dist}-yard rushing touchdown!',
  '{team} converts on a screen pass that goes {dist} yards for a TD!',
  '{team} punches it in from the {dist}-yard line for a score!',
  'A perfectly executed play-action pass results in a {dist}-yard {team} touchdown!',
  '{team} WR makes an incredible catch in the corner of the end zone from {dist} yards out!',
  '{team} RB finds a hole and rumbles {dist} yards for the score!',
];

const FIELD_GOAL_PLAYS = [
  '{team} kicker nails a {dist}-yard field goal.',
  '{team} splits the uprights from {dist} yards.',
  'The {team} kicker is good from {dist} yards out!',
];

const TURNOVER_PLAYS = [
  '{team} quarterback throws an interception!',
  '{team} fumbles the ball and the defense recovers!',
  'Strip sack! {team} loses the ball!',
  '{team} pass is picked off at the {dist}-yard line!',
];

const BIG_PLAYS = [
  '{team} breaks off a massive {dist}-yard run!',
  '{team} launches a deep ball for a {dist}-yard completion!',
  'What a play! {team} receiver takes a short pass {dist} yards!',
  '{team} defense comes up with a huge sack on 3rd down!',
];

export function generateHighlights(
  homeTeam: TeamRatings,
  awayTeam: TeamRatings,
  homeScore: number,
  awayScore: number,
  stats: GameStats,
  rng: () => number
): Highlight[] {
  const highlights: Highlight[] = [];
  const teams = [
    { team: homeTeam, score: homeScore, stats: stats.home },
    { team: awayTeam, score: awayScore, stats: stats.away },
  ];

  // Generate scoring plays
  for (const { team, score } of teams) {
    let remaining = score;
    while (remaining >= 7) {
      const quarter = Math.min(4, Math.ceil((1 - remaining / score) * 4) || 1);
      const template = TOUCHDOWN_PLAYS[Math.floor(rng() * TOUCHDOWN_PLAYS.length)];
      const dist = Math.floor(5 + rng() * 60);
      highlights.push({
        quarter,
        time: `${Math.floor(rng() * 15)}:${String(Math.floor(rng() * 60)).padStart(2, '0')}`,
        description: template.replace('{team}', team.abbrev).replace('{dist}', String(dist)),
        team: team.abbrev,
        type: 'touchdown',
      });
      remaining -= 7;
    }
    while (remaining >= 3) {
      const quarter = Math.min(4, Math.ceil(rng() * 4));
      const template = FIELD_GOAL_PLAYS[Math.floor(rng() * FIELD_GOAL_PLAYS.length)];
      const dist = Math.floor(20 + rng() * 35);
      highlights.push({
        quarter,
        time: `${Math.floor(rng() * 15)}:${String(Math.floor(rng() * 60)).padStart(2, '0')}`,
        description: template.replace('{team}', team.abbrev).replace('{dist}', String(dist)),
        team: team.abbrev,
        type: 'field_goal',
      });
      remaining -= 3;
    }
  }

  // Add turnovers
  for (const { team, stats: teamStats } of teams) {
    for (let i = 0; i < teamStats.turnovers; i++) {
      const quarter = Math.ceil(rng() * 4);
      const template = TURNOVER_PLAYS[Math.floor(rng() * TURNOVER_PLAYS.length)];
      const dist = Math.floor(10 + rng() * 50);
      highlights.push({
        quarter,
        time: `${Math.floor(rng() * 15)}:${String(Math.floor(rng() * 60)).padStart(2, '0')}`,
        description: template.replace('{team}', team.abbrev).replace('{dist}', String(dist)),
        team: team.abbrev,
        type: 'turnover',
      });
    }
  }

  // Add a few big plays
  const bigPlayCount = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < bigPlayCount; i++) {
    const teamData = teams[Math.floor(rng() * 2)];
    const quarter = Math.ceil(rng() * 4);
    const template = BIG_PLAYS[Math.floor(rng() * BIG_PLAYS.length)];
    const dist = Math.floor(20 + rng() * 50);
    highlights.push({
      quarter,
      time: `${Math.floor(rng() * 15)}:${String(Math.floor(rng() * 60)).padStart(2, '0')}`,
      description: template.replace('{team}', teamData.team.abbrev).replace('{dist}', String(dist)),
      team: teamData.team.abbrev,
      type: 'big_play',
    });
  }

  // Sort by quarter and time
  highlights.sort((a, b) => a.quarter - b.quarter || b.time.localeCompare(a.time));

  // Limit to 10 highlights max
  return highlights.slice(0, 10);
}

export function generateRecap(
  homeTeam: TeamRatings,
  awayTeam: TeamRatings,
  homeScore: number,
  awayScore: number,
  highlights: Highlight[]
): string {
  const winner = homeScore > awayScore ? homeTeam : awayTeam;
  const loser = homeScore > awayScore ? awayTeam : homeTeam;
  const winScore = Math.max(homeScore, awayScore);
  const loseScore = Math.min(homeScore, awayScore);
  const margin = winScore - loseScore;
  const isTie = homeScore === awayScore;

  if (isTie) {
    return `The ${homeTeam.teamName} and ${awayTeam.teamName} battled to a ${homeScore}-${awayScore} tie in a hard-fought contest. Neither team could gain a decisive edge as the game ended in a stalemate.`;
  }

  const tds = highlights.filter(h => h.type === 'touchdown' && h.team === winner.abbrev).length;
  const turnovers = highlights.filter(h => h.type === 'turnover' && h.team === loser.abbrev).length;

  let opener = '';
  if (margin >= 21) {
    opener = `The ${winner.teamName} rolled to a dominant ${winScore}-${loseScore} victory over the ${loser.teamName}.`;
  } else if (margin >= 14) {
    opener = `The ${winner.teamName} pulled away for a comfortable ${winScore}-${loseScore} win against the ${loser.teamName}.`;
  } else if (margin <= 3) {
    opener = `In a nail-biter, the ${winner.teamName} edged out the ${loser.teamName} ${winScore}-${loseScore}.`;
  } else {
    opener = `The ${winner.teamName} defeated the ${loser.teamName} ${winScore}-${loseScore} in a competitive matchup.`;
  }

  let details = '';
  if (tds >= 3) {
    details += ` The ${winner.abbrev} offense was firing on all cylinders with ${tds} touchdowns.`;
  }
  if (turnovers >= 2) {
    details += ` ${loser.abbrev} hurt themselves with ${turnovers} costly turnovers.`;
  }

  const keyHighlight = highlights.find(h => h.quarter === 4 && (h.type === 'touchdown' || h.type === 'field_goal'));
  if (keyHighlight) {
    details += ` A key 4th-quarter play sealed the deal: ${keyHighlight.description}`;
  }

  return opener + details;
}
