# Pixelsnove

Pixelsnove is a responsive 2D browser arcade with six Phaser game modes, player pages, a shared credit wallet, simulated checkout, leaderboards, achievements, and a Node API.

## Run locally

Requirements: Node.js 20+, npm 10+, and (for MongoDB mode) a MongoDB instance.

1. Copy `.env.example` to `.env` in the repository root.
2. Set `JWT_SECRET` to a long random value. Change the sample `ADMIN_PASSWORD` before starting if you want an administrator account.
3. Run `npm install` from the repository root.
4. Run `npm run dev`.
5. Open `http://localhost:5173`. The API health check is at `http://localhost:4000/api/health`.

The browser client defaults to `http://localhost:4000/api` during Vite development and `/api` in the production build. `VITE_API_URL` overrides either default at build time. The browser storage fallback is available in development.

## Included in this build

- Six Phaser 3 games: Kingdom Builder, Racing Rivals, Zombie Survival, Puzzle Master, Treasure Hunt, and Tower Defense. Each game has keyboard and touch controls where applicable, scores, levels or waves, and restart/pause controls.
- Current arcade goals: complete 20 kingdom building missions, finish three race laps, clear five survival waves, solve 30 match-puzzle stages, collect relics through 20 treasure levels, and stop eight tower-defense waves.
- Six original optimized WebP pixel-art maps are used in both the game pages and the game library cards. The Phaser scenes draw interactive pieces and effects over each map.
- Account registration and login, dashboard, editable username, game history, wallet, daily reward, demo checkout, payment history, leaderboard, achievements, and an admin overview.
- The daily login reward is fixed at exactly 10 credits, limited to once per UTC date.
- Demo payment success, failure, and cancellation. No payment credentials or real money are used.
- Express API with password hashing, signed bearer tokens, request limits, server-side reward/payment handling, basic score bounds, and an optional MongoDB connection.
- Initial Mongoose models for player, game, progress, wallet transactions, daily claims, demo payments, packages, achievements, and leaderboard records.
- Puzzle board generation and match logic tests: `npm run test --workspace client`.

## Data and deployment notes

The Express routes use the existing shared store. Development can persist to `server/data/store.json`. With MongoDB enabled, the API reads and writes a versioned document in the `arcade_state` collection. The separate Mongoose schemas remain available for future schema work. A new MongoDB deployment starts with fresh data.

Use [the Namecheap setup guide](docs/NAMECHEAP-SETUP.md) to deploy the combined frontend and API. To rebuild the archive on Windows, run `npm run build` with `VITE_API_URL=/api`, then run `scripts/package-cpanel.ps1` from PowerShell. This writes `release/pixelsnove-cpanel.zip`.

## Current limitations

MongoDB stores its snapshot in one document, subject to MongoDB’s 16 MiB BSON document limit. Checkout is simulated. Game outcomes and final state summaries are client-reported, and resuming saved sessions remains unimplemented. See [IMPLEMENTATION_AUDIT.md](IMPLEMENTATION_AUDIT.md) and [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for current findings.
