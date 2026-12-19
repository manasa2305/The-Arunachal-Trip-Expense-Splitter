# TripTally

A full-stack web application for tracking shared trip expenses, calculating balances, and determining minimum-transfer settlements. Built for the CodeChef VIT Chennai Web Development Recruitment Task.

## Features

- **Trip Management** — Create, view, update, and delete trips with destinations
- **Participant Tracking** — Add and remove friends from each trip
- **Flexible Expense Splitting**
  - **Equal Split** — Divide evenly among all participants
  - **Subset Split** — Split among selected participants only
  - **Itemized Split** — Restaurant bills with per-item assignment and proportional GST/tax calculation
- **Balance Dashboard** — Real-time summary showing who paid what, who owes whom, and net balances
- **Data Visualizations** — Recharts-powered bar chart (Paid vs Actual Share) and donut chart (Expense Breakdown)
- **Minimum-Transfer Settlement** — Greedy algorithm to minimize the number of payments needed to settle up
- **Settlement Tracking** — Record partial and full payments with overpayment prevention
- **UPI Payment Links** — Generate UPI deep links to pay the exact settlement amount
- **Coupon / Cashback** — Apply coupon codes with cashback amounts that reduce effective expense totals and recalculate all shares proportionally
- **Integer Arithmetic** — All monetary values stored in paise (1 rupee = 100 paise) to avoid floating-point errors
- **Dark Mode** — Toggle between light and dark themes with localStorage persistence
- **CSV Export** — Download trip expenses and balances as a CSV file
- **Sample Data Seeding** — One-click demo with the PDF worked example (4 friends, 3 expenses, 3 settlements)
- **Automated Tests** — 70 tests covering financial utilities, cashback calculations, settlement algorithm, and full API integration

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 19, Vite 8, React Router 7   |
| Icons     | Lucide React                        |
| Charts    | Recharts 3                          |
| Backend   | Node.js, Express 5                  |
| Database  | PostgreSQL 16+                      |
| Testing   | Vitest 5, Supertest 7               |
| Styling   | Vanilla CSS (custom properties, dark mode) |

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── config/          # Database connection & table initialization
│   │   ├── controllers/     # Route handlers (trip, expense, balance, settlement, seed)
│   │   ├── middleware/       # Error handler, request validation
│   │   ├── routes/           # Express route definitions
│   │   ├── services/         # Business logic (expense splitting, settlements, balances)
│   │   ├── utils/            # Paise arithmetic utilities
│   │   ├── app.js            # Express app setup
│   │   └── server.js         # Server entry point
│   └── tests/                # Vitest test suites
├── frontend/
│   ├── src/
│   │   ├── components/       # React components (forms, dashboard, charts, panels)
│   │   ├── pages/            # Page-level components (HomePage, TripPage)
│   │   ├── services/         # API client (Fetch wrapper)
│   │   ├── styles/           # Global CSS
│   │   ├── utils/            # Formatting helpers
│   │   ├── App.jsx           # Router setup
│   │   └── main.jsx          # Entry point
│   ├── index.html
│   └── vercel.json           # SPA fallback (two-project Vercel setup)
├── database/
│   ├── schema.sql            # Full database schema (8 tables)
│   └── seed.sql              # Sample seed data
├── vercel.json               # Vercel Services config (single-project deploy)
└── .env.example              # Environment variable template
```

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

Edit `backend/.env` with your database credentials:

```
DATABASE_URL=postgresql://appuser:your_password_here@localhost:5432/triptally
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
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

The backend automatically creates all database tables on first startup.

**Terminal 2 — Frontend (port 5173):**

```bash
cd frontend
npm run dev
```

### 6. Open in Browser

Navigate to [http://localhost:5173](http://localhost:5173)

### 7. Load Sample Data (Optional)

Click the "Load Sample Trip" button on the homepage, or call the API directly:

```bash
curl -X POST http://localhost:5000/api/trips/seed-sample
```

This creates the PDF worked example: 4 friends (Aarav, Bhavya, Charan, Diya) with 3 expenses totaling Rs 2,410.00.

## API Reference

Base URL: `http://localhost:5000/api`

### Health Check

| Method | Endpoint      | Description          |
|--------|---------------|----------------------|
| GET    | `/health`     | Server health status |

### Trips

| Method | Endpoint              | Description                |
|--------|-----------------------|----------------------------|
| GET    | `/trips`              | List all trips             |
| POST   | `/trips`              | Create a new trip          |
| GET    | `/trips/:tripId`      | Get trip details           |
| PUT    | `/trips/:tripId`      | Update trip name/destination |
| DELETE | `/trips/:tripId`      | Delete a trip and all data |
| POST   | `/trips/seed-sample`  | Seed the PDF worked example |

### Participants

| Method | Endpoint                                 | Description            |
|--------|------------------------------------------|------------------------|
| GET    | `/trips/:tripId/participants`            | List trip participants |
| POST   | `/trips/:tripId/participants`            | Add a participant      |
| DELETE | `/trips/:tripId/participants/:id`        | Remove a participant   |

### Expenses

| Method | Endpoint                                | Description            |
|--------|-----------------------------------------|------------------------|
| GET    | `/trips/:tripId/expenses`               | List trip expenses     |
| GET    | `/trips/:tripId/expenses/:id`           | Get expense details    |
| POST   | `/trips/:tripId/expenses`               | Add an expense         |
| PUT    | `/trips/:tripId/expenses/:id`           | Update an expense      |
| DELETE | `/trips/:tripId/expenses/:id`           | Delete an expense      |

### Balances

| Method | Endpoint                        | Description                       |
|--------|---------------------------------|-----------------------------------|
| GET    | `/trips/:tripId/balances`       | Get per-participant balance summary |

### Settlements

| Method | Endpoint                                      | Description                     |
|--------|-----------------------------------------------|---------------------------------|
| GET    | `/settlements/:tripId`                        | List settlements for a trip     |
| GET    | `/settlements/:tripId/suggestions`            | Get minimum-transfer suggestions |
| POST   | `/settlements/:tripId`                        | Record a new settlement         |
| POST   | `/settlements/:tripId/payments/:settlementId` | Record a partial/full payment   |

### Example: Add an Equal-Split Expense

```bash
curl -X POST http://localhost:5000/api/trips/1/expenses \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Sumo Cab",
    "payer_id": 2,
    "total_amount": 900,
    "split_type": "equal"
  }'
```

### Example: Add an Itemized Expense

```bash
curl -X POST http://localhost:5000/api/trips/1/expenses \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Restaurant Bill",
    "payer_id": 3,
    "total_amount": 1110,
    "split_type": "itemized",
    "items": [
      {
        "item_name": "Thukpa",
        "base_amount": 600,
        "tax_rate": 5,
        "participant_ids": [1, 2]
      },
      {
        "item_name": "Special Platter",
        "base_amount": 400,
        "tax_rate": 18,
        "participant_ids": [3, 4]
      },
      {
        "item_name": "Bottled Water",
        "base_amount": 8,
        "tax_rate": 0,
        "participant_ids": [1, 2, 3, 4]
      }
    ]
  }'
```

## Running Tests

```bash
cd backend
npm test
```

This runs 70 tests across 4 test suites:

| Test File                        | Tests | Coverage                                      |
|----------------------------------|-------|-----------------------------------------------|
| `paise.test.js`                  | 22    | Financial utilities (conversion, splitting, tax) |
| `cashback.test.js`               | 10    | Cashback calculations (equal, subset, itemized, edge cases) |
| `settlement-algorithm.test.js`   | 7     | Minimum-transfer greedy algorithm              |
| `api.test.js`                    | 31    | Full REST API integration (CRUD, balances, settlements) |

## Database Schema

8 tables with referential integrity and check constraints:

- **trips** — Trip metadata (name, destination)
- **participants** — People in each trip (unique per trip)
- **expenses** — Expense records with split type (equal/subset/itemized)
- **expense_shares** — Computed per-participant share amounts
- **expense_items** — Individual items in itemized expenses
- **item_participants** — Which participants share each item
- **settlements** — Settlement records (pending/partial/paid)
- **settlement_payments** — Payment history with overpayment prevention

All monetary values are stored as integers in paise (1 rupee = 100 paise) to avoid floating-point rounding errors.

## The PDF Worked Example

The seed data recreates the exact scenario from the assignment PDF:

**4 Friends:** Aarav, Bhavya, Charan, Diya

| Expense                   | Paid By | Amount    | Split Type |
|---------------------------|---------|-----------|------------|
| Shared Sumo Cab           | Bhavya  | Rs 900.00  | Subset     |
| Tawang Roadside Momos     | Aarav   | Rs 400.00  | Equal      |
| Bomdila Restaurant        | Charan  | Rs 1,110.00 | Itemized   |

**Total Trip Cost:** Rs 2,410.00

**Minimum Settlements (3 transfers):**
- Diya pays Charan Rs 498.00
- Diya pays Bhavya Rs 288.00
- Diya pays Aarav Rs 88.00

## Deployment

### Option A: Deploy on Render (Recommended for Free Tier)

#### Backend (Web Service)

1. Push your code to GitHub
2. Go to [render.com](https://render.com) and create a **New Web Service**
3. Connect your GitHub repository
4. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment Variables:**
     - `DATABASE_URL` — Your PostgreSQL connection string
     - `PORT` — `5000`
     - `NODE_ENV` — `production`
     - `FRONTEND_URL` — Your frontend URL (for CORS)

#### Database (PostgreSQL)

1. On Render, create a **New PostgreSQL** instance
2. Copy the **Internal Database URL** into the backend's `DATABASE_URL` environment variable
3. Tables are created automatically on first server start

#### Frontend (Static Site)

1. On Render, create a **New Static Site**
2. Connect the same repository
3. Configure:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
4. Add a **Rewrite Rule:** `/*` to `/index.html` (for client-side routing)
5. Set the environment variable `VITE_API_URL` to your backend URL followed by `/api` (e.g. `https://your-backend.onrender.com/api`)

### Option B: Deploy on Vercel + Neon (single project)

The root `vercel.json` uses [Vercel Services](https://vercel.com/docs/services) (beta) to deploy both apps as **one** Vercel project on one domain:

- `/api/*` goes to the Express backend, which runs as a single Vercel Function.
- Every other path goes to the Vite frontend, with a fallback to `index.html` so routes like `/trip/1` work on refresh.

Because the frontend and API share an origin, there is no CORS setup and no `VITE_API_URL` to set.

> **Note:** Tables are created automatically on the first API request after the database is connected (on Vercel, `server.js` doesn't run, so the backend does this on first use). There is no SQL to run by hand.

#### 1. Import the project

1. On [vercel.com/new](https://vercel.com/new), import this repository.
2. Leave **Root Directory** as `./` and set **Application Preset** to **Services**. Vercel reads the service definitions from `vercel.json`.
3. Deploy. No environment variables are needed for the first deployment: `https://<project>.vercel.app/api/health` should return `{"status":"ok"}` and the site should load. Data appears once the database is connected.

#### 2. Connect the database (Neon)

1. In the project, open **Storage → Create Database → Neon** and connect it to all environments. This adds a pooled `DATABASE_URL`, which the backend already reads.
2. **Redeploy** the project. Environment variables only apply to new deployments.
3. Open the site. The first request creates the tables, so the trip list loads (empty). Click **Load Sample Trip**, open the trip and refresh the page.

Keep `sslmode=require` in the connection string: `pg` then verifies the database's TLS certificate, which Neon's certificates pass. Providers whose certificates aren't publicly trusted (such as Supabase's pooler) fail this check with `self-signed certificate in certificate chain`.

#### Alternative: two separate Vercel projects

Use this if you want to deploy or roll back the frontend and backend independently.

1. **Backend:** import the repository with **Root Directory** `backend` (preset **Express**). Connect Neon and redeploy as above.
2. **Frontend:** import it again with **Root Directory** `frontend` (preset **Vite**) and set `VITE_API_URL=https://<backend-project>.vercel.app/api`. Vite inlines this value at build time, so redeploy after changing it. `frontend/vercel.json` provides the `index.html` fallback.
3. **CORS:** in the backend project, set `FRONTEND_URL=https://<frontend-project>.vercel.app` (several origins can be comma-separated) and redeploy.

Use each project's **production** domain (Settings → Domains). Per-deployment preview URLs are usually behind Vercel Authentication and are not in the CORS allowlist.

#### Troubleshooting

| Symptom | Fix |
|---------|-----|
| "The API at /api returned text/html instead of JSON" | The backend isn't deployed: `/api` is being served by the frontend. Under Settings → Build and Deployment, clear **Root Directory** (use `./`) and set **Framework Preset** to **Services**, then redeploy. |
| Every path returns 404 | Same cause: the project's preset isn't **Services**. |
| "DATABASE_URL is not set" | No database is connected, or it was connected after the last deployment. Connect Neon under Storage and redeploy. |
| `self-signed certificate in certificate chain` | The database provider's certificate isn't publicly trusted. Use Neon, or supply the provider's CA certificate. |
| Two-project setup: CORS error, or calls go to the wrong host | `VITE_API_URL` (frontend) or `FRONTEND_URL` (backend) is missing or doesn't match exactly. Fix it and redeploy that project. |

### Option C: Deploy with Docker

Create a `docker-compose.yml` at the project root:

```yaml
version: '3.8'

services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: triptally
      POSTGRES_USER: appuser
      POSTGRES_PASSWORD: your_password_here
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./database/schema.sql:/docker-entrypoint-initdb.d/schema.sql
    ports:
      - "5432:5432"

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://appuser:your_password_here@db:5432/triptally
      PORT: 5000
      NODE_ENV: production
      FRONTEND_URL: http://localhost:5173
    ports:
      - "5000:5000"
    depends_on:
      - db

  frontend:
    build: ./frontend
    ports:
      - "5173:80"
    depends_on:
      - backend

volumes:
  pgdata:
```

Then run:

```bash
docker-compose up --build
```

### Environment Variables Reference

| Variable       | Required | Default                   | Description                        |
|----------------|----------|---------------------------|------------------------------------|
| `DATABASE_URL` | Yes      | —                         | PostgreSQL connection string       |
| `PORT`         | No       | `5000`                    | Backend server port                |
| `NODE_ENV`     | No       | `development`             | Environment mode                   |
| `FRONTEND_URL` | No       | `http://localhost:5173`   | Allowed CORS origin(s), comma-separated |
| `VITE_API_URL` | No (frontend) | `/api` | Backend API base URL, read by the frontend at build time. Leave unset when the frontend and API share an origin (local dev via the Vite proxy, or a single Vercel project) |

## License

ISC
