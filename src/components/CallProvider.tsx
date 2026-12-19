import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { CatBrand } from '@/components/CatBrand';
import { publicUsername } from '@/lib/public-identity';
import { callExpired, callFinished, callCanReceive, type CallStatus } from '@/lib/call-rules';
import { playMeow } from '@/lib/meow';
import { useServerFn } from '@tanstack/react-start';
import { getCallConfig } from '@/lib/call-config.functions';

type Call = { id: string; conversation_id: string; caller_id: string; callee_id: string; kind: 'voice' | 'video'; status: CallStatus; offer: RTCSessionDescriptionInit; answer: RTCSessionDescriptionInit | null; created_at: string };
type Context = { busy: boolean; start: (conversationId: string, otherId: string, kind: 'voice' | 'video') => Promise<void> };
const CallContext = createContext<Context>({ busy: false, start: async () => {} });
export const useCalls = () => useContext(CallContext);

function Media({ stream, local = false, video = true }: { stream: MediaStream | null; local?: boolean; video?: boolean }) {
 const ref = useRef<HTMLVideoElement>(null);
 const [needsPlay, setNeedsPlay] = useState(false);
 useEffect(() => {
  const element = ref.current;
  if (!element) return;
  let live = true;
  element.srcObject = stream;
  setNeedsPlay(false);
  if (stream) void element.play().catch(error => { if (live && error?.name !== 'AbortError') setNeedsPlay(true); });
  return () => { live = false; element.srcObject = null; };
 }, [stream]);
 return <><video ref={ref} autoPlay playsInline muted={local} onPlaying={() => setNeedsPlay(false)} aria-label={local ? 'Your camera' : 'Other person’s camera'} className={video ? `w-full rounded-xl bg-background object-cover ${local ? 'max-h-32' : 'max-h-[35dvh]'}` : 'hidden'} />{needsPlay && <Button variant="outline" onClick={() => { void ref.current?.play().then(() => setNeedsPlay(false)).catch(() => toast.error('Tap again to enable call playback.')); }}>{local ? 'Enable camera preview' : 'Enable call audio'}</Button>}</>;
}

export function CallProvider({ children }: { children: ReactNode }) {
 const { user } = useAuth();
 const fetchConfig = useServerFn(getCallConfig);
 const [call, setCall] = useState<Call | null>(null);
 const current = useRef<Call | null>(null);
 const [busy, setBusy] = useState(false);
 const busyRef = useRef(false);
 const [name, setName] = useState('Someone');
 const [local, setLocal] = useState<MediaStream | null>(null);
 const [remote, setRemote] = useState<MediaStream | null>(null);
 const [connected, setConnected] = useState(false);
 const [muted, setMuted] = useState(false);
 const [cameraOff, setCameraOff] = useState(false);
 const [elapsed, setElapsed] = useState(0);
 const pc = useRef<RTCPeerConnection | null>(null);
 const stream = useRef<MediaStream | null>(null);
 const pending = useRef<RTCIceCandidateInit[]>([]);
 const remotePending = useRef<RTCIceCandidateInit[]>([]);
 const seen = useRef(new Set<string>());
 const generation = useRef(0);
 const ending = useRef(false);
 const applying = useRef<Promise<void> | null>(null);
 const [relayConfigured, setRelayConfigured] = useState(false);
 function assign(value: Call | null) { current.current = value; setCall(value); }
 function cleanup() {
  generation.current++; pc.current?.close(); pc.current = null;
  stream.current?.getTracks().forEach(track => track.stop()); stream.current = null;
  pending.current = []; remotePending.current = []; seen.current.clear(); applying.current = null;
  setLocal(null); setRemote(null); setConnected(false); setMuted(false); setCameraOff(false); setElapsed(0);
  busyRef.current = false; setBusy(false);
 }
 async function finish(status: CallStatus = 'ended') {
  if (ending.current) return;
  ending.current = true;
  const active = current.current;
  cleanup(); assign(null);
  if (active && !callFinished(active.status)) {
   const { error } = await supabase.from('calls').update({ status }).eq('id', active.id).in('status', ['ringing', 'accepted']);
   if (error) toast.error('Call closed on this device. The other person may see it until it expires.');
  }
  ending.current = false;
 }
 async function sendCandidate(candidate: RTCIceCandidateInit) {
  const active = current.current;
  if (!active || !user) { pending.current.push(candidate); return; }
  const { error } = await supabase.from('call_signals').insert({ call_id: active.id, sender_id: user.id, candidate: JSON.parse(JSON.stringify(candidate)) });
  if (error && pc.current && !ending.current) { toast.error('Call connection failed. Please try again.'); void finish('failed'); }
 }
 async function addRemote(candidate: RTCIceCandidateInit) {
  const peer = pc.current;
  if (!peer?.remoteDescription) { remotePending.current.push(candidate); return; }
  await peer.addIceCandidate(candidate);
 }
 async function applyDescription(description: RTCSessionDescriptionInit) {
  const peer = pc.current;
  if (!peer) return;
  if (applying.current) return applying.current;
  if (peer.remoteDescription) return;
  const task = (async () => {
   await peer.setRemoteDescription(description);
   if (pc.current !== peer) return;
   const queue = remotePending.current.splice(0);
   for (const candidate of queue) await peer.addIceCandidate(candidate);
  })();
  applying.current = task;
  try { await task; } finally { if (applying.current === task) applying.current = null; }
 }
 async function prepare(kind: 'voice' | 'video') {
  if (!navigator.onLine) throw new Error('Calls need an internet connection.');
  if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) throw new Error('This browser cannot make calls. Open VIBERS in Safari or Chrome.');
  const token = generation.current;
  const config = await fetchConfig();
  if (generation.current !== token) throw new Error('Call cancelled.');
  setRelayConfigured(config.relayConfigured);
  const media = await navigator.mediaDevices.getUserMedia({ audio: true, video: kind === 'video' ? { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } : false });
  if (generation.current !== token) { media.getTracks().forEach(track => track.stop()); throw new Error('Call cancelled.'); }
  stream.current = media; setLocal(media);
  const peer = new RTCPeerConnection({ iceServers: config.iceServers.map(server => ({ urls: server.urls, ...(server.username ? { username: server.username } : {}), ...(server.credential ? { credential: server.credential } : {}) })) });
  pc.current = peer;
  media.getTracks().forEach(track => peer.addTrack(track, media));
  peer.onicecandidate = event => { if (event.candidate) void sendCandidate(event.candidate.toJSON()); };
  peer.ontrack = event => { setRemote(previous => event.streams[0] ?? new MediaStream([...(previous?.getTracks() ?? []), event.track])); };
  peer.onconnectionstatechange = () => {
   if (peer !== pc.current) return;
   setConnected(peer.connectionState === 'connected');
   if (peer.connectionState === 'failed') { toast.error('Could not connect this call. A calling relay is needed on some networks.'); void finish('failed'); }
  };
  return peer;
 }
 function report(error: unknown) {
  const message = error instanceof Error ? error.message : 'Could not start the call.';
  toast.error(/permission|denied|notallowed/i.test(message) ? 'Allow microphone and camera access in your browser settings to call.' : message);
 }
 async function start(conversationId: string, otherId: string, kind: 'voice' | 'video') {
  if (!user || busyRef.current || current.current) return;
  busyRef.current = true; setBusy(true);
  try {
   const peer = await prepare(kind);
   const offer = await peer.createOffer(); await peer.setLocalDescription(offer);
   const id = crypto.randomUUID();
   const { data, error } = await supabase.from('calls').insert({ id, conversation_id: conversationId, caller_id: user.id, callee_id: otherId, kind, offer: JSON.parse(JSON.stringify(offer)) }).select('*').single();
   if (error) throw new Error('Could not start this call. Check your connection and whether this contact is blocked.');
   if (pc.current !== peer) { await supabase.from('calls').update({ status: 'ended' }).eq('id', id); return; }
   assign(data as unknown as Call);
   busyRef.current = false; setBusy(false);
   for (const candidate of pending.current.splice(0)) await sendCandidate(candidate);
  } catch (error) { report(error); if (current.current) await finish('failed'); else cleanup(); }
 }
 async function answer() {
  const active = current.current;
  if (!active || !user || active.callee_id !== user.id || busyRef.current) return;
  busyRef.current = true; setBusy(true);
  try {
   if (callExpired(active.created_at)) throw new Error('This call has expired. Ask them to call again.');
   const peer = await prepare(active.kind); await applyDescription(active.offer);
   const description = await peer.createAnswer(); await peer.setLocalDescription(description);
   const { data, error } = await supabase.from('calls').update({ status: 'accepted', answer: JSON.parse(JSON.stringify(description)) }).eq('id', active.id).eq('status', 'ringing').select('*').single();
   if (error) throw new Error('The call has ended or could not be answered.');
   if (pc.current !== peer) return;
   assign(data as unknown as Call);
   busyRef.current = false; setBusy(false);
  } catch (error) { report(error); await finish('failed'); }
 }
 useEffect(() => {
  if (!user) { cleanup(); assign(null); return; }
  let live = true;
  const receive = (row: Call) => {
   if (!live) return;
   const active = current.current;
   if (active?.id === row.id) {
    if (callFinished(row.status)) {
     toast.info(row.status === 'declined' ? 'Call declined' : row.status === 'missed' ? 'No answer' : 'Call ended');
     cleanup(); assign(null);
    } else assign(row);
   } else if (!callCanReceive(busyRef.current, active?.id ?? null, row.id) && row.callee_id === user.id && row.status === 'ringing') {
    void supabase.from('calls').update({ status: 'declined' }).eq('id', row.id).eq('status', 'ringing');
   } else if (!active && !busyRef.current && row.callee_id === user.id && row.status === 'ringing' && !callExpired(row.created_at)) {
    assign(row);
    void supabase.from('user_settings').select('notification_sound').eq('user_id', user.id).maybeSingle().then(({ data }) => { if (data?.notification_sound !== false) playMeow(); });
   }
  };
  const recover = async () => {
   const active = current.current;
   if (active) {
    const { data } = await supabase.from('calls').select('*').eq('id', active.id).maybeSingle();
    if (data) receive(data as unknown as Call);
   } else {
    const { data } = await supabase.from('calls').select('*').eq('callee_id', user.id).eq('status', 'ringing').gt('created_at', new Date(Date.now() - 60_000).toISOString()).order('created_at', { ascending: false }).limit(1);
    if (data?.[0]) receive(data[0] as unknown as Call);
   }
  };
  const channel = supabase.channel(`calls-${user.id}-${crypto.randomUUID()}`)
   .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'calls', filter: `callee_id=eq.${user.id}` }, p => receive(p.new as unknown as Call))
   .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'calls', filter: `callee_id=eq.${user.id}` }, p => receive(p.new as unknown as Call))
   .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'calls', filter: `caller_id=eq.${user.id}` }, p => receive(p.new as unknown as Call))
   .subscribe(status => { if (status === 'SUBSCRIBED') void recover(); });
  const offline = () => { if (current.current) { toast.error('Call ended: you are offline.'); void finish('failed'); } };
  window.addEventListener('offline', offline);
  const resume = () => { if (document.visibilityState === 'visible') void recover(); };
  window.addEventListener('online', resume);
  document.addEventListener('visibilitychange', resume);
  return () => { live = false; window.removeEventListener('offline', offline); window.removeEventListener('online', resume); document.removeEventListener('visibilitychange', resume); void supabase.removeChannel(channel); cleanup(); current.current = null; };
 }, [user?.id]);
 useEffect(() => {
  if (!call || !user) return;
  let live = true;
  const handle = async (row: { id: string; sender_id: string; candidate: unknown }) => {
   if (!live || row.sender_id === user.id || seen.current.has(row.id)) return;
   seen.current.add(row.id);
   try { await addRemote(row.candidate as RTCIceCandidateInit); } catch { if (pc.current) { toast.error('The call connection could not be established.'); void finish('failed'); } }
  };
  const loadSignals = async () => {
   const { data } = await supabase.from('call_signals').select('id,sender_id,candidate').eq('call_id', call.id).order('created_at').limit(300);
   for (const row of data ?? []) await handle(row);
  };
  const channel = supabase.channel(`call-ice-${call.id}-${crypto.randomUUID()}`)
   .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals', filter: `call_id=eq.${call.id}` }, p => { void handle(p.new as { id: string; sender_id: string; candidate: unknown }); })
   .subscribe(status => { if (status === 'SUBSCRIBED') void loadSignals(); });
  const otherId = call.caller_id === user.id ? call.callee_id : call.caller_id;
  void supabase.from('profiles').select('display_name,username').eq('id', otherId).maybeSingle().then(({ data }) => { if (live) setName(publicUsername(data)); });
  return () => { live = false; void supabase.removeChannel(channel); };
 }, [call?.id, user?.id]);
 useEffect(() => {
  if (call?.status === 'accepted' && call.answer && call.caller_id === user?.id) {
   void applyDescription(call.answer).catch(error => { report(error); void finish('failed'); });
  }
 }, [call?.status, call?.answer, user?.id]);
 useEffect(() => {
  if (!call) return;
  const timeout = setTimeout(() => {
   if (call.status === 'ringing') { toast.info('No answer'); void finish('missed'); }
   else if (!connected) { toast.error('Call could not connect. Try again on the same Wi-Fi; some networks need a calling relay.'); void finish('failed'); }
  }, call.status === 'ringing' ? Math.max(0, 60_000 - (Date.now() - Date.parse(call.created_at))) : 35_000);
  return () => clearTimeout(timeout);
 }, [call?.id, call?.status, connected]);
 useEffect(() => { if (!connected) return; const timer = setInterval(() => setElapsed(value => value + 1), 1000); return () => clearInterval(timer); }, [connected]);
 const incoming = !!call && call.callee_id === user?.id && call.status === 'ringing';
 return <CallContext.Provider value={{ busy: busy || !!call, start }}>{children}<Dialog open={!!call || busy} onOpenChange={open => { if (!open) void finish(incoming ? 'declined' : 'ended'); }}><DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto rounded-2xl border-primary/40 bg-card" onInteractOutside={e => e.preventDefault()}>
  <div className="flex items-center gap-3"><CatBrand compact /><div className="min-w-0"><DialogTitle className="truncate font-display">{call ? name : 'Preparing call…'}</DialogTitle><DialogDescription>{call?.kind === 'video' ? 'Video call' : 'Voice call'} · VIBERS</DialogDescription></div></div>
  <p role="status" className="text-center text-sm text-primary">{incoming ? 'Incoming call' : connected ? `Connected · ${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}` : call?.status === 'ringing' ? 'Calling…' : 'Connecting…'}</p>
  {!incoming && <div className="space-y-2"><Media stream={remote} video={call?.kind === 'video'} />{call?.kind === 'video' && <div className="ml-auto w-32"><Media stream={local} local /></div>}</div>}
  {incoming ? <div className="flex justify-center gap-3"><Button onClick={() => void answer()} disabled={busy}><Phone />Accept call</Button><Button variant="destructive" onClick={() => void finish('declined')}><PhoneOff />Decline call</Button></div> : <div className="flex flex-wrap justify-center gap-3">{local && <Button variant="outline" aria-label={muted ? 'Unmute microphone' : 'Mute microphone'} onClick={() => { stream.current?.getAudioTracks().forEach(track => { track.enabled = muted; }); setMuted(!muted); }}>{muted ? <MicOff /> : <Mic />}</Button>}{local && call?.kind === 'video' && <Button variant="outline" aria-label={cameraOff ? 'Turn camera on' : 'Turn camera off'} onClick={() => { stream.current?.getVideoTracks().forEach(track => { track.enabled = cameraOff; }); setCameraOff(!cameraOff); }}>{cameraOff ? <VideoOff /> : <Video />}</Button>}<Button variant="destructive" onClick={() => void finish()}><PhoneOff />End call</Button></div>}
  <p className="text-center text-xs text-muted-foreground">Keep VIBERS open to receive calls. Calls need internet and microphone permission{call?.kind === 'video' ? ' plus camera permission' : ''}.{!relayConfigured && ' Some mobile networks need a calling relay, which is not configured yet.'}</p>
 </DialogContent></Dialog></CallContext.Provider>;
}
