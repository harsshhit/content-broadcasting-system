# Content Broadcasting System

A production-ready backend system for broadcasting educational content from teachers to students.

## Tech Stack

- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Database:** PostgreSQL 13+
- **Auth:** JWT + bcrypt
- **File Upload:** Multer (local storage)
- **Validation:** express-validator
- **Rate Limiting:** express-rate-limit
- **API Docs:** Swagger / OpenAPI 3.0

---

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 13+

### 1. Clone & Install

```bash
git clone <repo-url>
cd content-broadcasting-system
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your DB credentials and JWT secret
```

### 3. Setup Database

```bash
# Create the database first
psql -U postgres -c "CREATE DATABASE content_broadcasting;"

# Run migrations (creates all tables and indexes)
npm run db:migrate

# Seed demo users (optional)
npm run db:seed
```

### 4. Start the Server

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Server runs at: `http://localhost:3000`
API Docs at: `http://localhost:3000/api-docs`

---

## Demo Credentials (after seeding)

| Role      | Email                     | Password      |
|-----------|---------------------------|---------------|
| Principal | principal@school.com      | password123   |
| Teacher 1 | teacher1@school.com       | password123   |
| Teacher 2 | teacher2@school.com       | password123   |

---

## API Reference

### Auth Endpoints

| Method | Path             | Access  | Description              |
|--------|------------------|---------|--------------------------|
| POST   | /auth/register   | Public  | Register as teacher/principal |
| POST   | /auth/login      | Public  | Login and get JWT token  |
| GET    | /auth/me         | Auth    | Get current user profile |

### Content Endpoints

| Method | Path                        | Access     | Description                       |
|--------|-----------------------------|------------|-----------------------------------|
| POST   | /content/upload             | Teacher    | Upload content with file          |
| GET    | /content/my                 | Teacher    | View own uploaded content         |
| GET    | /content/all                | Principal  | View all content                  |
| GET    | /content/:id                | Auth       | View a single content item        |
| PATCH  | /content/:id/approve        | Principal  | Approve or reject content         |
| DELETE | /content/:id                | Teacher    | Delete pending content            |

### Broadcasting Endpoint (Public – Students)

| Method | Path                        | Access  | Description                        |
|--------|-----------------------------|---------|------------------------------------|
| GET    | /content/live/:teacherId    | Public  | Get currently live content         |

**Query parameters:**
- `?subject=maths` — filter by subject
- Without subject — returns all active subjects for teacher

### User Endpoints

| Method | Path                              | Access    | Description             |
|--------|-----------------------------------|-----------|-------------------------|
| GET    | /users/teachers                   | Principal | List all teachers       |
| GET    | /users/teachers/:id/slots         | Auth      | View teacher's schedule |

---

## Upload Content (Teacher)

```bash
curl -X POST http://localhost:3000/content/upload \
  -H "Authorization: Bearer <token>" \
  -F "title=Chapter 5 Quiz" \
  -F "subject=Maths" \
  -F "description=End of unit quiz" \
  -F "start_time=2026-04-26T09:00:00Z" \
  -F "end_time=2026-04-26T17:00:00Z" \
  -F "rotation_duration=5" \
  -F "file=@/path/to/image.jpg"
```

## Approve Content (Principal)

```bash
curl -X PATCH http://localhost:3000/content/<contentId>/approve \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"action": "approve"}'
```

## Reject Content (Principal)

```bash
curl -X PATCH http://localhost:3000/content/<contentId>/approve \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"action": "reject", "rejection_reason": "Image quality too low"}'
```

## Get Live Content (Student – No Auth)

```bash
# All active subjects for teacher
curl http://localhost:3000/content/live/<teacherId>

# Specific subject
curl http://localhost:3000/content/live/<teacherId>?subject=maths
```

---

## Content Lifecycle

```
Teacher uploads → [pending] → Principal reviews → [approved] or [rejected]
                                                        ↓
                                              Teacher-defined schedule:
                                              start_time → end_time window
                                                        ↓
                                              Rotation logic determines
                                              which item is currently live
```

## Scheduling Logic

The rotation algorithm is **stateless and clock-based**:

1. Fetch all approved content for teacher + subject within its active time window
2. Sum all `rotation_duration` values → total cycle length in seconds
3. `positionInCycle = (currentUnixSeconds) % totalCycleSeconds`
4. Walk through items in `rotation_order`, accumulating durations, to find active item

This means any number of servers will return the **same active content** for any given moment, with **no shared state or background jobs**.

---

## File Upload Rules

- **Allowed formats:** JPG, PNG, GIF
- **Max file size:** 10 MB (configurable via `MAX_FILE_SIZE_MB`)
- **Storage:** Local disk at `./uploads/<teacherId>/`
- **Access:** Files served at `http://localhost:3000/uploads/<teacherId>/<filename>`

---

## Edge Cases Handled

| Scenario | Behaviour |
|----------|-----------|
| No approved content for teacher | Returns `{ message: "No content available" }` |
| Approved but outside time window | Not included; returns empty |
| No start_time/end_time set | Content never shown (not scheduled) |
| Invalid subject requested | Returns empty response (not error) |
| Non-existent teacher ID | Returns `{ message: "No content available" }` |
| Approving already-processed content | 400 error: "Content is already approved/rejected" |
| Teacher accessing another teacher's content | 403 error |

---

## Project Structure

```
src/
├── app.js                     # Express app entry point
├── config/
│   ├── database.js            # PostgreSQL connection pool
│   └── swagger.js             # API documentation config
├── controllers/
│   ├── auth.controller.js
│   ├── content.controller.js
│   ├── broadcast.controller.js
│   └── user.controller.js
├── routes/
│   ├── auth.routes.js
│   ├── content.routes.js
│   └── user.routes.js
├── services/
│   ├── auth.service.js
│   ├── content.service.js
│   └── scheduling.service.js  ← Core rotation logic
├── middlewares/
│   ├── auth.middleware.js     ← JWT + RBAC
│   ├── upload.middleware.js   ← Multer + validation
│   ├── validation.middleware.js
│   └── rateLimiter.middleware.js
├── models/
│   ├── user.model.js
│   ├── content.model.js
│   └── schedule.model.js
└── utils/
    ├── jwt.js
    ├── response.js
    ├── migrate.js
    └── seed.js
architecture-notes.txt         # Required architecture documentation
```

---

## Assumptions & Notes

- Content can only be uploaded as image files (JPG/PNG/GIF) as per spec
- Teachers must set `start_time` and `end_time` for content to appear in broadcasts
- `rotation_duration` defaults to 5 minutes if not provided
- The principal account must be registered via `/auth/register` with `role: "principal"`
- File deletion on disk occurs when content is deleted or upload fails validation
- Subject matching is case-insensitive throughout the system

---

## Bonus Features

- [x] Rate limiting on public API (60 req/min) and auth endpoints (10 req/15min)
- [x] Swagger/OpenAPI documentation at `/api-docs`
- [x] Pagination and filters on all list endpoints
- [ ] Redis caching (architecture documented in `architecture-notes.txt`)
- [ ] S3 upload (architecture documented; swap Multer storage engine)
- [ ] Subject-wise analytics (schema extension documented)

---

## Submission Notes

The assignment was completed within the given deadline with full focus on correctness, code structure, and backend logic as outlined in the evaluation criteria.

A deployment link and walkthrough video were not included with this submission. Given the timeline, the priority was to ensure the core implementation — authentication, content lifecycle, scheduling algorithm, and edge case handling — was solid and well-documented. A live deployment and recorded demo are straightforward to produce and would be included without hesitation given a bit more time.

All functionality can be verified locally in under five minutes by following the setup steps in this README. The Swagger UI at `/api-docs` covers every endpoint with request/response examples.
