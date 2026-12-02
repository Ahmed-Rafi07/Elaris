# ELARIS — Personal Progress & Productivity Platform

<p align="center">
  <strong>Make today count.</strong>
</p>

<p align="center">
  A unified workspace to plan your days, manage tasks, track learning, build habits, organize projects, and measure your personal growth.
</p>

<p align="center">
  <a href="https://elaris-ebon.vercel.app">Live Demo</a> ·
  <a href="https://github.com/Ahmed-Rafi07/Elaris">GitHub Repository</a>
</p>

---

## Overview

**ELARIS** is a personal productivity and progress-tracking platform designed to bring everyday planning, learning, and long-term growth into one organized workspace.

Instead of switching between multiple applications to manage tasks, track study sessions, monitor coding activity, organize projects, and review progress, ELARIS provides a unified environment for all of them.

Built with React, TypeScript, and Supabase, the platform combines a carefully designed interface with persistent cloud storage, authentication, and AI-powered assistance.

## Screenshots

<p align="center">
  <img src="https://elaris-ebon.vercel.app" alt="ELARIS live application" width="800">
</p>

*Visit the live application to explore the interface and features.*

---

## Design Philosophy

ELARIS follows a minimal, focused, and professional design approach.

- **Clarity over clutter:** Focused layouts with meaningful information and minimal distractions.
- **Dark visual identity:** An obsidian-black interface with subtle borders, neutral surfaces, and warm highlights.
- **Purposeful interactions:** Smooth transitions, responsive feedback, and consistent interaction patterns.
- **Data integrity:** Progress indicators, streaks, and analytics are based on recorded activity rather than fabricated statistics.
- **User-controlled productivity:** Users manage their own plans, tasks, goals, and learning progress.
- **Consistent visual language:** Reusable components, typography, spacing, and design tokens throughout the application.

---

## Core Features

### 1. Dashboard

A centralized overview of daily activity and personal progress.

- Daily task overview
- Progress tracking
- Upcoming deadlines
- Activity summaries
- Contribution-style heatmap
- Quick actions

### 2. Task Management & Planner

Organize daily responsibilities and manage tasks efficiently.

- Create, edit, complete, and delete tasks
- Set priorities and task durations
- Organize tasks using categories
- Schedule tasks for specific dates
- Recurring task rules
- Daily planning and plan finalization
- Completion feedback and progress tracking

### 3. AI Coach

An AI-powered learning and productivity assistant integrated through a Supabase Edge Function and Gemini.

The AI Coach supports three distinct modes:

- **Chat:** Ask questions and receive contextual assistance.
- **Answer Evaluation:** Evaluate technical answers for correctness, completeness, and depth.
- **Daily Debrief:** Reflect on daily progress and receive structured feedback.

Additional capabilities include:

- Structured AI evaluations
- Strengths and missing-concept identification
- Suggested corrections and model answers
- Markdown-formatted responses
- Explicit XP confirmation for evaluated learning activities

### 4. Study Room

A dedicated space for academic learning and focused study.

- Organize subjects
- Create curriculum modules
- Track individual topics
- Monitor topic confidence
- Record study sessions
- Pomodoro focus timer
- Track learning progress

### 5. Coding Activity

Keep track of programming practice and technical growth.

- Manage coding platforms
- Record daily coding activity
- Track problems solved
- Monitor practice consistency
- Maintain coding progress records

### 6. Projects

Organize personal and technical projects.

- Create and manage projects
- Track project status
- Manage project tasks
- Kanban-style task organization
- Monitor project progress

### 7. Goals & Habits

Build consistent routines and work towards long-term objectives.

- Create measurable goals
- Track goal milestones
- Manage daily habits
- Record habit completion
- Monitor consistency and streaks

### 8. Analytics & Insights

Understand productivity patterns through recorded activity.

- Activity heatmap
- Progress analytics
- Task completion insights
- Streak tracking
- Productivity summaries
- Historical activity visualization

### 9. Journal & Weekly Review

Reflect on personal growth and review progress.

- Record daily reflections
- Document achievements
- Track lessons learned
- Identify blockers
- Review weekly progress

### 10. Authentication & User Isolation

Secure user authentication and data separation using Supabase.

- User registration and login
- Email verification
- Password recovery
- Protected application routes
- Persistent authentication sessions
- PostgreSQL Row Level Security (RLS)

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 18, TypeScript |
| Build Tool | Vite 6 |
| Styling | Tailwind CSS, Custom CSS |
| Icons | Lucide React |
| State & Data | TanStack Query, Repository Pattern |
| Backend & Database | Supabase, PostgreSQL |
| Authentication | Supabase Auth |
| Serverless Functions | Supabase Edge Functions, Deno |
| AI Integration | Google Gemini API |
| Charts & Visualization | Recharts, SVG |
| Date Utilities | date-fns |
| Testing | Vitest, React Testing Library |
| Deployment | Vercel |
| Version Control | Git, GitHub |

---

## Project Architecture

The project follows a modular structure that separates application pages, reusable components, services, database logic, and tests.

```text
ELARIS/
│
├── public/
│   └── favicon.svg
│
├── src/
│   ├── components/
│   │   ├── analytics/
│   │   ├── coding/
│   │   ├── dashboard/
│   │   ├── goals/
│   │   ├── journal/
│   │   ├── layout/
│   │   ├── planner/
│   │   ├── projects/
│   │   ├── study/
│   │   └── ui/
│   │
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   └── ToastContext.tsx
│   │
│   ├── hooks/
│   │   └── useWorkspaceData.ts
│   │
│   ├── lib/
│   │   ├── analytics.ts
│   │   ├── queryClient.ts
│   │   ├── storage.ts
│   │   ├── supabase.ts
│   │   └── utils.ts
│   │
│   ├── pages/
│   │   ├── app/
│   │   └── public/
│   │
│   ├── services/
│   │   ├── aiCoachService.ts
│   │   └── api.ts
│   │
│   ├── types/
│   │   └── index.ts
│   │
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── supabase/
│   ├── functions/
│   │   ├── ai-coach/
│   │   └── process-reminders/
│   │
│   └── migrations/
│
├── tests/
│
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
└── vercel.json
```

---

## Database & Backend Architecture

ELARIS uses **Supabase PostgreSQL** as its primary cloud database.

The backend architecture includes:

- Relational PostgreSQL database
- Supabase authentication
- Row Level Security policies
- Database migrations
- User-specific data isolation
- Supabase Edge Functions
- Server-side AI integration

### Database Migrations

Database schema changes are maintained as version-controlled SQL migrations.

Located in:

```text
supabase/migrations/
```

Current migration files:

```text
20261025000000_lifesync_schema.sql
20261110000000_lifesync_2_upgrade.sql
20261117000000_recurring_tasks_idempotency.sql
```

### Apply Database Migrations

Install and authenticate the Supabase CLI, then link your project:

```bash
npx supabase login

npx supabase link --project-ref YOUR_PROJECT_REF
```

Apply pending migrations:

```bash
npx supabase db push
```

**Important:** Only apply migrations after reviewing the remote database state. Do not manually reapply migrations that have already been applied.

---

## AI Architecture

The AI Coach uses a server-side architecture to protect sensitive credentials.

```text
React Frontend
      |
      v
AI Coach Service
      |
      v
Supabase Edge Function
      |
      v
User Authentication & Validation
      |
      v
Google Gemini API
      |
      v
Structured AI Response
      |
      v
ELARIS Interface
```

The Gemini API key is stored as a Supabase Edge Function secret rather than exposed in frontend code.

### Deploy AI Coach

```bash
npx supabase functions deploy ai-coach
```

Configure the Gemini API key in the Supabase Dashboard under Edge Function secrets.

Never expose private API keys in frontend environment variables or GitHub.

---

## Environment Configuration

Create a `.env.local` file in the project root.

Use `.env.example` as the reference.

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co

VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

### Environment Variable Security

| Variable | Purpose | Exposure |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL | Public |
| `VITE_SUPABASE_ANON_KEY` | Supabase client authentication | Public |
| `GEMINI_API_KEY` | Gemini AI integration | Server-side only |
| `SUPABASE_SERVICE_ROLE_KEY` | Administrative database access | Server-side only |
| `CRON_SECRET` | Scheduled function authorization | Server-side only |
| `VAPID_PRIVATE_KEY` | Web Push authentication | Server-side only |

**Security rules:**

- Never commit `.env` or `.env.local`.
- Never expose the Supabase service role key.
- Never expose the Gemini API key in frontend code.
- Use Row Level Security to protect user data.
- Store server-side secrets in Supabase Edge Function secrets.

---

## Local Development

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- Git
- A Supabase project

### 1. Clone the Repository

```bash
git clone https://github.com/Ahmed-Rafi07/Elaris.git

cd Elaris
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create `.env.local` and configure your Supabase project credentials using the example above.

### 4. Start the Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

---

## Testing & Quality

ELARIS includes automated tests for important application functionality.

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npx vitest
```

Build the production application:

```bash
npm run build
```

The test suite covers areas including:

- Task management
- Recurring tasks
- Category management
- Analytics calculations
- User isolation
- AI Coach functionality
- Markdown rendering
- Notifications
- Loading and data synchronization
- Habit and XP tracking

---

## Deployment

### Frontend — Vercel

ELARIS is deployed using Vercel.

Live application:

**https://elaris-ebon.vercel.app**

To deploy your own instance:

1. Fork or clone the GitHub repository.
2. Import the repository into Vercel.
3. Select the Vite framework preset.
4. Configure the required environment variables.
5. Deploy the application.

Required Vercel environment variables:

```env
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

The repository includes `vercel.json` for single-page application routing.

### Backend — Supabase

The backend uses an existing Supabase project.

Deployment commands:

```bash
npx supabase link --project-ref YOUR_PROJECT_REF

npx supabase functions deploy ai-coach
```

Deploy other Edge Functions separately when required.

---

## Security & Privacy

Security and user data isolation are important parts of the ELARIS architecture.

- **Row Level Security:** Database access is restricted according to authenticated user policies.
- **Authentication:** Supabase Auth manages user sessions and identity.
- **Credential protection:** Private API keys and administrative credentials remain server-side.
- **Protected routes:** Authenticated pages require a valid user session.
- **Data isolation:** User-specific records are protected through database policies.
- **Input safety:** React rendering and application validation help protect against unsafe user-generated content.

---

## Future Improvements

Potential areas for continued development include:

- Deeper AI-powered productivity insights
- More advanced learning analytics
- Additional integrations with coding platforms
- Improved notification automation
- Enhanced progress visualization
- More personalized productivity recommendations

---

## Contributing

Contributions, suggestions, and bug reports are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test your implementation.
5. Submit a pull request.

---

## Author

**Ahmed Rafi**

Data Science Student | Developer | Building ELARIS

- GitHub: [Ahmed-Rafi07](https://github.com/Ahmed-Rafi07)
- Project: [ELARIS](https://github.com/Ahmed-Rafi07/Elaris)
- Live Application: [elaris-ebon.vercel.app](https://elaris-ebon.vercel.app)

---

<p align="center">
  <strong>ELARIS — Make today count.</strong>
</p>
