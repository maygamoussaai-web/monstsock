CREATE OR REPLACE FUNCTION public.complete_google_signup(
  _full_name text,
  _bakery_name text,
  _phone text,
  _invitation_code text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_email text;
  v_bakery_id uuid;
  v_code text := NULLIF(upper(btrim(_invitation_code)), '');
  v_code_row public.invitation_codes%ROWTYPE;
  v_trial_used boolean;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Non authentifié';
  END IF;
  IF NULLIF(btrim(_full_name), '') IS NULL THEN
    RAISE EXCEPTION 'Nom et prénom obligatoires';
  END IF;
  IF NULLIF(btrim(_bakery_name), '') IS NULL THEN
    RAISE EXCEPTION 'Nom de la boulangerie obligatoire';
  END IF;
  IF _phone IS NULL OR NULLIF(btrim(_phone), '') IS NULL THEN
    RAISE EXCEPTION 'Téléphone obligatoire';
  END IF;
  IF EXISTS (SELECT 1 FROM public.bakery_members WHERE user_id = v_user_id) THEN
    RAISE EXCEPTION 'Vous êtes déjà rattaché à une boulangerie';
  END IF;

  SELECT lower(btrim(email)) INTO v_email FROM auth.users WHERE id = v_user_id;
  IF v_email IS NULL THEN
    RAISE EXCEPTION 'Adresse e-mail Google introuvable';
  END IF;
  SELECT EXISTS (SELECT 1 FROM public.trial_usage WHERE email = v_email) INTO v_trial_used;

  IF v_code IS NOT NULL THEN
    SELECT * INTO v_code_row
    FROM public.invitation_codes
    WHERE upper(code) = v_code AND used = false
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Code d''inscription invalide ou déjà utilisé';
    END IF;
  ELSIF v_trial_used THEN
    RAISE EXCEPTION 'Cette adresse a déjà bénéficié de l''essai gratuit de 7 jours';
  END IF;

  INSERT INTO public.bakeries (name)
  VALUES (btrim(_bakery_name))
  RETURNING id INTO v_bakery_id;

  INSERT INTO public.bakery_members (bakery_id, user_id, role, phone, full_name)
  VALUES (v_bakery_id, v_user_id, 'owner', btrim(_phone), btrim(_full_name));

  IF v_code IS NULL THEN
    INSERT INTO public.subscriptions (user_id, bakery_id, status, trial_start, trial_end)
    VALUES (v_user_id, v_bakery_id, 'trial', now(), now() + interval '7 days');
    INSERT INTO public.trial_usage (email, user_id)
    VALUES (v_email, v_user_id)
    ON CONFLICT (email) DO NOTHING;
  ELSE
    UPDATE public.invitation_codes
    SET used = true, used_by = v_user_id, used_at = now()
    WHERE id = v_code_row.id;

    IF v_code_row.plan = 'monthly' THEN
      INSERT INTO public.subscriptions (user_id, bakery_id, status, plan, subscription_start, subscription_end, invitation_code_id)
      VALUES (v_user_id, v_bakery_id, 'active', 'monthly', now(), now() + interval '1 month', v_code_row.id);
    ELSIF v_code_row.plan = 'annual' THEN
      INSERT INTO public.subscriptions (user_id, bakery_id, status, plan, subscription_start, subscription_end, invitation_code_id)
      VALUES (v_user_id, v_bakery_id, 'active', 'annual', now(), now() + interval '1 year', v_code_row.id);
    ELSIF v_trial_used THEN
      INSERT INTO public.subscriptions (user_id, bakery_id, status, trial_start, trial_end, invitation_code_id)
      VALUES (v_user_id, v_bakery_id, 'expired', now(), now(), v_code_row.id);
    ELSE
      INSERT INTO public.subscriptions (user_id, bakery_id, status, trial_start, trial_end, invitation_code_id)
      VALUES (v_user_id, v_bakery_id, 'trial', now(), now() + interval '7 days', v_code_row.id);
      INSERT INTO public.trial_usage (email, user_id)
      VALUES (v_email, v_user_id)
      ON CONFLICT (email) DO NOTHING;
    END IF;
  END IF;

  RETURN v_bakery_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.complete_google_signup(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_google_signup(text, text, text, text) TO authenticated;
