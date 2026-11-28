import { createLocalBackend } from './local';
import { createSupabaseBackend } from './supabase';
import type { Backend } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const backend: Backend = url && key ? createSupabaseBackend(url, key) : createLocalBackend();

export function publicOrigin(): string {
  return (import.meta.env.VITE_PUBLIC_ORIGIN as string | undefined) || window.location.origin;
}

export * from './types';
