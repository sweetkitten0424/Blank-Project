Zearn-style Math Platform (MVP)

Stack
- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Prisma + SQLite (dev) / Postgres (prod)
- NextAuth (Credentials + Google)
- CSV Rostering via API upload

Quick start
1) Install dependencies
   npm install

2) Configure env
   cp .env.example .env
   # Optionally set Google OAuth creds

3) Setup database and generate client
   npx prisma migrate dev --name init
   npm run prisma:seed

4) Run dev server
   npm run dev
   Open http://localhost:3000

Seeded demo accounts
- Teacher: teacher@example.com / password123
- Student: student@example.com / password123

Key features in MVP
- Marketing pages: Home, Curriculum, Pricing
- Auth: Email/password + optional Google
- Teacher dashboard:
  - Create classroom (join code auto-generated)
  - Upload CSV roster (name,email,password) to create students and enroll them
  - View students and assignments
- Student dashboard:
  - See assigned lessons and start a lesson
- Lesson player:
  - Renders instruction and auto-graded problems (MCQ, numeric, short text)
  - Persists submissions on Finish

CSV rostering format
Required columns:
- email
Optional columns:
- name
- password (if omitted, a random password is created)

Notes
- This is an MVP structure matching Zearn’s layout and flows. Extend schema, activities, and reporting as needed.
- For production, switch DATABASE_URL to Postgres and run prisma migrate deploy.