import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';

export const getCallConfig = createServerFn({ method: 'GET' })
 .middleware([requireSupabaseAuth])
 .handler(async () => {
  const schema = z.array(z.object({ urls: z.union([z.string(), z.array(z.string())]), username: z.string().optional(), credential: z.string().optional() })).max(10);
  const value = process.env['CALL_ICE_SERVERS'];
  let relay: z.infer<typeof schema> = [];
  if (value) {
   try { relay = schema.parse(JSON.parse(value)); } catch { throw new Error('The calling relay configuration needs correcting.'); }
  }
  const iceServers: z.infer<typeof schema> = [{ urls: 'stun:stun.l.google.com:19302' }, ...relay];
  return { iceServers, relayConfigured: relay.some(server => (Array.isArray(server.urls) ? server.urls : [server.urls]).some(url => /^turns?:/.test(url))) };
 });