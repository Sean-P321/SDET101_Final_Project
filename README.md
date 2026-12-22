# RPS: Tower of ROCK

Climb a randomized 30-floor tower with a deck of Rock, Paper, and Scissors cards. Use shops and upgrades to improve your deck before facing the final boss.

## Run locally

```sh
npm install
npm start
```

Open `http://localhost:3000`. The leaderboard uses the local `leaderboard.db` database by default. The database file is ignored by Git.

When downloading from https://github.com/Sean-P321/SDET101_Final_Project, open the public file, and open index.html within file to run game locally.

## Deploy on Vercel

Import this GitHub repository into Vercel, set `main` as the production branch, and keep automatic Git deployments enabled. Vercel detects the Express entry point at `server.js`. [Vercel Express guide](https://vercel.com/docs/frameworks/backend/express)

Create or select a Turso database and configure `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the Vercel project environment. The server creates its leaderboard table on first use. [Turso setup](https://docs.turso.tech/sdk/ts/quickstart)

The public leaderboard stores a nickname and final deck only when a player opts in. Progress saves stay in the player’s browser. Game completion is reported by the browser.


Open https://sdet-101-final-project.vercel.app 