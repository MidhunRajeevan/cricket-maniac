# Cricket Maniac
## What this app does
Cricket club management app for 50+ members.
Features: member enrollment with admin approval,
3 internal teams with IPL-style live bidding auction,
match scheduling with live scoring, flexible team builder,
monthly dues with Razorpay payments, charity tracking,
club events with RSVP + QR check-in, tournament
management with external teams and sponsors,
and comprehensive admin reporting.

## Architecture
Modular Monolith — single Node.js app. Each feature
is a self-contained module with its own routes,
controller, service and model. Shared code lives
in /src/shared only.

## Tech Stack
- Backend: Node.js + Express + PostgreSQL + Redis + Socket.io
- Mobile: React Native (Expo) — folder: /mobile
- Admin: React web — folder: /admin
- Payments: Razorpay (mock mode when keys absent)
- Notifications: Firebase FCM + Twilio SMS (stubs ready)
- Auth: JWT + bcrypt

## Modules
auth, members, teams, bidding, matches,
tournaments, payments, charity, events, notifications

## Reporting
Admin reports at /api/v1/reports:
- /dashboard — full club overview
- /members — member report with dues/matches/charity
- /financial — monthly breakdown by type
- /matches — team stats, top batters/bowlers
- /charity — all causes, top contributors, trend

## User roles
- member → regular club member
- owner → team owner, also plays (dual role)
- admin → full control
- external_team → tournament registration only

## Database (22 tables + 1 view)
members, otps, refresh_tokens,
teams, team_members,
auctions, auction_players, bids,
matches, match_squads, match_availability, player_match_stats,
dues, payments (+ financial_summary view),
tournaments, tournament_teams, fixtures, sponsors,
events, event_rsvp,
charity_causes, charity_contributions

## Sprints completed
- Sprint 1: Project scaffold (Node/Expo/React)
- Sprint 2: Auth + Member module (OTP, JWT, approval flow)
- Sprint 3: Teams + IPL bidding auction (Socket.io live)
- Sprint 4: Match scheduling + live scoring (Socket.io)
- Sprint 5: Payments + monthly dues (Razorpay + mock mode)
- Sprint 6: Tournaments + Events (fixtures, RSVP, QR check-in)
- Sprint 7: Charity module + Admin reporting

## API base URL
All routes: /api/v1/

## Run commands
- Backend: cd backend && npm run dev
- Mobile: cd mobile && npx expo start
- Admin: cd admin && npm start

## Coding conventions
- Always use apiResponse utility for all API responses
- Validate all request inputs with Joi
- Use async/await — never callbacks
- Use winston logger — never console.log
- Every module: routes → controller → service → model
- Role middleware: requireRole(['admin', 'owner'])
- Razorpay mock mode: orders starting with mock_order_ skip signature verification
