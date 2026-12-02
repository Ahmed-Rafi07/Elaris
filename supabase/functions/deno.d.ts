// ==============================================================================
// LIFESYNC — SUPABASE EDGE FUNCTIONS (DENO) AMBIENT DECLARATIONS
// ==============================================================================
// Enables standard TypeScript Language Servers and IDEs to recognize Deno runtime
// globals and HTTPS URL module imports without requiring local Deno toolchains.
// ==============================================================================

declare module 'https://deno.land/std@0.177.0/http/server.ts' {
  export function serve(
    handler: (req: Request) => Promise<Response> | Response,
    options?: { port?: number; onListen?: (params: { hostname: string; port: number }) => void }
  ): void;
}

declare module 'https://esm.sh/@supabase/supabase-js@2.48.1' {
  export function createClient(
    supabaseUrl: string,
    supabaseKey: string,
    options?: Record<string, unknown>
  ): any;
}

declare namespace Deno {
  namespace env {
    function get(key: string): string | undefined;
    function set(key: string, value: string): void;
  }
}
