CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  account_type text NOT NULL DEFAULT 'personal' CHECK (account_type IN ('personal', 'family')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id);

CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  profile_account_type text;
BEGIN
  profile_account_type := CASE
    WHEN new.raw_user_meta_data ->> 'account_type' IN ('personal', 'family')
      THEN new.raw_user_meta_data ->> 'account_type'
    ELSE 'personal'
  END;

  INSERT INTO public.profiles (id, full_name, account_type)
  VALUES (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    profile_account_type
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN new;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user_profile() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_profile();