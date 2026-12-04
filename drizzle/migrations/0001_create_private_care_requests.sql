CREATE TABLE public.care_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  provider_id text NOT NULL,
  provider_name text NOT NULL,
  provider_category text NOT NULL CHECK (provider_category IN ('nurse', 'caregiver')),
  provider_is_demo boolean NOT NULL DEFAULT true CHECK (provider_is_demo = true),
  recipient_relation text NOT NULL CHECK (recipient_relation IN ('self', 'family', 'other')),
  recipient_name text,
  county text NOT NULL,
  town text NOT NULL,
  neighborhood text NOT NULL,
  street text,
  directions text,
  latitude double precision,
  longitude double precision,
  timing text NOT NULL CHECK (timing IN ('immediate', 'scheduled')),
  scheduled_for timestamptz,
  care_type text NOT NULL,
  duration_hours numeric NOT NULL CHECK (duration_hours > 0 AND duration_hours <= 24),
  rate_amount numeric NOT NULL CHECK (rate_amount > 0),
  rate_unit text NOT NULL DEFAULT 'hour' CHECK (rate_unit = 'hour'),
  estimated_cost numeric NOT NULL CHECK (estimated_cost > 0),
  currency text NOT NULL DEFAULT 'KES' CHECK (currency = 'KES'),
  instructions text,
  status text NOT NULL DEFAULT 'awaiting_acceptance' CHECK (status IN ('awaiting_acceptance', 'confirmed', 'declined', 'expired', 'cancelled')),
  response_deadline_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  provider_responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((timing = 'immediate' AND scheduled_for IS NULL) OR (timing = 'scheduled' AND scheduled_for IS NOT NULL))
);
GRANT SELECT, INSERT ON public.care_requests TO authenticated;
GRANT ALL ON public.care_requests TO service_role;
ALTER TABLE public.care_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can read their own care requests"
  ON public.care_requests FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);
CREATE POLICY "Customers can create their own pending demo requests"
  ON public.care_requests FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND provider_is_demo = true
    AND status = 'awaiting_acceptance'
  );
CREATE INDEX care_requests_user_created_at_idx ON public.care_requests (user_id, created_at DESC);
COMMENT ON TABLE public.care_requests IS 'Private customer care requests; this stage only targets clearly identified demonstration professionals.';

CREATE OR REPLACE FUNCTION public.respond_to_demo_care_request(_request_id uuid, _accept boolean)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  next_status text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.';
  END IF;

  UPDATE public.care_requests
  SET status = CASE WHEN _accept THEN 'confirmed' ELSE 'declined' END,
      provider_responded_at = now(),
      updated_at = now()
  WHERE id = _request_id
    AND user_id = auth.uid()
    AND provider_is_demo = true
    AND status = 'awaiting_acceptance'
    AND response_deadline_at > now()
  RETURNING status INTO next_status;

  IF next_status IS NULL THEN
    RAISE EXCEPTION 'This demonstration request cannot receive a response.';
  END IF;

  RETURN next_status;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.respond_to_demo_care_request(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_to_demo_care_request(uuid, boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.cancel_own_care_request(_request_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  next_status text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.';
  END IF;

  UPDATE public.care_requests
  SET status = 'cancelled', updated_at = now()
  WHERE id = _request_id
    AND user_id = auth.uid()
    AND status IN ('awaiting_acceptance', 'confirmed')
  RETURNING status INTO next_status;

  IF next_status IS NULL THEN
    RAISE EXCEPTION 'This care request cannot be cancelled.';
  END IF;

  RETURN next_status;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.cancel_own_care_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_own_care_request(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.expire_own_care_requests()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  expired_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.';
  END IF;

  UPDATE public.care_requests
  SET status = 'expired', updated_at = now()
  WHERE user_id = auth.uid()
    AND status = 'awaiting_acceptance'
    AND response_deadline_at <= now();

  GET DIAGNOSTICS expired_count = ROW_COUNT;
  RETURN expired_count;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.expire_own_care_requests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.expire_own_care_requests() TO authenticated, service_role;