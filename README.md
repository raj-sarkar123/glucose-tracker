# Sweety — Blood Glucose Tracker

Sweety is a production-quality, full-stack blood glucose tracking web application built for diabetes patients. Users can securely register and sign in, log up to four blood glucose readings per day across predefined meal/time slots (`mg/dl`), manage historical readings, and view daily, month-to-date, and previous-month summary reports with interactive trend visualizations.

---

## Key Features

- **Secure Multi-User Authentication**: Registration and login powered by `bcrypt` password hashing, `JWT` signed tokens stored in `HttpOnly` cookies, and strict user data isolation across every query and endpoint.
- **Blood Glucose Reading Management (CRUD)**:
  - Record readings in `mg/dl` (whole integers from `40` to `600` inclusive).
  - Predefined time slots: `Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`.
  - Enforces a maximum of **4 readings per day** and **1 reading per slot per date** using both transactional business logic and PostgreSQL constraints.
  - Rejects future calendar dates based on the application timezone (`Asia/Kolkata`).
  - Filter readings by date and slot with pagination, modal create/edit workflows, and delete confirmation dialogs.
- **Comprehensive Reporting Module**:
  - **Daily Report**: Highest, lowest, average (rounded to 1 decimal place), total count, and slot-ordered readings for any selected date.
  - **Month-to-Date Report**: Inclusive statistics from the 1st of the selected month through the selected date, plus a chronological Recharts trend chart.
  - **Previous Monthly Report**: Full previous calendar month statistics (accurately handling January-to-December year transitions and leap-year February lengths) with a chronological Recharts trend chart.
  - **Empty States**: Clean `null` statistics and zero counts (`totalReadings: 0`) with user-friendly empty UI states—never `NaN` or misleading zeros.

---

## Technology Stack

### Frontend
- **React 18** + **Vite**
- **JavaScript (ES6+)**
- **Tailwind CSS v4**
- **React Router DOM**
- **Axios** (with `withCredentials: true` and 401 session interception)
- **React Context API** (`AuthContext`, `ToastContext`)
- **Lucide React** (icons)
- **Recharts** (chronological monthly glucose trend charts)

### Backend
- **Node.js** + **Express.js** (ES Modules)
- **Prisma ORM** + **PostgreSQL**
- **bcrypt** (password hashing)
- **jsonwebtoken** (JWT authentication via HttpOnly cookies)
- **Zod** (request validation)
- **Helmet** + **CORS** + **cookie-parser** + **dotenv**

### Testing
- **Jest** (ES Modules mode)
- **Supertest** (HTTP API integration testing)

---

## Architecture Overview

The repository is structured as a monorepo with cleanly separated `client` and `server` applications:

- **Routes** (`server/src/routes/`): Define API paths and attach authentication middleware.
- **Controllers** (`server/src/controllers/`): Parse HTTP inputs, call services, and emit standardized JSON responses.
- **Validators** (`server/src/validators/`): Enforce Zod schemas, date validity, glucose bounds, and exact user-facing error messages.
- **Services** (`server/src/services/`): Encapsulate business rules, row-locked transactions (`SELECT ... FOR UPDATE`), Prisma queries, and PostgreSQL aggregations.
- **Middleware** (`server/src/middleware/`): Handle JWT cookie verification and centralized error mapping (`400`, `401`, `404`, `409`, `500`).

---

## Project Directory Structure

```text
sweety/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # ConfirmationDialog, DateSelector, EmptyState, LoadingSpinner, StatCard, Toast
│   │   │   ├── dashboard/       # TodaySlotTracker
│   │   │   ├── layout/          # DashboardLayout, Navbar, Sidebar
│   │   │   ├── readings/        # ReadingCard, ReadingForm, ReadingTable
│   │   │   └── reports/         # GlucoseTrendChart, ReportSummary
│   │   ├── context/             # AuthContext, ToastContext
│   │   ├── hooks/               # useAuth, useToast
│   │   ├── pages/               # Login, Register, Dashboard, Readings, Reports
│   │   ├── routes/              # ProtectedRoute, PublicRoute
│   │   ├── services/            # api.js (Axios instance & API modules)
│   │   ├── utils/               # glucose.js (timezone-safe date & slot helpers)
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── prisma/
│   │   ├── migrations/          # SQL migration including CHECK, UNIQUE, INDEX, CASCADE constraints
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/              # env.js, prisma.js
│   │   ├── controllers/         # authController, readingController, reportController
│   │   ├── middleware/          # authMiddleware, errorMiddleware
│   │   ├── routes/              # authRoutes, readingRoutes, reportRoutes
│   │   ├── services/            # authService, readingService, reportService
│   │   ├── utils/               # date.js, errors.js, response.js, slots.js
│   │   ├── validators/          # authValidator, readingValidator, reportValidator
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── unit.dateAndValidation.test.js
│   │   └── integration.api.test.js
│   ├── jest.config.js
│   └── package.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** `>= 20.x` (tested with Node `v22.15.0`)
- **npm** `>= 10.x`
- **PostgreSQL** `>= 14.x`

---

## Installation & Database Setup

### 1. Install Dependencies

From the project root:

```bash
npm install
npm run install:all
```

### 2. Supabase / PostgreSQL Database Setup

Sweety is configured for **Supabase Managed PostgreSQL** (and also works with standard local PostgreSQL):

1. Create a project in [Supabase](https://supabase.com/).
2. Open **Project Settings → Database → Connection string** (or **Connect** button at the top):
   - Copy the **Transaction pooler** URI (port `6543`, with `?pgbouncer=true&sslmode=require`) for `DATABASE_URL`.
   - Copy the **Session pooler** or **Direct connection** URI (port `5432`, with `?sslmode=require`) for `DIRECT_URL` (required by Prisma migrations).
3. *(Optional for local PostgreSQL)*:
   ```sql
   CREATE DATABASE sweety;
   CREATE DATABASE sweety_test;
   ```

### 3. Environment Variable Configuration

Copy `.env.example` to `server/.env` so both Prisma CLI commands and the Express server load your database credentials automatically:

```bash
cp .env.example server/.env
```

Update the values in `server/.env`:

```env
# Supabase Transaction Pooler (App runtime queries)
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require"

# Supabase Session / Direct Connection (Prisma migrations)
DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres?sslmode=require"

# Isolated test database (for Jest / Supertest)
TEST_DATABASE_URL="postgresql://postgres.[TEST-PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require"
TEST_DIRECT_URL="postgresql://postgres.[TEST-PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres?sslmode=require"

PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

JWT_SECRET=replace_with_a_secure_random_secret_at_least_32_chars
JWT_EXPIRES_IN=1d
COOKIE_NAME=sweety_token
COOKIE_SECURE=false

APP_TIMEZONE=Asia/Kolkata
VITE_API_BASE_URL=/api/v1
```

> **Note**: In development, `client/vite.config.js` proxies `/api` requests to `http://localhost:5000`, so `VITE_API_BASE_URL=/api/v1` keeps frontend and backend same-origin for seamless `HttpOnly` cookie handling.
> Also, the initial SQL migration automatically revokes `anon` and `authenticated` PostgREST privileges on `users` and `readings` when running on Supabase so sensitive user data (`password_hash`) is never exposed via Supabase's public Data API.

### 4. Prisma Generation & Migrations

Generate the Prisma client and apply the SQL migrations to Supabase:

```bash
npm run prisma:generate
npm run prisma:migrate
```

For production or CI/test databases where you want to apply existing migrations directly:

```bash
npx prisma migrate deploy --schema server/prisma/schema.prisma
```

### 5. Seed Demo Data

Run the idempotent Prisma seed script:

```bash
npm run prisma:seed
```

---

## Running the Application

### Start Backend Server

```bash
npm run dev:server
```
Server runs on `http://localhost:5000`.

### Start Frontend Dev Server

```bash
npm run dev:client
```
Client runs on `http://localhost:5173`.

### Start Both Concurrently

```bash
npm run dev
```

### Production Build (Frontend)

```bash
npm run build
```

---

## Testing Instructions

Run the Jest + Supertest test suite from the root or `server/`:

```bash
# Run unit tests (date utilities & reading validators — no database required)
node --experimental-vm-modules server/node_modules/jest/bin/jest.js --config server/jest.config.js server/tests/unit.dateAndValidation.test.js

# Run full suite (requires PostgreSQL & migrated TEST_DATABASE_URL / DATABASE_URL)
npm test
```

> Before running `npm test`, ensure migrations are applied to your `TEST_DATABASE_URL` database:
> `DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/sweety_test" npx prisma migrate deploy --schema server/prisma/schema.prisma`

---

## Demo Credentials

After running `npm run prisma:seed`, you can sign in with:

- **Email**: `demo@sweety.com`
- **Password**: `Sweety@123`

---

## API Endpoint Documentation

All responses follow a consistent JSON envelope:

- **Success**: `{ "success": true, "message": "...", "data": { ... } }`
- **Error**: `{ "success": false, "message": "...", "errors": [ { "field": "...", "message": "..." } ] }`

### Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | API health check & active timezone |

### Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new patient account |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and set `HttpOnly` JWT cookie |
| `GET` | `/api/v1/auth/me` | Protected | Return currently authenticated user profile |
| `POST` | `/api/v1/auth/logout` | Public | Clear authentication cookie |

### Readings
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/readings` | Protected | Create a glucose reading |
| `GET` | `/api/v1/readings` | Protected | List user's readings (supports `date`, `startDate`, `endDate`, `slot`, `page`, `limit`) |
| `GET` | `/api/v1/readings/:id` | Protected | Get single reading owned by user (`404` otherwise) |
| `PUT` | `/api/v1/readings/:id` | Protected | Update reading date, slot, or value (revalidates all rules) |
| `DELETE` | `/api/v1/readings/:id` | Protected | Delete reading owned by user (`404` otherwise) |

### Reports
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/reports/daily?date=YYYY-MM-DD` | Protected | Daily stats + slot-ordered readings |
| `GET` | `/api/v1/reports/month-to-date?date=YYYY-MM-DD` | Protected | Month-to-date stats (1st of month through `date`) + readings |
| `GET` | `/api/v1/reports/monthly?date=YYYY-MM-DD` | Protected | Previous full calendar month stats + readings |

---

## Database Schema Explanation

### `users`
- `id`: `UUID` Primary Key (`gen_random_uuid()`)
- `name`: `VARCHAR(100)` `NOT NULL`
- `email`: `VARCHAR(255)` `NOT NULL UNIQUE` (normalized to lowercase & trimmed)
- `password_hash`: `VARCHAR(255)` `NOT NULL` (`bcrypt` hash)
- `created_at` / `updated_at`: `TIMESTAMPTZ`

### `readings`
- `id`: `UUID` Primary Key (`gen_random_uuid()`)
- `user_id`: `UUID` Foreign Key → `users(id)` `ON DELETE CASCADE`
- `reading_date`: `DATE` `NOT NULL` (calendar date without timezone drift)
- `slot`: `VARCHAR(30)` `NOT NULL`, `CHECK (slot IN ('morning', 'after_breakfast', 'after_lunch', 'after_dinner'))`
- `value`: `INTEGER` `NOT NULL`, `CHECK (value >= 40 AND value <= 600)`
- `UNIQUE (user_id, reading_date, slot)`
- `INDEX (user_id, reading_date)`
- `created_at` / `updated_at`: `TIMESTAMPTZ`

---

## Validation Rules

1. **Value Required**: Missing or empty value → `"Please enter a glucose value."` (`400`)
2. **Value Range & Integer Check**: Must be a whole integer between `40` and `600` mg/dl inclusive → `"Value must be between 40 and 600 mg/dl."` (`400`)
3. **Unique Slot Per Date**: Duplicate slot on same date for a user → `"You already have a(n) <Slot> reading for this date."` (`409`)
4. **Maximum Four Readings Per Day**: Attempting to add a 5th reading on the same date → `"You can add only 4 readings per day."` (`400`)
5. **Future Date Restriction**: Recording a date after today in `APP_TIMEZONE` (`Asia/Kolkata`) → `"Date cannot be in the future."` (`400`)

---

## Assumptions, Limitations & Future Improvements

### Assumptions
- **Business Timezone**: Dates are evaluated against `APP_TIMEZONE` (default `Asia/Kolkata`) so "today" and future-date checks are consistent regardless of server host timezone.
- **HttpOnly Cookie Auth**: Chosen as the primary authentication mechanism over `localStorage` bearer tokens to mitigate XSS token theft; `Bearer` header fallback is also supported by the auth middleware for automated API testing tools.

### Known Limitations
- Patient timezone is configured application-wide via `APP_TIMEZONE` rather than per-user profile settings.
- Readings are stored exclusively in `mg/dl` (conversion to/from `mmol/L` is not included).

### Future Improvements
- Per-user timezone preference and `mg/dl` ↔ `mmol/L` unit toggle.
- CSV / PDF export for sharing monthly reports with clinicians.
- Optional meal/medication notes per reading and target glucose threshold customization.

---

## Screenshots

![alt text](<Screenshot (1510).png>) ![alt text](<Screenshot (1509).png>) ![alt text](<Screenshot (1508).png>) ![alt text](<Screenshot (1507).png>) ![alt text](<Screenshot (1506).png>) ![alt text](<Screenshot (1505).png>) ![alt text](<Screenshot (1504).png>) ![alt text](<Screenshot (1503).png>)
