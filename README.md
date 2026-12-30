# ServeEase — Local Service Booking Platform

## Quick Links
- **Full-Stack App (Latest):** `main` branch (`client/` + `server/`)
- **Frontend-Only Version:** [View `frontend-only` branch](https://github.com/prnv1806/ServeEase/tree/frontend-only)

**Discover • Book • Track • Review**

ServeEase is a full-stack local home-service booking platform connecting customers with verified local professionals (**Electricians**, **Plumbers**, **Cleaners**, and **Appliance Technicians**). It enforces fixed time slots, PostgreSQL concurrency-safe booking acceptance, a strict booking state machine with timestamped history, in-app notifications, single-review-per-booking integrity, and role-based dashboards for Customers, Providers, and Admins.

---

## Tech Stack

- **Frontend:** React 18 (Vite), Tailwind CSS v3, React Router v6, Axios, Lucide React
- **Backend:** Node.js, Express.js, Zod, Helmet, CORS, `bcryptjs`, `jsonwebtoken`
- **Database & ORM:** PostgreSQL + Prisma ORM (with `SELECT ... FOR UPDATE` row locking and a partial unique index `unique_active_slot_booking`)
- **Testing:** Vitest + Supertest

---

## Architecture & Entity-Relationship Diagrams

### System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend SPA (React + Vite + Tailwind CSS)"]
        CUI["Customer Dashboard (Discovery, Booking, Reviews)"]
        PUI["Provider Dashboard (Services, Slots, Requests)"]
        AUI["Admin Dashboard (Approvals, Categories, Complaints)"]
    end

    subgraph Server["Backend API Server (Node.js + Express.js)"]
        AUTH["Auth & RBAC Middleware (JWT + Ownership Checks)"]
        VAL["Zod Validation Layer"]
        CTRL["Domain Controllers & Services (Discovery, Bookings, Reviews, Admin)"]
        NOTIF["In-App Notification Service"]
    end

    subgraph Data["Data Layer (PostgreSQL + Prisma ORM)"]
        DB[("PostgreSQL Database (ACID Transactions, Row Locks, Partial Unique Index)")]
    end

    CUI --> AUTH
    PUI --> AUTH
    AUI --> AUTH
    AUTH --> VAL
    VAL --> CTRL
    CTRL --> NOTIF
    CTRL --> DB
    NOTIF --> DB
```

### Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| PROVIDER_PROFILES : "has profile"
    USERS ||--o{ BOOKINGS : "places as customer"
    USERS ||--o{ REVIEWS : "writes"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ COMPLAINTS : "files"
    USERS ||--o{ BOOKING_STATUS_HISTORY : "triggers change"

    CATEGORIES ||--o{ SERVICES : "groups"
    PROVIDER_PROFILES ||--o{ SERVICES : "offers"
    PROVIDER_PROFILES ||--o{ AVAILABILITY_SLOTS : "publishes"
    PROVIDER_PROFILES ||--o{ BOOKINGS : "assigned to"
    PROVIDER_PROFILES ||--o{ REVIEWS : "receives"

    SERVICES ||--o{ BOOKINGS : "booked in"
    AVAILABILITY_SLOTS ||--o{ BOOKINGS : "scheduled for"

    BOOKINGS ||--o{ BOOKING_STATUS_HISTORY : "tracks"
    BOOKINGS ||--o| REVIEWS : "has at most one"
    BOOKINGS ||--o{ COMPLAINTS : "referenced by"
```

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js 20+
- PostgreSQL 15+ running locally (create databases `serveease` and `serveease_test`)

### 2. Backend Setup (`/server`)

```bash
cd server
npm install
cp .env.example .env
```

Update `server/.env` with your PostgreSQL credentials (`DATABASE_URL` and `TEST_DATABASE_URL`) and a 32+ character `JWT_SECRET`.

Run Prisma migrations and seed the database:

```bash
npx prisma migrate dev
npx prisma db seed
npm run dev
```

The API server runs at `http://localhost:5000`.

### 3. Frontend Setup (`/client`)

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

The React SPA runs at `http://localhost:5173`.

---

## Seeded Demo Credentials

All seeded accounts share the password **`Password123!`**:

| Role | Email | Notes |
| :--- | :--- | :--- |
| **Admin** | `admin@serveease.local` | Platform administration, provider approvals, complaints |
| **Customer 1** | `customer1@serveease.local` | Has sample `REQUESTED` and `COMPLETED` bookings + review + complaint |
| **Customer 2** | `customer2@serveease.local` | Has sample `ACCEPTED` booking |
| **Provider 1–4** | `provider1@serveease.local` .. `provider4@serveease.local` | `APPROVED` (Electrician, Plumber, Cleaner, Appliance Tech) |
| **Provider 5** | `provider5@serveease.local` | `PENDING` approval (for testing the Admin approval workflow) |

---

## Automated Tests

Tests run against `TEST_DATABASE_URL` (`serveease_test`) using Vitest and Supertest. Make sure migrations have been applied to `serveease_test` first:

```bash
cd server
DATABASE_URL="postgresql://user:pass@localhost:5432/serveease_test" npx prisma migrate deploy
npm test
```

### Covered Suites (`/server/tests/`)
- `booking-concurrency.test.js`: Simultaneous `ACCEPTED` requests on the same slot (`Promise.all`) — verifies one `200 OK`, one `409 Conflict`, auto-rejection of competing request, and `is_booked = true`.
- `booking-lifecycle.test.js`: Full `REQUESTED -> ACCEPTED -> IN_PROGRESS -> COMPLETED` chain with 4 history entries, invalid jump `400` enforcement, and slot release (`is_booked = false`) upon `ACCEPTED -> CANCELLED`.
- `reviews.test.js`: Blocks reviews on non-completed bookings (`400`), blocks other customers (`403`), enforces 1 review per booking (`409`), and recalculates provider `average_rating`.
- `rbac-access.test.js`: Enforces `401` on unauthenticated calls, `403` on cross-role and cross-provider edits, and excludes `PENDING` providers from public discovery.

---

## API Documentation

Import [`docs/serveease.postman_collection.json`](./docs/serveease.postman_collection.json) into Postman. Set the `baseUrl` collection variable (`http://localhost:5000/api`) and populate `token` after calling `POST /auth/login`.

### Key Endpoint Groups
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Public Discovery:** `GET /api/categories`, `GET /api/providers`, `GET /api/providers/:id`
- **Provider:** `GET|PUT /api/provider/profile`, `GET|POST|PATCH|DELETE /api/provider/services`, `GET|POST|DELETE /api/provider/slots`
- **Bookings:** `POST|GET /api/bookings`, `GET /api/bookings/:id`, `PATCH /api/bookings/:id/status`
- **Reviews, Notifications & Complaints:** `POST /api/reviews`, `GET|PATCH /api/notifications`, `POST|GET /api/complaints`
- **Admin:** `GET /api/admin/stats`, `GET|PATCH /api/admin/providers`, `GET|POST|PATCH /api/admin/categories`, `GET|PATCH /api/admin/users`, `GET /api/admin/bookings`, `GET|PATCH /api/admin/complaints`
