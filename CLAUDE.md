# CLAUDE.md

## Project Overview

Mock Season League — a full-stack Next.js web application that simulates NFL seasons with a virtual betting system. Users create/join seasons, simulate games week-by-week with a deterministic engine, and place bets using virtual points. All betting uses virtual currency only (no real money).

## Tech Stack

- **Framework**: Next.js 16 (App Router) with React 19
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4
- **Database**: PostgreSQL with Prisma 7 ORM
- **Auth**: NextAuth.js 4 (credentials provider, JWT strategy)
- **Validation**: Zod 4
- **Testing**: Jest 30 + ts-jest
- **Package Manager**: npm

## Commands

```bash
npm run dev          # Start dev server (localhost:3000)
npm run build        # Production build
npm run lint         # Run ESLint
npm test             # Run tests
npm run test:watch   # Run tests in watch mode
npm run seed         # Seed database with 32 NFL teams + demo data
```

### Database Commands

```bash
npx prisma migrate dev --name <name>   # Create and apply migration
npx prisma generate                     # Regenerate Prisma client
npx prisma studio                       # Open database GUI
```

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/                # API routes (REST endpoints)
│   │   ├── auth/           # NextAuth + signup
│   │   ├── seasons/        # Season CRUD, simulation, betting, chat
│   │   ├── profile/        # User profile
│   │   └── notifications/  # Notification management
│   ├── auth/               # Auth pages (signin, signup)
│   ├── dashboard/          # User dashboard
│   ├── seasons/            # Season pages (betting, leaderboard, playoffs, etc.)
│   ├── layout.tsx          # Root layout
│   └── globals.css         # Tailwind global styles
├── components/             # Reusable React components
│   ├── BetSlip.tsx         # Bet placement with optimistic UI
│   ├── ChatBox.tsx         # Season chat with moderation
│   ├── GameCard.tsx        # Game matchup display
│   ├── PlayoffBracket.tsx  # Playoff bracket visualization
│   ├── StandingsTable.tsx  # Division standings
│   └── ...
├── context/                # React context providers
├── lib/                    # Core business logic
│   ├── simulator/          # Game simulation engine
│   │   ├── engine.ts       # Core sim (win probability, game simulation)
│   │   ├── odds.ts         # Betting line generation
│   │   ├── recap.ts        # Game recap generation
│   │   ├── schedule.ts     # 18-week schedule generation
│   │   └── types.ts        # Simulation type definitions
│   ├── achievements.ts     # Badge/achievement system
│   ├── auth.ts             # NextAuth configuration
│   ├── bet-settlement.ts   # Bet settlement + anti-cheese detection
│   ├── db.ts               # Prisma client singleton
│   ├── session.ts          # Auth helpers (getCurrentUser, requireAuth)
│   └── validators.ts       # Zod validation schemas
└── __tests__/              # Unit tests
    ├── simulator.test.ts   # Simulation engine tests
    └── bet-settlement.test.ts  # Bet settlement tests
```

## Architecture Patterns

### API Routes
- All API routes are in `src/app/api/` using Next.js Route Handlers
- Auth is enforced via `requireAuth()` from `src/lib/session.ts`
- Request validation uses Zod schemas from `src/lib/validators.ts`
- Actions are logged to the `AuditLog` table for compliance

### Database
- Schema defined in `prisma/schema.prisma` (18 models)
- Prisma client singleton in `src/lib/db.ts` — always import from there
- Key enums: `SeasonStatus`, `GameStatus`, `BetType`, `BetResult`, `MemberRole`, `InviteStatus`
- All IDs use CUIDs (`@default(cuid())`)

### Simulation Engine
- Located in `src/lib/simulator/`
- Uses `seedrandom` for deterministic, reproducible results
- Factors: team ratings (offense/defense), home field advantage, weather, injuries, chaos slider
- Chaos level (0–1): 0 = realistic outcomes, 1 = 50/50 randomness

### Betting System
- 5 markets: MONEYLINE, SPREAD, OVER_UNDER, TEAM_TOTAL, FIRST_TO_10
- Anti-cheese detection prevents opposite bets on the same game/market
- Settlement logic in `src/lib/bet-settlement.ts`

### Authentication
- NextAuth.js with CredentialsProvider (email/password via bcryptjs)
- JWT session strategy (no database sessions for auth)
- Session helpers in `src/lib/session.ts`

## Path Alias

`@/*` maps to `./src/*` (configured in both `tsconfig.json` and `jest.config.ts`).

## Testing

- Tests live in `src/__tests__/` matching pattern `**/__tests__/**/*.test.ts`
- Test environment: Node.js (not jsdom)
- Tests cover simulation engine determinism, probability calculations, odds conversion, bet settlement, and anti-cheese rules
- Run a single test file: `npx jest src/__tests__/simulator.test.ts`

## Environment Variables

Required variables (see `.env.example`):
- `DATABASE_URL` — PostgreSQL connection string
- `NEXTAUTH_SECRET` — JWT signing secret
- `NEXTAUTH_URL` — App base URL (e.g., `http://localhost:3000`)

## Key Conventions

- TypeScript strict mode is enabled — do not use `any` without justification
- Validate all user input at API boundaries with Zod schemas
- Use the Prisma client singleton from `src/lib/db.ts`, never instantiate a new `PrismaClient`
- Keep simulation logic pure and deterministic (seeded RNG only)
- All betting uses virtual points — never reference real currency
- Components use Tailwind CSS utility classes (dark theme)
- ESLint uses Next.js core-web-vitals + TypeScript rulesets
