-- Ask Ed: ratings, comments, and general visitor details. Still no name, IP address, or visitor ID.
ALTER TABLE public.ask_questions
 ADD COLUMN ref uuid UNIQUE,
 ADD COLUMN result text CHECK (char_length(result) <= 300),
 ADD COLUMN device text CHECK (char_length(device) <= 20),
 ADD COLUMN system text CHECK (char_length(system) <= 20),
 ADD COLUMN browser text CHECK (char_length(browser) <= 20),
 ADD COLUMN country text CHECK (char_length(country) <= 2),
 ADD COLUMN came_from text CHECK (char_length(came_from) <= 80),
 ADD COLUMN rating text CHECK (rating IN ('yes', 'partly', 'no')),
 ADD COLUMN comment text CHECK (char_length(comment) <= 1000),
 ADD COLUMN rated_at timestamptz;

CREATE FUNCTION public.save_ask_question_v2(p_ref uuid, p_question text, p_topic text, p_outcome text, p_follow_up boolean, p_used_calculator boolean,
 p_result text, p_device text, p_system text, p_browser text, p_country text, p_came_from text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
 DELETE FROM public.ask_questions WHERE asked_at < clock_timestamp() - interval '1 year';
 -- Bounds storage if someone floods the page.
 IF (SELECT count(*) FROM public.ask_questions WHERE asked_at > clock_timestamp() - interval '1 day') >= 1000 THEN RETURN; END IF;
 INSERT INTO public.ask_questions(ref, question, topic, outcome, follow_up, used_calculator, result, device, system, browser, country, came_from)
 VALUES (p_ref, p_question, p_topic, p_outcome, p_follow_up, p_used_calculator, p_result, p_device, p_system, p_browser, p_country, p_came_from);
END;
$$;
REVOKE ALL ON FUNCTION public.save_ask_question_v2(uuid, text, text, text, boolean, boolean, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_ask_question_v2(uuid, text, text, text, boolean, boolean, text, text, text, text, text, text) TO service_role;

-- The ref is random and is only known to the page that received the answer.
CREATE FUNCTION public.rate_ask_question(p_ref uuid, p_rating text, p_comment text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
 UPDATE public.ask_questions SET rating = p_rating, comment = coalesce(p_comment, comment), rated_at = clock_timestamp()
 WHERE ref = p_ref AND asked_at > clock_timestamp() - interval '1 day';
$$;
REVOKE ALL ON FUNCTION public.rate_ask_question(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rate_ask_question(uuid, text, text) TO service_role;
