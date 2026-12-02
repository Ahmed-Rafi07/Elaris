# LifeSync — Personal Progress Platform

> A private, unified workspace to plan each day, track tasks, record study sessions, monitor coding practice, manage projects, build habits, and visualize personal growth over weeks, months, and years.

---

## 1. Product Overview

**LifeSync** is an engineering-grade personal productivity and progress tracking platform inspired by refined macOS desktop ergonomics, contemporary editorial typography, and sophisticated translucent surfaces.

### Core Philosophy
1. **Minimalism over visual clutter**: High information density without decorative fluff.
2. **Glassmorphism used selectively**: Layered translucent surfaces (`rgba(255, 255, 255, 0.035)`), 1px subtle borders (`rgba(255, 255, 255, 0.09)`), and deep neutral backdrops (`#080A0D` / `#0D1117`).
3. **Accurate data over fabricated statistics**: Heatmaps, streaks, and charts are calculated directly from verified database entries.
4. **User-controlled planning**: Days are planned deliberately by the user, with finalized plan status cleanly decoupled from task completion.
5. **No Emojis as UI Icons**: Strict Lucide React icon system across all navigation, badges, empty states, and actions.
6. **Unified Dual-Mode Architecture**: Out-of-the-box local reactive storage for zero-dependency instant testing, transitioning seamlessly to enterprise Supabase (PostgreSQL + RLS + Edge Functions) when credentials are provided in `.env.local`.

---

## 2. Technology Stack

- **Core & Runtime**: React 18, TypeScript (Strict Mode), Vite 6.
- **Styling & Design System**: Tailwind CSS, Custom Glassmorphism utility classes, Inter & Manrope typography.
- **Icons**: Lucide React.
- **State Management**: TanStack Query (React Query v5) for server state, unified Repository Pattern in `src/services/api.ts`.
- **Forms & Validation**: React Hook Form, Zod schema validation.
- **Data Visualization**: Recharts, SVG 365-day Contribution Heatmap engine.
- **Date & Time Utilities**: `date-fns` with strict timezone-aware date string formatters (`YYYY-MM-DD`).
- **Database & Auth**: Supabase (PostgreSQL 15+, Row Level Security, Triggers, Deno Edge Functions).
- **Testing**: Vitest, React Testing Library, jsdom.

---

## 3. Project Directory Structure

```
d:/My-planner/
├── public/                     # Static assets and icons
├── src/
│   ├── components/
│   │   ├── analytics/          # Recharts trajectory & activity breakdown
│   │   ├── coding/             # Coding platform cards & activity loggers
│   │   ├── dashboard/          # Daily progress, Heatmap, TodayTaskList, Deadlines
│   │   ├── goals/              # Long-term goals & habit streak consistency rows
│   │   ├── journal/            # Private daily reflection editor
│   │   ├── layout/             # AppShell, 240px Sidebar, Header, Search & Help modals
│   │   ├── planner/            # Task items, Quick task modal, DatePickerNav, CopyPlan
│   │   ├── projects/           # Project cards & 3-stage Kanban board
│   │   ├── study/              # Pomodoro timer (Web Audio) & curriculum subject tree
│   │   └── ui/                 # GlassCard, Button, Input, Modal, Badge, Checkbox
│   ├── context/
│   │   ├── AuthContext.tsx     # Supabase auth session + local demo session switcher
│   │   └── ToastContext.tsx    # Glassmorphic toast notification stack
│   ├── lib/
│   │   ├── analytics.ts        # Pure calculation engine (heatmap, streaks, scores)
│   │   ├── storage.ts          # Reactive localStorage repository engine
│   │   ├── supabase.ts         # Supabase client initializer with configuration check
│   │   └── utils.ts            # Formatting, class merging, timezone helpers
│   ├── pages/
│   │   ├── app/                # Authenticated application views (13 distinct pages)
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── TodayPage.tsx
│   │   │   ├── PlannerPage.tsx
│   │   │   ├── TasksPage.tsx
│   │   │   ├── CodingPage.tsx
│   │   │   ├── StudyPage.tsx
│   │   │   ├── ProjectsPage.tsx
│   │   │   ├── GoalsPage.tsx
│   │   │   ├── HabitsPage.tsx
│   │   │   ├── AnalyticsPage.tsx
│   │   │   ├── JournalPage.tsx
│   │   │   ├── NotificationsPage.tsx
│   │   │   └── SettingsPage.tsx
│   │   └── public/             # Authentication & onboarding views
│   │       ├── LoginPage.tsx
│   │       ├── RegisterPage.tsx
│   │       ├── ForgotPasswordPage.tsx
│   │       ├── ResetPasswordPage.tsx
│   │       └── OnboardingPage.tsx
│   ├── services/
│   │   └── api.ts              # Unified repository interface (Supabase vs localStore)
│   ├── types/
│   │   └── index.ts            # Complete domain TypeScript types & database contracts
│   ├── App.tsx                 # Protected route hierarchy & modal management
│   ├── index.css               # Design tokens, custom scrollbars, glass surfaces
│   └── main.tsx                # Application mounting point
├── supabase/
│   ├── migrations/
│   │   └── 20261025000000_lifesync_schema.sql # 22 relational tables, RLS & triggers
│   └── functions/
│       └── process-reminders/  # Deno Edge function for scheduled timezone reminders
├── tests/
│   ├── analytics.test.ts       # Heatmap, streak, and progress algorithm tests
│   ├── notifications.test.ts   # Timezone, idempotency, and delivery window tests
│   ├── recurring.test.ts       # Recurring rules, occurrence generator, duplicate prevention
│   ├── setup.ts                # Test environment & localStorage mocks
│   └── tasks.test.ts           # Task CRUD, completion, rescheduling, plan finalization
├── .env.example                # Environment variable specification
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── vite.config.ts
├── vitest.config.ts
└── vercel.json                 # SPA rewrite configuration
```

---

## 4. Database Architecture & Migrations

The database is built on PostgreSQL with Row Level Security (RLS) enabled across every table.

### Schema Overview (22 Tables)
1. `profiles`: User account preferences, display name, timezone, reminder times, week start day.
2. `categories`: User-defined task categories with hex colors and sort order.
3. `daily_plans`: Day-level status tracking (`is_finalized`, `finalized_at`, `notes`).
4. `tasks`: Primary tasks with measurable targets (`target_unit`, `target_value`, `actual_value`), priority, duration, and scheduled time.
5. `recurring_task_rules`: Recurring blueprints (`daily`, `weekdays`, `weekly`, `monthly`, `custom`).
6. `platforms`: Configured coding platforms (LeetCode, GitHub, CodeChef, HackerRank, etc.).
7. `platform_activity_entries`: Daily metric logs (problems solved, commits, practice minutes).
8. `subjects`: Academic subjects with target exam dates and progress metrics.
9. `modules`: Curriculum modules nested under subjects.
10. `topics`: Granular syllabus topics with confidence ratings (1-5) and revision flags.
11. `study_sessions`: Focus logs with duration, topic links, and distraction counts.
12. `projects`: Software projects with live URLs, GitHub repositories, and status.
13. `milestones`: Target deliverables linked to projects.
14. `project_tasks`: Kanban work items (`feature`, `bug`, `improvement`, `research`, `docs`).
15. `goals`: Long-term targets with numeric progress metrics.
16. `goal_milestones`: Checkpoints for measurable goals.
17. `habits`: Positive routines with frequency constraints.
18. `habit_entries`: Daily completion records forming immutable streaks.
19. `daily_reflections`: Private end-of-day journal entries (`highlights`, `learned`, `blockers`).
20. `notification_preferences`: Quiet hours, push toggles, reminder timings.
21. `notification_subscriptions`: Web Push VAPID endpoints and keys.
22. `notifications`: In-app notification queue with read/unread flags.
23. `notification_delivery_logs`: Idempotency tracking table with unique keys to guarantee zero duplicate alerts.

### Deploying the Migration
Run the official Supabase CLI to apply the schema migration:
```bash
# Link to your Supabase project
npx supabase link --project-ref your-project-id

# Push migration to remote PostgreSQL instance
npx supabase db push
```
Alternatively, copy the SQL in [20261025000000_lifesync_schema.sql](file:///d:/My-planner/supabase/migrations/20261025000000_lifesync_schema.sql) directly into the Supabase SQL Editor.

---

## 5. Scheduled Notifications & Edge Function

LifeSync delivers timely, timezone-aware daily planning reminders via a scheduled Deno Edge Function located at:
`supabase/functions/process-reminders/index.ts`

### Delivery Algorithm
1. **Authorization Verification**: Validates incoming `Authorization: Bearer <CRON_SECRET>` header.
2. **Timezone Evaluation**: Calculates the current local time in each user's configured IANA timezone (e.g., `America/New_York`, `Asia/Kolkata`, `Europe/London`).
3. **Delivery Window**: Enforces a strict 30-minute delivery window. Old reminders are discarded to prevent sending stale morning notifications in the afternoon.
4. **Smart Skip Logic**: Checks if the user has already finalized today's plan (`daily_plans.is_finalized = true`). If finalized, the notification is skipped with reason recorded.
5. **Idempotency Guarantee**: Writes to `notification_delivery_logs` using unique idempotency key `plan_remind_<userId>_<localDate>`. Duplicate invocations cannot produce duplicate alerts.

### Deploying the Edge Function
```bash
npx supabase functions deploy process-reminders --no-verify-jwt
```
Schedule the function to run every 15 minutes using Vercel Cron or `pg_cron`:
```sql
SELECT cron.schedule(
  'process-reminders-job',
  '*/15 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://your-project.supabase.co/functions/v1/process-reminders',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || current_setting('app.settings.cron_secret'),
      'Content-Type', 'application/json'
    )
  );
  $$
);
```

---

## 6. Environment Variables

Create a `.env.local` file in the project root based on `.env.example`:

```env
# ==============================================================================
# LIFESYNC — CLIENT-SIDE CONFIGURATION (VITE_ prefix required for browser)
# ==============================================================================
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_APP_URL=http://localhost:5173

# ==============================================================================
# SERVER-SIDE & CRON SECRETS (NEVER expose to frontend or use VITE_ prefix)
# ==============================================================================
SUPABASE_SERVICE_ROLE_KEY=
CRON_SECRET=
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:security@lifesync.internal
```

*Note: When `VITE_SUPABASE_URL` is omitted or empty, LifeSync automatically runs in Local Engine Mode with complete data persistence in browser localStorage, allowing instant evaluation without requiring cloud accounts.*

---

## 7. Development & Testing Commands

### Install Dependencies
```bash
npm install
```

### Run Local Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Run Comprehensive Test Suite
```bash
npm test
```
Executes all unit, integration, and algorithmic test suites across:
- `tests/analytics.test.ts`
- `tests/tasks.test.ts`
- `tests/recurring.test.ts`
- `tests/notifications.test.ts`

### Build for Production
```bash
npm run build
```
Type checks the entire codebase with strict TypeScript and bundles optimized static assets to `dist/`.

---

## 8. Deployment Instructions

### Deploy to Vercel
1. Push the repository to GitHub / GitLab.
2. Import the project in the [Vercel Dashboard](https://vercel.com).
3. The included `vercel.json` automatically handles client-side routing rewrites:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
4. Set the following environment variables in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_URL` (your custom domain or vercel.app URL)
5. Click **Deploy**.

---

## 9. Security & Privacy

- **Row Level Security (RLS)**: Users cannot query or mutate records belonging to any other user identity (`auth.uid() = user_id`).
- **No Secret Leaks**: Service role keys, private VAPID keys, and webhook secrets are kept strictly server-side.
- **Client Sanitization**: All user-generated text inputs are sanitized and rendered through React's safe DOM escaping.
- **Private Reflections**: Daily journal entries and study logs are isolated to the authenticated user.
