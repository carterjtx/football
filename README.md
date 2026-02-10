# Mock Season League

Simulate a full NFL season with friends and make prediction bets using virtual points. No real money involved.

> **Virtual points only. No real money. For fun with friends.**

## Features

- **Full 18-Week Season** - Complete regular season schedule with all 32 NFL teams
- **Realistic Simulation Engine** - Weighted probabilities, home field advantage, injuries, weather effects
- **Adjustable Chaos Slider** - From hyper-realistic to total chaos
- **5 Betting Markets** - Moneyline, spread, over/under, team totals, first to 10
- **Playoffs & Super Bowl** - Full playoff bracket with conference championships
- **Friend Invite System** - Join codes + share links + pending invites
- **Role Permissions** - Owner/Co-Owner/Member with granular controls
- **Virtual Wallet** - Configurable starting points, weekly bonuses
- **Anti-Cheese Rules** - Cannot place opposite bets on same market
- **Live Simulation** - Simulate game-by-game or full weeks
- **Game Recaps** - Auto-generated play-by-play highlights and recap text
- **Leaderboards** - Weekly & overall with ROI, correct picks, streaks
- **Achievements/Badges** - Streaks, underdog wins, perfect weeks
- **Season Timeline** - Week-by-week history with upsets and events
- **Chat** - Per-season chat with report/mute moderation
- **Data Export** - CSV export for standings, results, and bet history
- **Deterministic Mode** - Seed-based replay for exact season reproduction
- **Notifications** - In-app alerts for locked bets, game finals, payouts

## Tech Stack

- **Framework**: Next.js (App Router) + TypeScript
- **Styling**: Tailwind CSS v4
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth.js (credentials provider)
- **Realtime**: Socket.io (ready for integration)
- **Testing**: Jest + ts-jest

## Prerequisites

- Node.js 18+
- PostgreSQL database
- npm

## Getting Started

### 1. Clone and Install

```bash
git clone <repo-url>
cd football
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your database URL and secrets
```

Required environment variables:
- `DATABASE_URL` - PostgreSQL connection string
- `NEXTAUTH_SECRET` - Generate with `openssl rand -base64 32`
- `NEXTAUTH_URL` - Your app URL (default: `http://localhost:3000`)

### 3. Set Up Database

```bash
npx prisma migrate dev --name init
```

### 4. Seed the Database

```bash
npx prisma db seed
```

This creates:
- All 32 NFL teams with baseline stats
- A demo user (demo@mockseasonleague.com)
- A demo season with join code `DEMO2024`

### 5. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Running Tests

```bash
npm test
```

Tests cover:
- Simulation engine probability calculations
- Deterministic seeded results
- Score generation and validation
- Odds conversion (American, decimal)
- Betting line generation
- Bet settlement logic (moneyline, spread, over/under)
- Anti-cheese detection (opposite bet blocking)
- Weather and injury systems

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   │   ├── auth/          # Auth endpoints (signin, signup)
│   │   ├── notifications/ # Notification endpoints
│   │   ├── profile/       # User profile
│   │   └── seasons/       # Season CRUD, simulate, bets, games, etc.
│   ├── auth/              # Auth pages (signin, signup)
│   ├── dashboard/         # User dashboard
│   ├── join/              # Join season page
│   ├── notifications/     # Notifications page
│   ├── profile/           # Profile page
│   └── seasons/           # Season pages
│       └── [seasonId]/    # Season detail, games, betting, playoffs, etc.
├── components/            # Shared UI components
│   ├── BetSlip.tsx        # Bet placement with optimistic UI
│   ├── ChatBox.tsx        # Season chat with moderation
│   ├── Disclaimer.tsx     # Virtual points disclaimer banner
│   ├── GameCard.tsx       # Game matchup card
│   ├── LoadingSkeleton.tsx# Loading skeleton components
│   ├── Navbar.tsx         # Navigation bar
│   ├── PlayoffBracket.tsx # Playoff bracket visualization
│   └── StandingsTable.tsx # Division standings table
├── context/               # React context providers
├── lib/                   # Core business logic
│   ├── achievements.ts    # Badge system
│   ├── auth.ts           # NextAuth configuration
│   ├── bet-settlement.ts # Bet settlement and anti-cheese
│   ├── db.ts             # Prisma client singleton
│   ├── session.ts        # Session helpers
│   ├── validators.ts     # Zod validation schemas
│   └── simulator/        # Simulation engine
│       ├── engine.ts     # Core simulation with RNG
│       ├── odds.ts       # Odds generation
│       ├── recap.ts      # Game recap & highlights
│       ├── schedule.ts   # Schedule generation
│       └── types.ts      # Type definitions
└── __tests__/            # Unit tests
    ├── simulator.test.ts
    └── bet-settlement.test.ts

prisma/
├── schema.prisma         # Database schema
└── seed.ts               # Database seed script
```

## Data Model

Key tables: Users, Seasons, Memberships, Teams, TeamSeasonStats, ScheduleGames, GameResults, Bets, LeaderboardSnapshots, Notifications, Invites, ChatMessages, UserAchievements, TimelineEvents, AuditLog.

See `prisma/schema.prisma` for the complete schema.

## Simulation Engine

The engine uses:
- **Team ratings** (offense, defense, pace, turnovers, special teams)
- **Home field advantage** (+2.5 rating boost)
- **Weather effects** (rain, snow, wind reduce passing effectiveness)
- **Injury system** (random events that reduce ratings for X weeks)
- **Chaos slider** (0 = realistic, 1 = max randomness toward 50/50)
- **Gaussian distribution** for score generation
- **Realistic score adjustment** (breaks scores into TD/FG/safety components)
- **Deterministic seeds** for reproducible results

## Betting Markets

| Market | Description | Odds Type |
|--------|-------------|-----------|
| Moneyline | Pick the winner | American/Decimal |
| Spread | Score margin vs line | -110 standard |
| Over/Under | Total points vs line | -110 standard |
| Team Total | Team score over X | -115 standard |
| First to 10 | First team to 10 points | Variable |

## Safety & Compliance

- Virtual points only - no real money, deposits, withdrawals, or cash-out
- Age gate: users must confirm they are 13+ with guardian permission
- Prominent disclaimer on every page
- Family-friendly content
- Anti-cheese rules prevent guaranteed-profit betting patterns
- Server-side validation for all bets and permissions
- Audit logging for all transactions

## Deployment

- **Frontend**: Vercel (optimized for Next.js)
- **Database**: Railway, Supabase, or any PostgreSQL provider
- Set environment variables in your hosting provider's dashboard

## License

Private project - for entertainment purposes only.
