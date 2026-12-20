# TripTally

A full-stack web application for tracking shared trip expenses, calculating balances, and determining minimum-transfer settlements. Built with user authentication and privacy — each user only sees trips they created or were added to.

**Live Demo:** [the-arunachal-trip-expense-splitter.vercel.app](https://the-arunachal-trip-expense-splitter.vercel.app/)

## Features

### Authentication & Privacy
- **User Registration & Login** — Secure authentication with bcrypt password hashing (12 salt rounds) and JWT tokens (7-day expiry)
- **Unique Usernames** — Each user registers with a unique full name (case-insensitive), which serves as their identity across trips
- **Trip Privacy** — Users only see trips they created or were added to as participants. No public trip listing.
- **Auto-Linking** — When a participant is added by name, the system automatically links them to a registered user with that name. When a new user registers, any existing unlinked participants with their name are automatically linked.
- **Login-First Flow** — Unauthenticated visitors are redirected to the login page. All trip data is behind authentication.

### Expense Management
- **Trip Management** — Create, view, update, and delete trips with destinations
- **Participant Tracking** — Add and remove friends from each trip. Adding a participant by name auto-links them if they have an account.
- **Flexible Expense Splitting**
  - **Equal Split** — Divide evenly among all participants with remainder paise distributed fairly
  - **Subset Split** — Split among selected participants only
  - **Itemized Split** — Restaurant bills with per-item assignment and proportional GST/tax calculation
- **Coupon / Cashback** — Apply coupon codes with cashback amounts that reduce effective expense totals and recalculate all shares proportionally

### Financial Dashboard
- **Balance Dashboard** — Real-time summary showing who paid what, who owes whom, and net balances
- **Data Visualizations** — Recharts-powered bar chart (Paid vs Actual Share) and donut chart (Expense Breakdown)
- **Minimum-Transfer Settlement** — Greedy algorithm to minimize the number of payments needed to settle up
- **Settlement Tracking** — Record partial and full payments with overpayment prevention
- **UPI Payment Links** — Generate UPI deep links to pay the exact settlement amount

### Technical Highlights
- **Integer Arithmetic** — All monetary values stored in paise (1 rupee = 100 paise) to avoid floating-point errors
- **Dark Mode** — Toggle between light and dark themes with localStorage persistence
- **CSV Export** — Download trip expenses and balances as a CSV file
- **Serverless-Ready** — Advisory locking (`pg_advisory_xact_lock`) for safe concurrent table creation on Vercel cold starts
- **Responsive Design** — Mobile-first layout with bottom navigation on small screens

## Tech Stack

| Layer          | Technology                                |
|----------------|-------------------------------------------|
| Frontend       | React 19, Vite 8, React Router 7         |
| Icons          | Lucide React                              |
| Charts         | Recharts 3                                |
| Backend        | Node.js, Express 5                        |
| Database       | PostgreSQL 16+                            |
| Authentication | bcrypt (password hashing), jsonwebtoken (JWT) |
| Testing        | Vitest 5, Supertest 7                     |
| Styling        | Vanilla CSS (custom properties, dark mode)|
| Deployment     | Vercel (Services) + Neon (PostgreSQL)     |

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── config/          # Database connection & table initialization
│   │   ├── controllers/     # Route handlers (trip, expense, balance, settlement, auth, invite)
│   │   ├── middleware/       # Auth (JWT verification), authorization (trip membership), error handler
│   │   ├── routes/           # Express route definitions
│   │   ├── services/         # Business logic (expense splitting, settlements, balances, auth, invites)
│   │   ├── utils/            # Paise arithmetic utilities
│   │   ├── app.js            # Express app setup
│   │   └── server.js         # Server entry point
│   └── tests/                # Vitest test suites
├── frontend/
│   ├── src/
│   │   ├── components/       # React components (forms, dashboard, charts, panels, Layout)
│   │   ├── context/          # AuthContext (login state, token management)
│   │   ├── hooks/            # Custom hooks (useTheme)
│   │   ├── pages/            # Page components (HomePage, TripPage, AuthPage, NotFoundPage)
│   │   ├── services/         # API client with JWT token injection
│   │   ├── styles/           # Global CSS (purple fintech theme)
│   │   ├── utils/            # Formatting helpers
│   │   ├── App.jsx           # Router setup with ProtectedRoute
│   │   └── main.jsx          # Entry point
│   ├── index.html
│   └── vercel.json           # SPA fallback
├── vercel.json               # Vercel Services config (single-project deploy)
└── .env.example              # Environment variable template
```

## How It Works

### Authentication Flow

1. **Registration** — User provides a unique name, email, and password (minimum 6 characters). The password is hashed using bcrypt with 12 salt rounds and stored in PostgreSQL. A JWT token valid for 7 days is generated and returned to the client. During registration, the system also checks if any existing trip participants (added by name in other users' trips) match the new user's name and automatically links them — so the new user immediately sees trips they were already added to.

2. **Login** — The email is looked up in the database. If found, the provided password is compared against the stored bcrypt hash. On success, a JWT containing the user's ID, email, and name is returned. The frontend stores this token in `localStorage` and attaches it as a `Bearer` token in the `Authorization` header on every API request.

3. **Route Protection** — On the frontend, a `ProtectedRoute` wrapper component checks authentication state. If no valid token exists, the user is redirected to `/auth` (login page). On the backend, two middleware functions handle authentication:
   - `optionalAuth` — Decodes the JWT if present but doesn't reject requests without one (used for backward compatibility)
   - `authenticateToken` — Requires a valid JWT and returns 401 if missing, invalid, or expired

### Trip Privacy Model

The privacy model ensures strict data isolation between users:

- The `user_participants` table is the bridge between user accounts and trip participants. A user can only see a trip if at least one participant in that trip is linked to their user ID in this table.
- **Creating a trip** — The logged-in user is automatically added as a participant and linked via `user_participants`. The trip immediately appears in their list.
- **Adding participants** — When you add a participant by name (e.g., "Priya"), the system queries the `users` table for a registered user with that name (case-insensitive match). If found, it creates a `user_participants` entry linking that user to the new participant. That user will then see the trip in their trip list when they log in.
- **New user registration** — When someone registers with a name that matches existing unlinked participants across any trips, those participants are automatically linked to the new account. This handles the case where a trip creator adds friends by name before those friends have registered.
- **Trip list query** — The `getAllTrips(userId)` function joins `trips → participants → user_participants` and filters by the logged-in user's ID, returning only trips they're linked to.
- **Trip access check** — The `requireTripMembership` middleware performs the same join check before allowing access to any trip-specific endpoint. Non-members receive a 403 error.

### Expense Calculation Logic

All money is stored as **integer paise** (1 rupee = 100 paise) to eliminate floating-point rounding errors that plague financial calculations.

**Equal Split:** The total amount in paise is divided by the number of participants using integer division. The remainder (e.g., 1000 paise ÷ 3 = 333 each with 1 remainder) is distributed one paise at a time to participants in order, ensuring every paise is accounted for and the shares sum exactly to the total.

**Subset Split:** Identical to equal split, but only among the selected subset of participants. Unselected participants owe nothing for this expense.

**Itemized Split:** Each menu item has a base price and a tax rate. The tax is calculated per item:
```
tax_amount_paise = round(base_amount_paise × tax_rate / 100)
final_amount_paise = base_amount_paise + tax_amount_paise
```
Each item is assigned to specific participants. Their share is `round(item_final_amount / number_of_sharers)`. The total expense is the sum of all items' final amounts.

**Coupons & Cashback:** An expense can carry a coupon code and cashback amount (in paise). The cashback is subtracted from the total to calculate the effective amount. All share calculations use this effective amount, so the discount benefits all sharers proportionally.

### Balance Calculation

For each participant in a trip, the system computes:
- **Total Paid** — Sum of `total_amount_paise` across all expenses where they are the payer
- **Total Owed** — Sum of their `share_amount_paise` across all expense shares
- **Net Balance** = Total Paid − Total Owed

A **positive** balance means the person overpaid relative to their share — others owe them money. A **negative** balance means they underpaid — they owe money to others.

### Minimum-Transfer Settlement Algorithm

Given N participants with varying balances, a naive approach could require up to N×(N-1) transfers. The greedy algorithm minimizes this:

1. Separate participants into **creditors** (positive balance, are owed money) and **debtors** (negative balance, owe money).
2. Sort creditors descending by amount owed to them, debtors descending by amount they owe.
3. Match the largest debtor with the largest creditor.
4. The transfer amount is `min(|debt|, credit)`.
5. After each transfer, one or both parties are fully settled. Remove settled parties and repeat.
6. This produces **at most N-1 transfers** instead of potentially N² transfers.

### Settlement Tracking

Each suggested transfer becomes a settlement record with status tracking:
- **Pending** — No payments recorded yet
- **Partial** — Some payment made, but balance remains
- **Paid** — Total payments equal or exceed the settlement amount; a `paid_at` timestamp is recorded

Each payment is tracked with amount, date, and optional note. The system prevents overpayment by validating against the remaining balance. Fully settled records move out of the active settlement view.

## Prerequisites

- **Node.js** 18+ (recommended: 20 LTS or later)
- **PostgreSQL** 14+ (recommended: 16)
- **npm** 9+

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/manasa2305/The-Arunachal-Trip-Expense-Splitter.git
cd The-Arunachal-Trip-Expense-Splitter
```

### 2. Set Up PostgreSQL

Create the database and user:

```sql
CREATE DATABASE triptally;
CREATE USER appuser WITH PASSWORD 'your_password_here';
GRANT ALL PRIVILEGES ON DATABASE triptally TO appuser;
\c triptally
GRANT ALL ON SCHEMA public TO appuser;
```

### 3. Configure Environment Variables

```bash
cp .env.example backend/.env
```

Edit `backend/.env`:

```
DATABASE_URL=postgresql://appuser:your_password_here@localhost:5432/triptally
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
JWT_SECRET=your_random_secret_key_here
```

Generate a secure JWT_SECRET:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 4. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 5. Start the Application

**Terminal 1 — Backend (port 5000):**

```bash
cd backend
npm start
```

The backend automatically creates all 11 database tables on first startup using advisory locking for safe concurrent initialization.

**Terminal 2 — Frontend (port 5173):**

```bash
cd frontend
npm run dev
```

### 6. Open in Browser

Navigate to [http://localhost:5173](http://localhost:5173)

You'll see the login page. Register a new account to get started, then create your first trip.

## API Reference

Base URL: `http://localhost:5000/api`

### Health Check

| Method | Endpoint  | Description          |
|--------|-----------|----------------------|
| GET    | `/health` | Server health status |

### Authentication

| Method | Endpoint         | Auth     | Description              |
|--------|------------------|----------|--------------------------|
| POST   | `/auth/register` | None     | Register a new account   |
| POST   | `/auth/login`    | None     | Login and receive JWT    |
| GET    | `/auth/profile`  | Required | Get current user profile |
| PUT    | `/auth/password` | Required | Change password          |

### Trips

| Method | Endpoint              | Auth     | Description                  |
|--------|-----------------------|----------|------------------------------|
| GET    | `/trips`              | Required | List user's trips            |
| POST   | `/trips`              | Required | Create a trip (auto-links creator) |
| GET    | `/trips/:tripId`      | Required | Get trip details (members only) |
| PUT    | `/trips/:tripId`      | Required | Update trip (members only)   |
| DELETE | `/trips/:tripId`      | Required | Delete trip (members only)   |

### Participants

| Method | Endpoint                          | Auth     | Description                        |
|--------|-----------------------------------|----------|------------------------------------|
| GET    | `/trips/:tripId/participants`     | Required | List trip participants             |
| POST   | `/trips/:tripId/participants`     | Required | Add a participant (auto-links user)|
| DELETE | `/trips/:tripId/participants/:id` | Required | Remove a participant               |

### Expenses

| Method | Endpoint                        | Auth     | Description          |
|--------|---------------------------------|----------|----------------------|
| GET    | `/trips/:tripId/expenses`       | Required | List trip expenses   |
| GET    | `/trips/:tripId/expenses/:id`   | Required | Get expense details  |
| POST   | `/trips/:tripId/expenses`       | Required | Add an expense       |
| PUT    | `/trips/:tripId/expenses/:id`   | Required | Update an expense    |
| DELETE | `/trips/:tripId/expenses/:id`   | Required | Delete an expense    |

### Balances

| Method | Endpoint                  | Auth     | Description                         |
|--------|---------------------------|----------|-------------------------------------|
| GET    | `/trips/:tripId/balances` | Required | Get per-participant balance summary |

### Settlements

| Method | Endpoint                                      | Auth     | Description                       |
|--------|-----------------------------------------------|----------|-----------------------------------|
| GET    | `/settlements/:tripId`                        | Required | List settlements for a trip       |
| GET    | `/settlements/:tripId/suggestions`            | Required | Get minimum-transfer suggestions  |
| POST   | `/settlements/:tripId`                        | Required | Record a new settlement           |
| POST   | `/settlements/:tripId/payments/:settlementId` | Required | Record a partial/full payment     |

### Membership / Invites

| Method | Endpoint                               | Auth     | Description                        |
|--------|----------------------------------------|----------|------------------------------------|
| GET    | `/membership/my-trips`                 | Required | List trips linked to user          |
| POST   | `/membership/redeem`                   | Required | Redeem an invite code              |
| POST   | `/membership/trips/:tripId/invite/:participantId` | Required | Generate invite for participant |
| POST   | `/membership/trips/:tripId/invite-all` | Required | Generate invites for all           |
| GET    | `/membership/trips/:tripId/invites`    | Required | List invites for a trip            |
| GET    | `/membership/trips/:tripId/linked`     | Required | List linked participants           |
| DELETE | `/membership/invites/:inviteId`        | Required | Revoke an invite                   |

## Database Schema

11 tables with referential integrity, check constraints, and unique indexes:

- **users** — User accounts (email unique, full_name unique case-insensitive, bcrypt password hash)
- **user_participants** — Links user accounts to trip participants (the bridge that controls trip visibility)
- **trip_invites** — Invite codes for linking participants to user accounts (32-char hex, single-use)
- **trips** — Trip metadata (name, destination)
- **participants** — People in each trip (unique name per trip)
- **expenses** — Expense records with split type (equal/subset/itemized), coupon, and cashback
- **expense_shares** — Computed per-participant share amounts in paise
- **expense_items** — Individual items in itemized expenses with base amount and tax rate
- **item_participants** — Which participants share each item and their share amount
- **settlements** — Settlement records with status (pending/partial/paid) and payment tracking
- **settlement_payments** — Individual payment records against settlements

All monetary values are stored as integers in paise (1 rupee = 100 paise) to avoid floating-point rounding errors.

## Deployment on Vercel + Neon

The root `vercel.json` uses Vercel Services to deploy both frontend and backend as one project on one domain:

- `/api/*` routes to the Express backend (runs as a Vercel Function)
- All other paths serve the Vite frontend with SPA fallback

### Steps

1. Import the repository on [vercel.com/new](https://vercel.com/new)
2. Set **Root Directory** as `./` and **Framework Preset** to **Services**
3. Deploy the project
4. Connect a Neon PostgreSQL database under **Storage → Create Database → Neon**
5. Add the `JWT_SECRET` environment variable under **Settings → Environment Variables**
6. **Redeploy** the project (environment variables only apply to new deployments)

### Environment Variables

| Variable       | Required     | Default                 | Description                                              |
|----------------|--------------|-------------------------|----------------------------------------------------------|
| `DATABASE_URL` | Yes          | —                       | PostgreSQL connection string                             |
| `JWT_SECRET`   | Yes          | —                       | Secret key for signing JWT tokens                        |
| `PORT`         | No           | `5000`                  | Backend server port                                      |
| `NODE_ENV`     | No           | `development`           | Environment mode                                         |
| `FRONTEND_URL` | No           | `http://localhost:5173`  | Allowed CORS origin(s), comma-separated                  |
| `VITE_API_URL` | No (frontend)| `/api`                  | Backend API base URL (leave unset when sharing an origin)|

### Troubleshooting

| Symptom | Fix |
|---------|-----|
| "DATABASE_URL is not set" | No database connected, or connected after last deploy. Connect Neon and redeploy. |
| "JWT_SECRET environment variable is not set" | Add JWT_SECRET in Vercel Settings → Environment Variables and redeploy. |
| Login/Register returns 500 | JWT_SECRET is likely missing. Add it and redeploy. |
| "You are not a member of this trip" | You're trying to access a trip you weren't added to. The trip creator or a member must add you by name. |
| "This username is already taken" | Another account exists with that name. Choose a different name. |

## Running Tests

```bash
cd backend
npm test
```

## License

ISC
