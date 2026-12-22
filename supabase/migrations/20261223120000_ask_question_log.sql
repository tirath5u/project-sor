-- Questions typed into Ask SOR. No visitor identity, address, or answer text.
CREATE TABLE public.ask_questions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 asked_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 question text CHECK (char_length(question) <= 2000),
 topic text NOT NULL CHECK (char_length(topic) <= 40),
 outcome text NOT NULL CHECK (outcome IN ('answered', 'no_answer', 'private_info_blocked')),
 follow_up boolean NOT NULL DEFAULT false,
 used_calculator boolean NOT NULL DEFAULT false,
 CHECK (outcome <> 'private_info_blocked' OR question IS NULL)
);
ALTER TABLE public.ask_questions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ask_questions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.ask_questions TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.ask_questions_id_seq TO service_role;
CREATE POLICY ask_questions_server_only ON public.ask_questions FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX ask_questions_time ON public.ask_questions(asked_at);

CREATE FUNCTION public.save_ask_question(p_question text, p_topic text, p_outcome text, p_follow_up boolean, p_used_calculator boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
 DELETE FROM public.ask_questions WHERE asked_at < clock_timestamp() - interval '90 days';
 -- Bounds storage if someone floods the page.
 IF (SELECT count(*) FROM public.ask_questions WHERE asked_at > clock_timestamp() - interval '1 day') >= 1000 THEN RETURN; END IF;
 INSERT INTO public.ask_questions(question, topic, outcome, follow_up, used_calculator)
 VALUES (p_question, p_topic, p_outcome, p_follow_up, p_used_calculator);
END;
$$;
REVOKE ALL ON FUNCTION public.save_ask_question(text, text, text, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_ask_question(text, text, text, boolean, boolean) TO service_role;
