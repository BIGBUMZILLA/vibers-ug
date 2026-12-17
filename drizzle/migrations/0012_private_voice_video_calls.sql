CREATE TABLE public.calls (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
 caller_id uuid NOT NULL REFERENCES public.profiles(id),
 callee_id uuid NOT NULL REFERENCES public.profiles(id),
 kind text NOT NULL CHECK (kind IN ('voice','video')),
 status text NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing','accepted','ended','declined','missed','failed')),
 offer jsonb NOT NULL,
 answer jsonb,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (caller_id <> callee_id),
 CHECK (octet_length(offer::text) < 65536),
 CHECK (answer IS NULL OR octet_length(answer::text) < 65536)
);
CREATE INDEX calls_conversation_idx ON public.calls(conversation_id, created_at DESC);
CREATE INDEX calls_caller_idx ON public.calls(caller_id, created_at DESC);
CREATE INDEX calls_callee_idx ON public.calls(callee_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.calls TO authenticated;
GRANT ALL ON public.calls TO service_role;
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read calls" ON public.calls FOR SELECT TO authenticated USING ((select auth.uid()) IN (caller_id,callee_id));
CREATE POLICY "Caller starts calls" ON public.calls FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = caller_id AND public.is_participant(conversation_id,caller_id) AND public.is_participant(conversation_id,callee_id) AND NOT public.is_blocked_between(caller_id,callee_id));
CREATE POLICY "Participants update calls" ON public.calls FOR UPDATE TO authenticated USING ((select auth.uid()) IN (caller_id,callee_id)) WITH CHECK ((select auth.uid()) IN (caller_id,callee_id));
CREATE FUNCTION public.validate_call() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'INSERT' THEN
  IF NEW.status <> 'ringing' OR NEW.answer IS NOT NULL OR NOT EXISTS (SELECT 1 FROM public.conversations WHERE id=NEW.conversation_id AND NOT is_group) THEN RAISE EXCEPTION 'Calls require a direct chat'; END IF;
  NEW.created_at := now();
 ELSE
  IF (NEW.id,NEW.conversation_id,NEW.caller_id,NEW.callee_id,NEW.kind,NEW.offer,NEW.created_at) IS DISTINCT FROM (OLD.id,OLD.conversation_id,OLD.caller_id,OLD.callee_id,OLD.kind,OLD.offer,OLD.created_at) THEN RAISE EXCEPTION 'Call identity cannot change'; END IF;
  IF OLD.status NOT IN ('ringing','accepted') THEN RAISE EXCEPTION 'Call already finished'; END IF;
  IF NEW.status = 'accepted' AND (OLD.status <> 'ringing' OR auth.uid() <> OLD.callee_id OR NEW.answer IS NULL OR OLD.created_at < now()-interval '60 seconds' OR public.is_blocked_between(OLD.caller_id,OLD.callee_id)) THEN RAISE EXCEPTION 'Call cannot be answered'; END IF;
  IF NEW.status = 'declined' AND (OLD.status <> 'ringing' OR auth.uid() <> OLD.callee_id) THEN RAISE EXCEPTION 'Only recipient can decline'; END IF;
  IF NEW.status = 'missed' AND (OLD.status <> 'ringing' OR OLD.created_at > now()-interval '60 seconds') THEN RAISE EXCEPTION 'Call has not expired'; END IF;
  IF NEW.status = 'ringing' OR (NEW.status='accepted' AND OLD.status='accepted') THEN RAISE EXCEPTION 'Invalid call transition'; END IF;
  IF NEW.answer IS DISTINCT FROM OLD.answer AND NOT (auth.uid()=OLD.callee_id AND NEW.status='accepted') THEN RAISE EXCEPTION 'Only recipient supplies an answer'; END IF;
 END IF;
 NEW.updated_at := now();
 RETURN NEW;
END $$;
CREATE TRIGGER calls_validate BEFORE INSERT OR UPDATE ON public.calls FOR EACH ROW EXECUTE FUNCTION public.validate_call();
CREATE TABLE public.call_signals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 call_id uuid NOT NULL REFERENCES public.calls(id) ON DELETE CASCADE,
 sender_id uuid NOT NULL REFERENCES public.profiles(id),
 candidate jsonb NOT NULL CHECK(octet_length(candidate::text)<16384),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX call_signals_call_idx ON public.call_signals(call_id,created_at);
CREATE INDEX call_signals_sender_idx ON public.call_signals(sender_id);
GRANT SELECT, INSERT ON public.call_signals TO authenticated;
GRANT ALL ON public.call_signals TO service_role;
ALTER TABLE public.call_signals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read connection signals" ON public.call_signals FOR SELECT TO authenticated USING (call_id IN (SELECT id FROM public.calls WHERE (select auth.uid()) IN(caller_id,callee_id)));
CREATE POLICY "Participants send own connection signals" ON public.call_signals FOR INSERT TO authenticated WITH CHECK (sender_id=(select auth.uid()) AND call_id IN (SELECT id FROM public.calls WHERE (select auth.uid()) IN(caller_id,callee_id) AND status IN ('ringing','accepted') AND NOT public.is_blocked_between(caller_id,callee_id)));
ALTER PUBLICATION supabase_realtime ADD TABLE public.calls, public.call_signals;