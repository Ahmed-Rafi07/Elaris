// ==============================================================================
// ELARIS — SHARED REACT QUERY CLIENT SINGLETON
// ==============================================================================
// Centralizes caching across Dashboard, My Day, Planner, All Tasks, and
// workspace modules so internal navigation preserves hydrated data without
// flickering or redundant refetches.
// ==============================================================================

import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5, // 5 minutes fresh cache
      gcTime: 1000 * 60 * 15, // 15 minutes retained in memory across navigation
      retry: 1,
    },
  },
});
