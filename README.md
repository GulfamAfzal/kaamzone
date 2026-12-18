# Kaamzone

Kaamzone is a Pakistan-focused marketplace for local jobs and verified skilled workers. The current release supports worker and employer accounts, structured profiles, location-based discovery, job posting, applications, applicant status updates, and role-specific dashboards.

## Stack

- Next.js 16 App Router and React 19
- NextAuth 5 credentials authentication
- Prisma 7 with MySQL or MariaDB
- Tailwind CSS 4
- Zod validation and bcrypt password hashing

## Roles and working features

- **Worker:** profile setup, validated CNIC image submission, browse/filter jobs, save jobs, apply once per job, and track applications.
- **Employer:** identity/profile setup, publish jobs, view applicants, update application statuses, and open or close listings.
- **Administrator:** protected live metrics, recent-account review, and account suspension/reactivation.
- Public landing, jobs, workers, about, contact, FAQ, terms, privacy, and community-guideline pages.

## Project structure

- `app/` — pages, layouts, dashboards, and auth screens
- `components/` — shared navigation, footer, public-page layout, and application form
- `lib/actions/` — authenticated server actions
- `lib/validations/` — Zod request schemas
- `prisma/` — data model and migrations
- `secure_uploads/` — local private verification files in development

## Local setup

Requirements: Node.js 20+, MySQL 8+ or MariaDB 10.6+.

```powershell
npm install
Copy-Item .env.example .env
npx prisma migrate deploy
npx prisma generate
npm run dev
```

Open `http://localhost:3000`. Production build:

```powershell
npm run lint
npm run build
npm run test:smoke
npm start
```

## Environment variables

Set `DATABASE_URL`, `AUTH_SECRET` (or `NEXTAUTH_SECRET`), `AUTH_URL` (or `NEXTAUTH_URL`), and `NODE_ENV`. Never commit `.env`.

Generate a strong auth secret:

```powershell
npx auth secret
```

## Database

Apply committed migrations with `npx prisma migrate deploy`. For development schema changes use `npx prisma migrate dev --name descriptive_name`. See [DATABASE.md](./docs/DATABASE.md).

To promote an administrator, update the intended user role to `ADMIN` using a controlled database administration process. Do not expose an unauthenticated admin-creation endpoint.

## Verification

```powershell
npm run lint
npm run build
npx prisma validate
```

End-to-end flows require a running database configured through `.env`.

## Known limitations

This is a stable core marketplace, not yet the entire long-term platform. Password reset/email verification, service orders, internal messaging, notifications, interviews, payments, extended moderation, audit logs, cloud object storage, and malware scanning remain future work. The contact form uses the visitor's email client. Legal copy requires review by qualified Pakistani counsel. Local CNIC storage must be replaced by encrypted private object storage before deployment to multiple instances.
