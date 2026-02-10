import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL,
});

const NFL_TEAMS = [
  // AFC East
  { name: 'Buffalo Bills', abbrev: 'BUF', conference: 'AFC', division: 'East', stadium: 'Highmark Stadium', dome: false, offense: 78, defense: 72, pace: 62, turnover: 0.04, injury: 0.82, special: 65 },
  { name: 'Miami Dolphins', abbrev: 'MIA', conference: 'AFC', division: 'East', stadium: 'Hard Rock Stadium', dome: false, offense: 75, defense: 58, pace: 72, turnover: 0.05, injury: 0.70, special: 55 },
  { name: 'New England Patriots', abbrev: 'NE', conference: 'AFC', division: 'East', stadium: 'Gillette Stadium', dome: false, offense: 42, defense: 52, pace: 45, turnover: 0.07, injury: 0.75, special: 50 },
  { name: 'New York Jets', abbrev: 'NYJ', conference: 'AFC', division: 'East', stadium: 'MetLife Stadium', dome: false, offense: 48, defense: 65, pace: 48, turnover: 0.06, injury: 0.68, special: 52 },
  // AFC North
  { name: 'Baltimore Ravens', abbrev: 'BAL', conference: 'AFC', division: 'North', stadium: 'M&T Bank Stadium', dome: false, offense: 82, defense: 70, pace: 58, turnover: 0.03, injury: 0.85, special: 70 },
  { name: 'Cincinnati Bengals', abbrev: 'CIN', conference: 'AFC', division: 'North', stadium: 'Paycor Stadium', dome: false, offense: 70, defense: 60, pace: 60, turnover: 0.05, injury: 0.72, special: 55 },
  { name: 'Cleveland Browns', abbrev: 'CLE', conference: 'AFC', division: 'North', stadium: 'Cleveland Browns Stadium', dome: false, offense: 45, defense: 62, pace: 42, turnover: 0.06, injury: 0.65, special: 48 },
  { name: 'Pittsburgh Steelers', abbrev: 'PIT', conference: 'AFC', division: 'North', stadium: 'Acrisure Stadium', dome: false, offense: 58, defense: 68, pace: 50, turnover: 0.05, injury: 0.80, special: 60 },
  // AFC South
  { name: 'Houston Texans', abbrev: 'HOU', conference: 'AFC', division: 'South', stadium: 'NRG Stadium', dome: true, offense: 72, defense: 65, pace: 58, turnover: 0.04, injury: 0.78, special: 58 },
  { name: 'Indianapolis Colts', abbrev: 'IND', conference: 'AFC', division: 'South', stadium: 'Lucas Oil Stadium', dome: true, offense: 55, defense: 58, pace: 52, turnover: 0.05, injury: 0.74, special: 52 },
  { name: 'Jacksonville Jaguars', abbrev: 'JAX', conference: 'AFC', division: 'South', stadium: 'EverBank Stadium', dome: false, offense: 50, defense: 55, pace: 55, turnover: 0.06, injury: 0.70, special: 50 },
  { name: 'Tennessee Titans', abbrev: 'TEN', conference: 'AFC', division: 'South', stadium: 'Nissan Stadium', dome: false, offense: 45, defense: 55, pace: 45, turnover: 0.06, injury: 0.72, special: 48 },
  // AFC West
  { name: 'Kansas City Chiefs', abbrev: 'KC', conference: 'AFC', division: 'West', stadium: 'GEHA Field at Arrowhead Stadium', dome: false, offense: 80, defense: 75, pace: 60, turnover: 0.03, injury: 0.88, special: 72 },
  { name: 'Denver Broncos', abbrev: 'DEN', conference: 'AFC', division: 'West', stadium: 'Empower Field at Mile High', dome: false, offense: 55, defense: 68, pace: 50, turnover: 0.05, injury: 0.76, special: 58 },
  { name: 'Las Vegas Raiders', abbrev: 'LV', conference: 'AFC', division: 'West', stadium: 'Allegiant Stadium', dome: true, offense: 48, defense: 52, pace: 52, turnover: 0.06, injury: 0.70, special: 50 },
  { name: 'Los Angeles Chargers', abbrev: 'LAC', conference: 'AFC', division: 'West', stadium: 'SoFi Stadium', dome: true, offense: 65, defense: 72, pace: 55, turnover: 0.04, injury: 0.75, special: 60 },
  // NFC East
  { name: 'Philadelphia Eagles', abbrev: 'PHI', conference: 'NFC', division: 'East', stadium: 'Lincoln Financial Field', dome: false, offense: 76, defense: 74, pace: 55, turnover: 0.03, injury: 0.84, special: 68 },
  { name: 'Dallas Cowboys', abbrev: 'DAL', conference: 'NFC', division: 'East', stadium: 'AT&T Stadium', dome: true, offense: 62, defense: 55, pace: 58, turnover: 0.05, injury: 0.72, special: 55 },
  { name: 'Washington Commanders', abbrev: 'WAS', conference: 'NFC', division: 'East', stadium: 'Northwest Stadium', dome: false, offense: 68, defense: 60, pace: 58, turnover: 0.05, injury: 0.76, special: 55 },
  { name: 'New York Giants', abbrev: 'NYG', conference: 'NFC', division: 'East', stadium: 'MetLife Stadium', dome: false, offense: 40, defense: 50, pace: 48, turnover: 0.07, injury: 0.65, special: 45 },
  // NFC North
  { name: 'Detroit Lions', abbrev: 'DET', conference: 'NFC', division: 'North', stadium: 'Ford Field', dome: true, offense: 82, defense: 68, pace: 65, turnover: 0.03, injury: 0.82, special: 62 },
  { name: 'Green Bay Packers', abbrev: 'GB', conference: 'NFC', division: 'North', stadium: 'Lambeau Field', dome: false, offense: 72, defense: 65, pace: 58, turnover: 0.04, injury: 0.80, special: 58 },
  { name: 'Minnesota Vikings', abbrev: 'MIN', conference: 'NFC', division: 'North', stadium: 'U.S. Bank Stadium', dome: true, offense: 74, defense: 70, pace: 60, turnover: 0.04, injury: 0.78, special: 62 },
  { name: 'Chicago Bears', abbrev: 'CHI', conference: 'NFC', division: 'North', stadium: 'Soldier Field', dome: false, offense: 52, defense: 58, pace: 52, turnover: 0.06, injury: 0.72, special: 50 },
  // NFC South
  { name: 'Tampa Bay Buccaneers', abbrev: 'TB', conference: 'NFC', division: 'South', stadium: 'Raymond James Stadium', dome: false, offense: 68, defense: 62, pace: 58, turnover: 0.04, injury: 0.78, special: 58 },
  { name: 'Atlanta Falcons', abbrev: 'ATL', conference: 'NFC', division: 'South', stadium: 'Mercedes-Benz Stadium', dome: true, offense: 60, defense: 55, pace: 55, turnover: 0.05, injury: 0.74, special: 52 },
  { name: 'New Orleans Saints', abbrev: 'NO', conference: 'NFC', division: 'South', stadium: 'Caesars Superdome', dome: true, offense: 55, defense: 58, pace: 52, turnover: 0.05, injury: 0.70, special: 55 },
  { name: 'Carolina Panthers', abbrev: 'CAR', conference: 'NFC', division: 'South', stadium: 'Bank of America Stadium', dome: false, offense: 42, defense: 48, pace: 48, turnover: 0.07, injury: 0.68, special: 45 },
  // NFC West
  { name: 'San Francisco 49ers', abbrev: 'SF', conference: 'NFC', division: 'West', stadium: "Levi's Stadium", dome: false, offense: 75, defense: 78, pace: 55, turnover: 0.03, injury: 0.70, special: 68 },
  { name: 'Los Angeles Rams', abbrev: 'LAR', conference: 'NFC', division: 'West', stadium: 'SoFi Stadium', dome: true, offense: 68, defense: 62, pace: 60, turnover: 0.04, injury: 0.75, special: 58 },
  { name: 'Seattle Seahawks', abbrev: 'SEA', conference: 'NFC', division: 'West', stadium: 'Lumen Field', dome: false, offense: 62, defense: 58, pace: 58, turnover: 0.05, injury: 0.76, special: 55 },
  { name: 'Arizona Cardinals', abbrev: 'ARI', conference: 'NFC', division: 'West', stadium: 'State Farm Stadium', dome: true, offense: 55, defense: 52, pace: 58, turnover: 0.06, injury: 0.72, special: 50 },
];

async function main() {
  console.log('🏈 Seeding Mock Season League database...');

  // Clear existing data
  await prisma.auditLog.deleteMany();
  await prisma.timelineEvent.deleteMany();
  await prisma.userAchievement.deleteMany();
  await prisma.chatMessage.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.invite.deleteMany();
  await prisma.leaderboardSnapshot.deleteMany();
  await prisma.bet.deleteMany();
  await prisma.gameResult.deleteMany();
  await prisma.scheduleGame.deleteMany();
  await prisma.teamSeasonStats.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.season.deleteMany();
  await prisma.team.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.verificationToken.deleteMany();
  await prisma.user.deleteMany();

  console.log('Cleared existing data.');

  // Create teams
  for (const team of NFL_TEAMS) {
    await prisma.team.create({
      data: {
        name: team.name,
        abbrev: team.abbrev,
        conference: team.conference,
        division: team.division,
        stadium: team.stadium,
        dome: team.dome,
      },
    });
  }

  console.log(`Created ${NFL_TEAMS.length} NFL teams.`);

  // Create a demo user
  const demoUser = await prisma.user.create({
    data: {
      name: 'Demo User',
      email: 'demo@mockseasonleague.com',
      passwordHash: '$2a$10$placeholder', // placeholder
      ageVerified: true,
    },
  });

  console.log('Created demo user: demo@mockseasonleague.com');

  // Create a demo season
  const teams = await prisma.team.findMany();
  const season = await prisma.season.create({
    data: {
      name: 'Demo Season 2024',
      ownerId: demoUser.id,
      joinCode: 'DEMO2024',
      status: 'CREATED',
      chaosLevel: 0.5,
      startingPoints: 1000,
      weeklyBonus: 100,
    },
  });

  // Create membership for demo user
  await prisma.membership.create({
    data: {
      userId: demoUser.id,
      seasonId: season.id,
      role: 'OWNER',
      pointsBalance: 1000,
    },
  });

  // Create TeamSeasonStats for each team
  for (const team of teams) {
    const baseStats = NFL_TEAMS.find(t => t.abbrev === team.abbrev)!;
    await prisma.teamSeasonStats.create({
      data: {
        seasonId: season.id,
        teamId: team.id,
        offenseRating: baseStats.offense,
        defenseRating: baseStats.defense,
        pace: baseStats.pace,
        turnoverRate: baseStats.turnover,
        injuryResilience: baseStats.injury,
        specialTeams: baseStats.special,
      },
    });
  }

  console.log('Created team season stats for demo season.');
  console.log('');
  console.log('✅ Seed complete!');
  console.log('Demo login: demo@mockseasonleague.com');
  console.log('Demo season join code: DEMO2024');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
