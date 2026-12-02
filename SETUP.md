# LifeSync 2.0 — Installation & Setup Guide

This guide walks you through setting up, configuring, running, and testing LifeSync 2.0 in both local offline mode and with a live Supabase PostgreSQL backend.

---

## 1. Prerequisites

- **Node.js:** v18.18.0 or later (v20+ recommended)
- **Package Manager:** npm (v9+) or pnpm
- **Browser:** Modern desktop or mobile browser with ES2022 and backdrop-filter support (Chrome, Safari, Firefox, Edge)

---

## 2. Quick Start (Local Offline Mode)

LifeSync 2.0 includes a zero-configuration, dictionary-namespaced local storage engine that works instantly without external cloud accounts.

```bash
# 1. Clone or navigate to the repository
cd d:/My-planner

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
```

Visit `http://localhost:5173` in your browser. You can register multiple test accounts (e.g., `user-alpha@example.com` and `user-beta@example.com`); each account will have isolated workspace data.

---

## 3. Environment Variables Configuration

To connect live Supabase PostgreSQL authentication or Google Gemini AI models, create a `.env` file in the project root:

```ini
# Supabase Backend Configuration (Optional — falls back to local storage if omitted)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Google Gemini AI Integration (Optional — falls back to offline reasoning engine)
VITE_GEMINI_API_KEY=AIzaSy...

# Application Metadata
VITE_APP_NAME="LifeSync"
VITE_APP_VERSION="2.0.0"
```

---

## 4. Supabase Database Migration

If using Supabase:

1. Create a new Supabase project at [database.new](https://database.new).
2. Open the **SQL Editor** in the Supabase Dashboard.
3. Paste and execute the contents of:
   `supabase/migrations/20261110000000_lifesync_2_upgrade.sql`
4. The migration script will:
   - Create tables: `ai_conversations`, `ai_messages`, `focus_sessions`, `xp_ledger`, `user_streaks`, `user_achievements`, `weekly_reviews`, `dismissed_insights`.
   - Add columns to `tasks`: `estimated_duration_minutes`, `actual_duration_minutes`, `category_id`, `target_value`, `target_unit`.
   - Enforce Row Level Security (RLS) on all user tables.
   - Enforce the idempotent XP award constraint `uq_xp_user_source`.

---

## 5. Running the Test Suite

LifeSync 2.0 comes with a comprehensive Vitest test suite covering multi-tenant isolation, arbitrary task duration inputs, custom categories, AI coach evaluations, and gamification streaks.

```bash
# Run all tests once
npm test

# Run tests in interactive watch mode
npm run test:watch
```

**Expected Result:**
```text
Test Files  8 passed (8)
     Tests  40 passed (40)
```

---

## 6. Building for Production

Compile TypeScript and build the optimized production bundle with Vite:

```bash
npm run build
```

Preview the production build locally:
```bash
npm run preview
```

---

## 7. Verifying Multi-User Isolation

To test multi-user isolation manually:
1. Open an Incognito window and register `tester1@company.com`. Create a task: *"Audit Alpha Security"*.
2. Open a separate browser window and register `tester2@company.com`. Create a task: *"Launch Beta Campaign"*.
3. Check both dashboards: each user sees strictly their own tasks.
4. In `tester1`'s settings, click **Purge & Delete Account**.
5. Switch to `tester2`: all of `tester2`'s tasks, streaks, and analytics remain intact.

