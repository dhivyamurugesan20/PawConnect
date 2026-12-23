# PawConnect Backend API (Node.js + MySQL)

REST API backend built for the **PawConnect** pet adoption frontend (`../pawconnect`) using **Node.js** and **MySQL 8.x** (`mysql2/promise`).

- **Runtime:** Node.js (`node:http`, `node:crypto`, `node:test`)
- **Database:** MySQL 8.x (`InnoDB`, `utf8mb4_unicode_ci`, foreign keys & transactions)
- **Auth:** `scrypt` password hashing + HS256 JWT Bearer tokens

## Quick Start

1. **Install dependency** (already installed if `node_modules` exists):
   ```bash
   cd backend
   npm install
   ```

2. **Configure MySQL credentials**:
   Copy `.env.example` to `.env` and enter your MySQL username/password:
   ```bash
   copy .env.example .env
   ```
   ```env
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=your_mysql_password
   MYSQL_DATABASE=pawconnect
   ```

3. **Create schema & seed demo data** (happens automatically on `npm start`, or manually):
   - Option A (automatic): just run `npm start` — it creates the `pawconnect` database, all 9 tables, and seeds demo data automatically if empty.
   - Option B (manual SQL import): import [`database/schema.sql`](./database/schema.sql) into MySQL Workbench / phpMyAdmin / CLI:
     ```bash
     mysql -u root -p < database/schema.sql
     npm run seed
     ```

4. **Start the server**:
   ```bash
   npm start        # http://127.0.0.1:5000
   npm run dev      # watch mode with auto-reload
   npm test         # runs MySQL integration tests (uses <db>_test database)
   ```

## Demo Accounts

All seeded demo accounts use password **`demo123`**:

| Role | Email | Name |
| --- | --- | --- |
| Adopter | `adopter@pawconnect.com` | Demo Adopter |
| Shelter | `shelter@pawconnect.com` | Paws Haven Shelter |
| Shelter | `care@secondchance.org` | Second Chance Rescue |
| Shelter | `team@tailwaggers.org` | Tail Waggers Home |

## MySQL Tables (`database/schema.sql`)

| Table | Purpose |
| --- | --- |
| `users` | Adopter & shelter accounts (`scrypt` password hash, preferences) |
| `pets` | Pet listings linked to `users(id)` via `shelter_id` FK |
| `favourites` | Saved pets (`user_id`, `pet_id` composite PK) |
| `applications` | Adoption applications, approval status & meet-and-greet visit time |
| `notifications` | Real-time status updates for adopters and shelters |
| `stories` | Success stories shown on Home page |
| `contact_messages` | Contact Us form submissions |
| `newsletter_subscribers` | Footer newsletter emails |
| `password_resets` | Password reset tokens |

## API Endpoints

Pass `Authorization: Bearer <token>` on protected endpoints.

### Public & Utility

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & MySQL health check |
| `GET` | `/api/stats` | Public | Platform counts |
| `GET` | `/api/stories` | Public | Adoption success stories |
| `GET` | `/api/shelters` | Public | Partner shelter directory with pet counts |
| `POST` | `/api/contact` | Public | Submit contact form (rate limited) |
| `POST` | `/api/newsletter` | Public | Subscribe to newsletter (rate limited) |
| `POST` | `/api/uploads` | User | Upload base64 image (`{ dataUrl }`) |
| `GET` | `/uploads/:filename` | Public | Serve uploaded image |

### Auth & Profile

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register `adopter` or `shelter` |
| `POST` | `/api/auth/login` | Public | Log in and get JWT + user |
| `GET` | `/api/auth/me` | User | Current user profile |
| `POST` | `/api/auth/forgot-password` | Public | Generate password reset token (rate limited) |
| `POST` | `/api/auth/reset-password` | Public | Complete password reset using token (rate limited) |
| `POST` | `/api/auth/change-password` | User | Change password |
| `PATCH` | `/api/users/me` | User | Update profile & notification preferences |
| `GET` | `/api/users/me/stats` | User | Role-specific dashboard stats & upcoming visits |

### Pets & Matching

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/pets` | Public | Search/filter/sort/paginate pets |
| `GET` | `/api/pets/match` | Public | Match quiz scoring (`home`, `time`, `exp`, `limit`) |
| `GET` | `/api/pets/:id` | Public | Pet details + similar pets |
| `GET` | `/api/shelter/pets` | Shelter | Logged-in shelter's listings |
| `POST` | `/api/pets` | Shelter | Create pet listing |
| `PATCH` / `PUT` | `/api/pets/:id` | Shelter owner | Update pet listing |
| `DELETE` | `/api/pets/:id` | Shelter owner | Delete pet listing |

### Favourites, Applications & Notifications

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/favourites` | User | Favourite `petIds` & `pets` |
| `POST` / `DELETE` | `/api/favourites/:petId` | User | Add / remove favourite |
| `POST` | `/api/favourites/:petId/toggle` | User | Toggle favourite |
| `GET` | `/api/applications` | User | Scoped applications (`?status=`) |
| `GET` | `/api/applications/:id` | Owner/Shelter | Application details |
| `POST` | `/api/applications` | Adopter | Submit application |
| `PATCH` | `/api/applications/:id/status` | Shelter owner | Approve (atomic transaction) or reject |
| `PATCH` | `/api/applications/:id/visit` | Applicant | Book future meet-and-greet visit |
| `DELETE` | `/api/applications/:id` | Applicant | Withdraw a pending application |
| `GET` | `/api/notifications` | User | Notifications + `unreadCount` |
| `PATCH` | `/api/notifications/:id/read` | User | Mark one read |
| `PATCH` | `/api/notifications/read-all` | User | Mark all read |

## Middleware & Response Headers

- **Request Tracing:** Every response includes `X-Request-Id` and logs method, path, status, and duration in ms (disabled when `NODE_ENV=test`).
- **Rate Limiting:** Auth endpoints (`20 req/min`) and public form endpoints (`15 req/min`) return `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `429 Too Many Requests` with `Retry-After` when exceeded.

## Quick Test Commands

```bash
npm run test:unit   # runs crypto, validator, and formatter unit tests (no MySQL required)
npm test            # runs unit + full MySQL integration tests
```

## Example `curl` Requests

```bash
# Health check
curl http://127.0.0.1:5000/api/health

# Filter available dogs in Chennai
curl "http://127.0.0.1:5000/api/pets?type=Dog&loc=Chennai&status=Available"

# Partner shelter directory
curl http://127.0.0.1:5000/api/shelters

# Log in as demo adopter
curl -X POST http://127.0.0.1:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"adopter@pawconnect.com\",\"password\":\"demo123\"}"
```
