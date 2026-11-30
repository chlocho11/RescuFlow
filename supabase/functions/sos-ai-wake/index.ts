import { createWakeHandler } from './handler.ts';

// Keep verify_jwt=true in the function's Supabase deployment configuration.
Deno.serve(createWakeHandler(Deno.env));
