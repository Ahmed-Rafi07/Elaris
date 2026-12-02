// ==============================================================================
// LIFESYNC — CORE DATA MODELS & TYPES
// ==============================================================================

export type Priority = 'low' | 'medium' | 'high';
export type RecurrenceFrequency = 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'custom';
export type TaskType = 'feature' | 'bug' | 'improvement' | 'research' | 'documentation';
export type ProjectStatus = 'planned' | 'in_progress' | 'paused' | 'completed' | 'archived';
export type ProjectTaskStatus = 'backlog' | 'in_progress' | 'completed';
export type TopicStatus = 'not_started' | 'in_progress' | 'completed' | 'revising';
export type StudySessionType = 'pomodoro' | 'short_break' | 'long_break' | 'custom' | 'free_flow';
export type GoalStatus = 'planned' | 'in_progress' | 'achieved' | 'paused' | 'abandoned';
export type NotificationType = 'planning_reminder' | 'evening_review' | 'deadline' | 'achievement' | 'system';

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url?: string;
  timezone: string;
  week_start_day: number; // 0 = Sun, 1 = Mon
  default_category_id?: string;
  daily_planning_reminder_time: string; // HH:mm:ss
  evening_review_reminder_time: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon?: string;
  is_archived: boolean;
  sort_order: number;
}

export interface DailyPlan {
  id: string;
  user_id: string;
  plan_date: string; // YYYY-MM-DD
  is_finalized: boolean;
  finalized_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  plan_date: string; // YYYY-MM-DD
  title: string;
  description?: string;
  category_id?: string;
  priority: Priority;
  is_completed: boolean;
  completed_at?: string;
  scheduled_time?: string; // HH:mm
  estimated_duration_minutes: number;
  actual_duration_minutes?: number;
  target_unit?: string; // e.g., "problems", "pages", "hours"
  target_value?: number;
  actual_value?: number;
  recurring_rule_id?: string;
  sort_order: number;
  rescheduled_from?: string;
  created_at: string;
  updated_at: string;
  // Join helper
  category?: Category;
}

export interface RecurringTaskRule {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  category_id?: string;
  priority: Priority;
  frequency: RecurrenceFrequency;
  days_of_week?: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  estimated_duration_minutes?: number;
  scheduled_time?: string;
  target_unit?: string;
  target_value?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CodingPlatform {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  platform_url?: string;
  username?: string;
  tracking_category: string;
  tracking_method: 'manual' | 'connected';
  daily_target_value: number;
  daily_target_unit: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlatformActivityEntry {
  id: string;
  user_id: string;
  platform_id: string;
  entry_date: string; // YYYY-MM-DD
  metric_name: string;
  metric_value: number;
  notes?: string;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
  platform?: CodingPlatform;
}

export interface Subject {
  id: string;
  user_id: string;
  semester: string;
  code?: string;
  name: string;
  description?: string;
  color: string;
  target_study_hours: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  modules?: StudyModule[];
}

export interface StudyModule {
  id: string;
  subject_id: string;
  user_id: string;
  name: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  topics?: Topic[];
}

export interface Topic {
  id: string;
  module_id: string;
  user_id: string;
  title: string;
  status: TopicStatus;
  confidence_level?: number; // 1-5
  estimated_minutes: number;
  notes?: string;
  completed_at?: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  subject_id?: string;
  topic_id?: string;
  session_date: string;
  duration_minutes: number;
  session_type: StudySessionType;
  notes?: string;
  created_at: string;
  subject?: Subject;
  topic?: Topic;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  start_date?: string;
  target_date?: string;
  completed_at?: string;
  repository_url?: string;
  deployment_url?: string;
  color: string;
  created_at: string;
  updated_at: string;
  tasks?: ProjectTask[];
  milestones?: Milestone[];
}

export interface Milestone {
  id: string;
  project_id: string;
  user_id: string;
  title: string;
  target_date?: string;
  is_completed: boolean;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectTask {
  id: string;
  project_id: string;
  user_id: string;
  milestone_id?: string;
  title: string;
  task_type: TaskType;
  status: ProjectTaskStatus;
  priority: Priority;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  category: string;
  target_date?: string;
  metric_name?: string;
  target_value?: number;
  current_value: number;
  status: GoalStatus;
  created_at: string;
  updated_at: string;
  milestones?: GoalMilestone[];
}

export interface GoalMilestone {
  id: string;
  goal_id: string;
  user_id: string;
  title: string;
  target_date?: string;
  is_completed: boolean;
  completed_at?: string;
  created_at: string;
}

export interface Habit {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  frequency: 'daily' | 'weekdays' | 'weekly';
  target_days_per_week: number;
  color: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  // Computed fields
  current_streak?: number;
  longest_streak?: number;
  is_completed_today?: boolean;
}

export interface HabitEntry {
  id: string;
  habit_id: string;
  user_id: string;
  entry_date: string;
  is_completed: boolean;
  notes?: string;
  created_at: string;
}

export interface DailyReflection {
  id: string;
  user_id: string;
  entry_date: string;
  highlights?: string;
  what_i_learned?: string;
  challenges?: string;
  ideas?: string;
  tomorrow_priorities?: string;
  mood_rating?: number; // 1-5
  created_at: string;
  updated_at: string;
}

export interface NotificationPreference {
  user_id: string;
  daily_planning_reminder: boolean;
  daily_planning_time: string;
  evening_review_reminder: boolean;
  evening_review_time: string;
  deadline_reminders: boolean;
  browser_push_enabled: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  action_url?: string;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

export interface DayActivitySummary {
  date: string;
  completed_tasks: number;
  total_tasks: number;
  study_minutes: number;
  coding_sessions: number;
  habit_completions: number;
  score: number; // 0 to 4 intensity
  has_reflection: boolean;
}


// ------------------------------------------------------------------------------
// LIFESYNC 2.0 — SAAS EXTENSIONS (AI COACH, FOCUS, STREAKS, XP, INSIGHTS)
// ------------------------------------------------------------------------------

export type VerificationLevel = 'self_reported' | 'ai_reviewed' | 'externally_verified';

export type AIEvaluationOutcome =
  | 'accepted_self_reported'
  | 'ai_reviewed'
  | 'externally_verified'
  | 'needs_clarification'
  | 'partially_completed'
  | 'not_completed';

export type TechnicalVerdict = 'correct' | 'partially_correct' | 'incorrect';

export type AICoachInteractionMode = 'chat' | 'evaluate_answer' | 'daily_debrief';

export interface TechnicalAnswerEvaluation {
  correctness_score: number; // 0-100
  completeness_score: number; // 0-100
  technical_depth_score: number; // 0-100
  overall_score: number; // 0-100
  verdict: TechnicalVerdict;
  strengths: string[];
  missing_concepts: string[];
  corrections: string[];
  model_answer: string;
  feedback: string;
  xp_recommendation: number; // 0-50
  question_context?: string;
}

export interface AIActivityItem {
  title: string;
  category?: string;
  status: 'completed' | 'partial' | 'unverified';
  measurable_target?: string;
  self_reported_notes?: string;
}

export interface AIStructuredEvaluation {
  specificity_score: number; // 0-100
  consistency_score: number; // 0-100
  supporting_details_score: number; // 0-100
  overall_outcome: AIEvaluationOutcome;
  verification_level: VerificationLevel;
  reasoning: string;
  target_activities: AIActivityItem[];
  follow_up_questions?: string[];
  xp_awarded: number;
}

export interface AIConversation {
  id: string;
  user_id: string;
  title: string;
  context_date: string; // YYYY-MM-DD
  status: 'active' | 'completed' | 'clarification_needed';
  created_at: string;
  updated_at: string;
}

export interface AIMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  sender: 'user' | 'assistant' | 'system';
  content: string;
  verification_level?: VerificationLevel;
  evaluation?: AIStructuredEvaluation;
  technical_evaluation?: TechnicalAnswerEvaluation;
  interaction_mode?: AICoachInteractionMode;
  created_at: string;
}

export type StreakType = 'planning' | 'task' | 'coding' | 'study' | 'habit';

export interface UserStreak {
  id: string;
  user_id: string;
  streak_type: StreakType;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string; // YYYY-MM-DD
  updated_at: string;
}

export type XpSourceType =
  | 'task_completed'
  | 'target_met'
  | 'study_session'
  | 'coding_logged'
  | 'project_milestone'
  | 'habit_entry'
  | 'ai_review_verified'
  | 'focus_session';

export interface XpLedgerEntry {
  id: string;
  user_id: string;
  amount: number;
  source_type: XpSourceType;
  source_id: string; // e.g. task_id or session_id (used to prevent duplicate XP awards)
  description: string;
  created_at: string;
}

export type AchievementKey =
  | 'first_task_completed'
  | 'streak_7_days'
  | 'coding_first_milestone'
  | 'problems_25'
  | 'study_10_sessions'
  | 'first_project_completed'
  | 'consistency_milestone'
  | 'focus_master'
  | 'ai_accountability_verified';

export interface AchievementDefinition {
  key: AchievementKey;
  title: string;
  description: string;
  category: 'planning' | 'execution' | 'coding' | 'study' | 'focus';
  icon: string;
  xp_reward: number;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_key: AchievementKey;
  unlocked_at: string;
  xp_awarded: number;
}

export interface FocusSession {
  id: string;
  user_id: string;
  task_id?: string;
  task_title?: string;
  duration_minutes: number;
  target_minutes: number;
  completed: boolean;
  session_type: StudySessionType;
  notes?: string;
  created_at: string;
}

export interface WeeklyReviewRecord {
  id: string;
  user_id: string;
  week_start_date: string; // YYYY-MM-DD
  week_end_date: string; // YYYY-MM-DD
  went_well?: string;
  needs_improvement?: string;
  postponed_review?: string;
  next_week_priorities?: string;
  ai_summary?: string;
  created_at: string;
  updated_at: string;
}

export interface PersonalProgressInsight {
  id: string;
  user_id: string;
  insight_key: string;
  title: string;
  observation: string;
  actionable_step: string;
  category: 'study' | 'coding' | 'tasks' | 'habits' | 'projects';
  type: 'positive' | 'attention' | 'milestone';
  created_at: string;
  dismissed: boolean;
}
