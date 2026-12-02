# LifeSync 2.0 — Architecture & System Specification

LifeSync 2.0 is a production-grade, multi-tenant productivity and habit orchestration SaaS engineered for high-performance execution. It unifies daily scheduling, coding telemetry, academic tracking, habit formation, gamification, and AI-powered accountability.

---

## 1. High-Level System Architecture

```mermaid
graph TD
    Client["React 18 Single Page Application (Vite + TypeScript)"]
    Router["React Router v7"]
    Auth["AuthContext (JWT Session / Per-User Isolated Engine)"]
    API["Unified API Gateway Layer (api.ts)"]
    
    subgraph Data Layer
        Supabase["Supabase Cloud / PostgreSQL"]
        RLS["PostgreSQL Row Level Security (RLS)"]
        LocalEngine["LocalStore Isolated Tenant Engine (localStorage Dictionary)"]
    end

    subgraph Intelligent Services
        AICoach["AI Coach Engine (aiCoachService.ts)"]
        Gemini["Google Gemini 2.5 Live LLM API"]
        LocalReasoner["Deterministic Multi-Criteria Heuristic Engine"]
        Planner["AI Schedule Synthesizer (AIDailyPlannerModal)"]
    end

    Client --> Router
    Router --> Auth
    Auth --> API
    API -->|Online| Supabase
    Supabase --> RLS
    API -->|Offline / Fallback| LocalEngine
    API --> AICoach
    AICoach -->|If API Key| Gemini
    AICoach -->|Offline / Fallback| LocalReasoner
    API --> Planner
```

---

## 2. Multi-Tenant Isolation & Security Model

LifeSync 2.0 guarantees strict tenant data segregation at both database and browser storage tiers.

### A. Database-Level Isolation (PostgreSQL + RLS)
1. **Authenticated User Scoping:** Every user-owned table (`daily_plans`, `tasks`, `study_sessions`, `platform_activities`, `user_streaks`, `xp_ledger`, `ai_conversations`, `focus_sessions`, `weekly_reviews`) contains an indexed `user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`.
2. **Row Level Security Enforcement:** Every table explicitly enforces RLS:
   ```sql
   ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
   CREATE POLICY "Users can only select their own tasks"
     ON public.tasks FOR SELECT
     USING (auth.uid() = user_id);
   ```
3. **Foreign Key Deletion Integrity:** When an account is purged via `api.deleteAccount(userId)`, PostgreSQL automatically cascades deletion through all tenant tables without touching other users.

### B. Offline & Local Storage Multi-Tenant Isolation
1. **Dictionary-Based Profile Storage (`lifesync_profiles`):** Profiles are namespaced by user ID rather than stored in a global single-user key (`lifesync_profile`).
2. **Deterministic User Identification:** Accounts are mapped to `user-${email}` ensuring multiple local testers maintain separate data stores.
3. **Sovereign Purge (`deleteUserAccount`):** Unlike the legacy `localStorage.clear()` which wiped all local accounts, LifeSync 2.0 filters collections strictly by `item.user_id !== targetUserId`, leaving other users' data intact.

---

## 3. Visual Design System & Glassmorphic Tokens

The visual system transitions LifeSync from high-contrast lime green to a warm, editorial glassmorphic aesthetic inspired by premium macOS applications.

| Token | Hex Value / CSS Spec | Semantic Role |
| :--- | :--- | :--- |
| **Deep Obsidian** | `#090909` | Primary viewport background |
| **Graphite Black** | `#111111` | Secondary surfaces, modals, popovers |
| **Champagne Gold** | `#E8CFA5` | Primary brand accent, button gradients, active indicators |
| **Muted Amber** | `#DFA45D` | Warm secondary accent, focus states, coding badges |
| **Warm Copper** | `#C98260` | Terse highlights, streak counts, deep work meters |
| **Subtle Rose** | `#CE918B` | Accent highlights, habit indicators, gentle warnings |
| **Success Emerald** | `#79B99A` | Completed task states, verified checkmarks |
| **Warning Ochre** | `#E4B46F` | Schedule conflicts, attention insights |
| **Error Coral** | `#D98282` | Destructive account actions, form validation |

### Glassmorphic Tokens
- Surface: `rgba(255, 255, 255, 0.045)` with `backdrop-blur-xl` and border `rgba(255, 255, 255, 0.08)`
- Elevated Surface: `rgba(255, 255, 255, 0.07)` with `backdrop-blur-2xl`
- Primary Gradient: `linear-gradient(135deg, #E8CFA5 0%, #DFA45D 100%)`
- Secondary Gradient: `linear-gradient(135deg, #C98260 0%, #CE918B 100%)`

---

## 4. AI Accountability Coach Architecture

The AI Accountability Coach (`/app/ai-coach`) operates as a dual-engine architecture:

1. **Cloud LLM Pipeline:** When `VITE_GEMINI_API_KEY` is present, queries stream directly to Google Gemini 2.5 Flash with prompt instructions that evaluate accomplishments against planned daily tasks.
2. **Deterministic Contextual Reasoning Engine:** When offline or without an API key, an intelligent domain reasoning engine evaluates user responses across three dimensions:
   - **Specificity (0–100):** Detects concrete algorithmic approaches, space/time complexity citations ($O(N)$, $O(1)$), data structure terminology, and numerical targets.
   - **Consistency (0–100):** Measures semantic overlap between reported activities and planned tasks in the active daily plan.
   - **Supporting Details (0–100):** Scored on rationale, obstacle resolution, and execution depth.

### Verification Hierarchy
- **Level 1 — Self-Reported (`self_reported`):** Unverified claims or high-level status statements (+20 XP).
- **Level 2 — AI-Reviewed (`ai_reviewed`):** Explanations validated through high specificity, coherent methodology, and complexity reasoning (+40 XP).
- **Level 3 — Externally Verified (`externally_verified`):** Backed by verifiable evidence such as Git commit hashes, PR URLs, or platform submission telemetry (+60 XP).

---

## 5. Gamification & Idempotent XP Ledger

### 5 Independent Streak Tracks
Rather than a single synthetic streak, LifeSync 2.0 tracks 5 distinct behavioral vectors:
1. `planning`: Finalizing the daily plan.
2. `task`: Completing planned tasks.
3. `coding`: Solving problems or pushing commits.
4. `study`: Completing deep work intervals.
5. `habit`: Maintaining daily habit consistency.

### Idempotency Enforcement
The `xp_ledger` table enforces a unique constraint `UNIQUE (user_id, source_type, source_id)`. Re-completing or toggling a task or activity cannot duplicate XP awards, preventing score inflation.

---

## 6. Real-Time Event Communication

LifeSync uses lightweight browser custom events for decoupled intra-app reactivity:
- `lifesync-task-completed`: Dispatched by `TaskItem.tsx` upon task completion, consumed by `AppShell.tsx` to render the celebratory celebration modal with undo capabilities.
- `lifesync-data-changed`: Dispatched on focus session logging, habit check-ins, or daily plan finalization to prompt dashboard and heatmap re-renders.

