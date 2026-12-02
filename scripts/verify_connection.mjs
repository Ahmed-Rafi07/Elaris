import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Safely load .env without external dotenv package
function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    throw new Error('.env file not found');
  }
  const content = fs.readFileSync(envPath, 'utf-8');
  const env = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      env[key] = val;
    }
  }
  return env;
}

async function verify() {
  console.log('=== LifeSync 2.0 Supabase Connection Verification ===\n');

  const env = loadEnv();
  const supabaseUrl = env.VITE_SUPABASE_URL;
  const supabaseKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('CRITICAL: VITE_SUPABASE_URL or VITE_SUPABASE_KEY is missing from .env');
    process.exit(1);
  }

  // Redact credentials for safe logging
  const maskedKey = supabaseKey.length > 10 
    ? `${supabaseKey.slice(0, 7)}...${supabaseKey.slice(-4)}`
    : '***';
  console.log(`Configured Project URL: ${supabaseUrl}`);
  console.log(`Configured Public Key:  ${maskedKey}\n`);

  console.log('1. Initializing Supabase client...');
  const client = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // Test 1: Auth service reachability
  console.log('2. Testing Auth Service connectivity...');
  try {
    const { data: authData, error: authError } = await client.auth.getSession();
    if (authError) {
      console.log(`   Auth service response error: ${authError.message}`);
    } else {
      console.log('   ✓ Auth service reachable and responding normally.');
    }
  } catch (err) {
    console.error(`   ✗ Auth connection error: ${err.message}`);
  }

  // Test 2: Database Schema & Tables Check
  console.log('\n3. Testing Database Schema & Table accessibility...');
  const tablesToCheck = [
    // Migration 1 tables
    'profiles',
    'categories',
    'daily_plans',
    'tasks',
    'platforms',
    'platform_activity_entries',
    'subjects',
    'modules',
    'topics',
    'study_sessions',
    'projects',
    'milestones',
    'project_tasks',
    'goals',
    'goal_milestones',
    'habits',
    'habit_entries',
    'daily_reflections',
    'notification_preferences',
    'notification_subscriptions',
    'notifications',
    'notification_delivery_logs',
    // Migration 2 tables
    'ai_conversations',
    'ai_messages',
    'focus_sessions',
    'xp_ledger',
    'user_streaks',
    'user_achievements',
    'weekly_reviews',
    'dismissed_insights',
  ];

  const results = {
    accessible: [],
    missing: [],
    error: [],
  };

  for (const table of tablesToCheck) {
    try {
      // Query with head: true - completely non-destructive, does not retrieve user data
      const { data, error, status } = await client
        .from(table)
        .select('*', { count: 'exact', head: true });

      if (error) {
        // Check if error is relation does not exist
        if (error.code === '42P01' || error.message?.includes('does not exist') || error.message?.includes('not found')) {
          results.missing.push({ table, error: error.message, code: error.code, status });
        } else {
          results.error.push({ table, error: error.message, code: error.code, status });
        }
      } else {
        results.accessible.push({ table, status });
      }
    } catch (err) {
      results.error.push({ table, error: err.message });
    }
  }

  console.log(`\n=== Verification Results ===`);
  console.log(`Total Tables Checked: ${tablesToCheck.length}`);
  console.log(`Accessible / Verified Tables: ${results.accessible.length}`);
  console.log(`Missing Tables:               ${results.missing.length}`);
  console.log(`Other Warnings / Errors:      ${results.error.length}`);

  if (results.accessible.length > 0) {
    console.log(`\n✓ Accessible tables (${results.accessible.length}/${tablesToCheck.length}):`);
    results.accessible.forEach(t => console.log(`  - ${t.table} (HTTP ${t.status})`));
  }

  if (results.missing.length > 0) {
    console.log(`\n✗ Tables not yet created or not found (${results.missing.length}/${tablesToCheck.length}):`);
    results.missing.forEach(t => console.log(`  - ${t.table}: ${t.error} [${t.code || 'N/A'}]`));
  }

  if (results.error.length > 0) {
    console.log(`\n! Other table responses (${results.error.length}):`);
    results.error.forEach(t => console.log(`  - ${t.table}: ${t.error} (Status: ${t.status})`));
  }

  return results;
}

verify().catch(err => {
  console.error('Unhandled verification error:', err);
  process.exit(1);
});
