# LifeSync 2.0 — Changelog

All notable changes and architectural upgrades delivered in LifeSync 2.0 are documented below.

---

## [2.0.0] — 2026-11-10

### 🎨 Visual Redesign & Design System
- **Replaced Palette:** Retired lime green (`#A3E635`) in favor of an obsidian and warm champagne design system:
  - Deep Obsidian (`#090909`), Graphite Black (`#111111`)
  - Champagne Gold (`#E8CFA5`), Muted Amber (`#DFA45D`), Warm Copper (`#C98260`), Soft Rose (`#CE918B`)
  - Semantic Status: Success (`#79B99A`), Warning (`#E4B46F`), Error (`#D98282`)
- **Glassmorphism:** Layered translucent surfaces with controlled backdrop blurs (`.glass-surface`, `.glass-surface-elevated`, `.glass-modal`).
- **Typography Scale:** Inter (primary interface), Manrope/Sora (headings), JetBrains Mono (technical metrics and streaks).
- **Icons:** Standardized strictly on Lucide React (removed all emojis and inconsistent icons).
- **Branded Loading Experience:** Created `BrandLoadingScreen` featuring an expanding light ring, gradient line sweep, and editorial status messages.
- **Skeleton Loaders:** Reusable skeleton states for cards, task lists, and heatmaps (`SkeletonLoaders.tsx`).

### 🏢 Multi-User SaaS Architecture & Security
- **Strict Data Isolation:** Every record associated with an authenticated `user_id`.
- **Database Row Level Security:** Migration `20261110000000_lifesync_2_upgrade.sql` with full RLS policies across all tables.
- **Dictionary-Based Local Storage:** Migrated single-user `lifesync_profile` to dictionary-based `lifesync_profiles` namespaced by user ID.
- **Sovereign Single-Tenant Account Purge:** Account deletion purges only the active user's records while leaving other accounts untouched.
- **Real Authenticated Identity:** Removed Alex Vance demo identity; displays real user email and display name.

### 📋 Task Management Improvements
- **Unconstrained Manual Duration Input:** Removed artificial 5-minute increment restrictions; users can type any minute value (e.g. 10, 15, 23, 37, 75, 120).
- **Inline Custom Category Creation:** Users can create custom categories directly from the task creation modal with color pills.
- **Celebratory Task Completion Modal:** Displays task title, completion time, updated daily progress, XP earned, and instant "Undo Completion" handler (`TaskCompletionCelebrationModal.tsx`).
- **Personalized AI Daily Planner:** Natural language schedule proposal modal with conflict detection, editable table, and direct calendar save (`AIDailyPlannerModal.tsx`).

### 🤖 AI Accountability Coach
- **Dedicated Route (`/app/ai-coach`):** Interactive daily debrief conversation comparing accomplishments to planned tasks.
- **3-Tier Verification:**
  - *Self-reported:* Unverified status claims.
  - *AI-reviewed:* Deep technical explanations with domain terminology and asymptotic complexity.
  - *Externally verified:* Concrete artifact proof (Git commit hash, PR link, platform submission).
- **Dual-Engine Architecture:** Google Gemini 2.5 Live LLM + deterministic offline domain reasoning engine.
- **Structured Multi-Criteria Evaluation:** Transparent specificity, consistency, and supporting details scoring.

### ⏱️ Focus Mode
- **Dedicated Route (`/app/focus`):** Integrated Pomodoro and custom timer with preset intervals (25m, 45m, 15m, 5m).
- **Task Linkage:** Link focus sessions directly to planned daily tasks.
- **Session Telemetry:** Tracks focus minutes, completed sessions, and logs records to storage.

### 📅 Weekly Review
- **Dedicated Route (`/app/weekly-review`):** Week navigation with aggregate task completion, study minutes, coding logs, and habit adherence.
- **Grounded AI Retrospective:** Generates objective summaries based strictly on historical data.
- **4-Quadrant Reflection:** Form fields for what went well, areas for improvement, postponed tasks, and next week's priorities.

### 💡 Personal Progress Insights
- **Dedicated Route (`/app/insights`):** Derives non-judgmental behavioral observations from actual logs.
- **Actionable Next Steps:** Direct navigation buttons to act on insights.
- **Persistent Dismissal:** Dismissed insights are saved per user and hidden on subsequent sessions.

### 🏆 Gamification & Streaks
- **5 Independent Streak Tracks:** Planning, task completion, coding, deep work, and habit consistency.
- **Idempotent XP Ledger:** Unique constraint on `(user_id, source_type, source_id)` preventing duplicate XP rewards.
- **Dynamic Achievements:** Unlocks achievements and rewards XP upon reaching milestones.

### 📊 Heatmap Redesign
- **Warm Champagne Ramp:** 5-level intensity gradient from obsidian to champagne.
- **Category Filter Pills:** All, Tasks, Coding, Study, Habits.
- **Interactive Date Drawer:** Clicking any cell opens detailed breakdown of tasks, study sessions, and coding telemetry.

### 📤 Data Sovereignty
- **Comprehensive JSON Archive:** Full export of all user data.
- **Dedicated CSV Exports:** Structured spreadsheet exports for tasks and coding activity.
- **Single-Tenant Deletion:** Safe user deletion without cross-tenant interference.

### 🧪 Verification & Quality Assurance
- **8 Vitest Test Suites (40 tests):** All passing with 100% success rate.
- **Vite Production Compile:** Zero TypeScript compilation errors.

