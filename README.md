# Cricket Maniac

A full-stack cricket club management app for 50+ members. Covers everything from member enrollment and IPL-style live auctions to match scoring, monthly dues, charity tracking, and club events.

---

## Features

- **Member Management** — Registration with admin approval flow, OTP verification, role-based access
- **IPL-Style Bidding Auction** — Live real-time auction via Socket.io for 3 internal teams
- **Match Scheduling & Live Scoring** — Schedule matches, track squads, update scores live
- **Monthly Dues & Payments** — Razorpay integration with mock mode for development
- **Tournaments** — External team registration, fixtures, sponsors
- **Club Events** — RSVP management and QR code check-in
- **Charity Tracking** — Causes, contributions, and trend reporting
- **Admin Reporting** — Dashboard, financial, member, match, and charity reports

---

## Tech Stack

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Backend  | Node.js, Express, PostgreSQL, Redis, Socket.io  |
| Mobile   | React Native (Expo)                             |
| Admin    | React (Create React App)                        |
| Auth     | JWT + bcrypt                                    |
| Payments | Razorpay (mock mode when keys absent)           |
| Notifications | Firebase FCM + Twilio SMS (stubs ready)   |

---

## Project Structure

```
CriketManiac/
├── backend/          # Node.js API server
│   ├── src/
│   │   ├── modules/  # auth, members, teams, bidding, matches, ...
│   │   └── shared/   # middleware, utils, config
│   └── database/
│       ├── migrations/   # 29 SQL migration files
│       └── seeds/        # Admin seed
├── mobile/           # React Native (Expo) app
└── admin/            # React web admin panel
```

### Backend Modules

`auth` · `members` · `teams` · `bidding` · `matches` · `tournaments` · `payments` · `charity` · `events` · `notifications`

---

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis
- Expo CLI (`npm install -g expo-cli`)

---

## Getting Started

### 1. Clone the repo

```bash
git clone <repo-url>
cd CriketManiac
```

### 2. Backend setup

```bash
cd backend
cp .env.example .env   # fill in your values
npm install
```

Run database migrations:

```bash
psql $DATABASE_URL -f database/migrations/001_create_members_table.sql
# ... run all migrations in order
```

Seed the admin user:

```bash
node database/seeds/001_admin_seed.js
```

Start the server:

```bash
npm run dev
```

Backend runs on `http://localhost:3000`.

### 3. Mobile setup

```bash
cd mobile
npm install
```

Create `mobile/.env`:

```env
# iOS Simulator
EXPO_PUBLIC_API_URL=http://localhost:3000

# Android Emulator
# EXPO_PUBLIC_API_URL=http://10.0.2.2:3000

# Physical device — use your Mac's LAN IP
# EXPO_PUBLIC_API_URL=http://<your-lan-ip>:3000
```

Start Expo:

```bash
npx expo start --clear
```

### 4. Admin panel setup

```bash
cd admin
npm install
npm start
```

Admin panel runs on `http://localhost:3001`.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3000) |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | Secret key for JWT signing |
| `JWT_EXPIRES_IN` | JWT expiry (e.g. `7d`) |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret |
| `TWILIO_ACCOUNT_SID` | Twilio account SID (optional) |
| `TWILIO_AUTH_TOKEN` | Twilio auth token (optional) |
| `TWILIO_PHONE_NUMBER` | Twilio sender number (optional) |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Firebase FCM key (optional) |
| `NODE_ENV` | `development` or `production` |

---

## API Reference

Base URL: `/api/v1/`

| Module | Prefix |
|--------|--------|
| Auth | `/api/v1/auth` |
| Members | `/api/v1/members` |
| Teams | `/api/v1/teams` |
| Bidding | `/api/v1/bidding` |
| Matches | `/api/v1/matches` |
| Tournaments | `/api/v1/tournaments` |
| Payments | `/api/v1/payments` |
| Charity | `/api/v1/charity` |
| Events | `/api/v1/events` |
| Notifications | `/api/v1/notifications` |
| Reports | `/api/v1/reports` |

### Reports endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/v1/reports/dashboard` | Full club overview |
| `GET /api/v1/reports/members` | Member report with dues/matches/charity |
| `GET /api/v1/reports/financial` | Monthly financial breakdown |
| `GET /api/v1/reports/matches` | Team stats, top batters/bowlers |
| `GET /api/v1/reports/charity` | Causes, contributors, trend |

A Postman collection is included at the root: `CricketManiac.postman_collection.json`

---

## User Roles

| Role | Description |
|------|-------------|
| `member` | Regular club member |
| `owner` | Team owner (also plays — dual role) |
| `admin` | Full control |
| `external_team` | Tournament registration only |

---

## Default Admin Credentials

Created by the seed script:

| Field | Value |
|-------|-------|
| Phone | `9999999999` |
| Password | `Admin@123` |

---

## Database

22 tables + 1 view across all modules. See `backend/database/migrations/` for the full schema.

---

## Payments — Mock Mode

When `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` are absent, the app runs in mock mode. Orders prefixed with `mock_order_` skip signature verification automatically.

---

## Sprints Completed

| Sprint | Deliverable |
|--------|-------------|
| 1 | Project scaffold (Node / Expo / React) |
| 2 | Auth + Member module (OTP, JWT, approval flow) |
| 3 | Teams + IPL bidding auction (Socket.io live) |
| 4 | Match scheduling + live scoring (Socket.io) |
| 5 | Payments + monthly dues (Razorpay + mock mode) |
| 6 | Tournaments + Events (fixtures, RSVP, QR check-in) |
| 7 | Charity module + Admin reporting |
