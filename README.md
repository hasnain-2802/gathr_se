# Gathr: Discover and Manage Events Across the City

Team BigTech: Yusra Sheraz, Fatima Arif, Hasnain Abbas, Hiba Faisal

Gathr is an event management system. Organizers create and manage events; attendees discover events and RSVP to them.

## Features

**Accounts**
- Sign up with name, email, password and a role (Attendee or Organizer)
- Log in / log out; the backend checks the token and the stored role on every request

**Organizers**
- Create, edit and cancel events (cancelled events are kept, not deleted, so RSVPs stay intact)
- Dashboard with Upcoming and Past events and a live RSVP count
- Attendee list for each event, with CSV export

**Attendees**
- Event feed with keyword search and filters for category, location, date range or a specific date
- Event detail page with one-click RSVP
- My RSVPs page with RSVP cancellation; cancelled events stay visible here, marked as cancelled

## Stack
Next.js (React) with Tailwind CSS, Node.js with Express, PostgreSQL on Supabase, Supabase Auth

## Project structure
```
backend/    Express API (src/routes, src/controllers, src/services), Jest tests, seed script
database/   SQL for the Supabase database
frontend/   Next.js app (app/(auth), app/(attendee), app/(organizer), app/profile)
```

## Prerequisites
- Node.js 20 or later
- A Supabase project (URL, anon key and service role key)

## Setup

1. Clone the repo and check out the `dev` branch.

2. In the Supabase SQL Editor, run these files in order:
   1. `database/schema.sql`
   2. `database/signup_trigger.sql`
   3. `database/rsvp_functions.sql`
   4. `backend/scripts/add_image_url.sql`

3. Backend:
   ```bash
   cd backend
   cp .env.example .env    # fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY
   npm install
   npm run seed            # optional: sample users and events
   npm run dev             # http://localhost:5000/api/v1
   ```

4. Frontend (in a second terminal):
   ```bash
   cd frontend
   cp .env.example .env.local    # fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
   npm install
   npm run dev                   # http://localhost:3000
   ```

## Build and run for production

The backend is plain Node.js and needs no build step.

```bash
cd backend
npm start                 # node server.js, http://localhost:5000/api/v1

cd frontend
npm run build             # compiles the Next.js app into .next/
npm start                 # serves the built app on http://localhost:3000
```

## Sample accounts
After `npm run seed`, every account uses the password `Password123!`.

| Role | Email |
|---|---|
| Organizer | organizer1@example.com |
| Organizer | organizer2@example.com |
| Attendee | alice@example.com |
| Attendee | sara@example.com |

`npm run seed -- --load` also adds 25 extra attendees for concurrency testing.

## Tests and checks
```bash
cd backend && npm test                      # API tests (Jest + Supertest)
cd frontend && npm run lint && npm run build
```

## API
All routes are under `/api/v1` and need an `Authorization: Bearer <token>` header, except `/health`.

| Method | Route | Who |
|---|---|---|
| GET | `/health` | anyone |
| GET | `/me` | any user |
| GET | `/events` | any user (feed: `q`, `category`, `location`, `range`, `from`, `to`) |
| GET | `/events/:id` | any user |
| POST | `/events` | organizer |
| PUT | `/events/:id` | organizer (own events) |
| PATCH | `/events/:id/cancel` | organizer (own events) |
| GET | `/events/:id/attendees` | organizer (own events) |
| GET | `/organizer/events` | organizer (`status=upcoming\|past`) |
| GET / POST / DELETE | `/events/:id/rsvp` | attendee |
| GET | `/events/rsvps/mine` | attendee |
| GET / PATCH | `/profile` | any user |
| PATCH | `/profile/role` | any user |

Errors are returned as `{ "code": <status>, "message": "..." }`.

## Branching
main (stable), dev (integration), feature/*, fix/*, hotfix/*.
Changes go in through pull requests with one review.
