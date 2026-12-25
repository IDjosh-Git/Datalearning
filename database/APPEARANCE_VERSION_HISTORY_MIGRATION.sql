-- Additive central settings and immutable history; service-role only.
ALTER TABLE public.app_branding ADD COLUMN IF NOT EXISTS settings jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE TABLE IF NOT EXISTS public.app_branding_history (version bigint PRIMARY KEY,name text NOT NULL,published_at timestamptz NOT NULL DEFAULT now(),snapshot jsonb NOT NULL);
ALTER TABLE public.app_branding_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_branding_history FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.app_branding_history TO service_role;
GRANT SELECT, UPDATE ON public.app_branding TO service_role;
INSERT INTO public.app_branding_history(version,name,snapshot) SELECT version,name,to_jsonb(b)-'id' FROM public.app_branding b WHERE id=1 ON CONFLICT(version) DO NOTHING;
CREATE OR REPLACE FUNCTION public.app_branding_next_version() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN NEW.version:=greatest(NEW.version,OLD.version+1);RETURN NEW;END;$$;
REVOKE ALL ON FUNCTION public.app_branding_next_version() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_branding_next_version() TO service_role;
CREATE OR REPLACE FUNCTION public.app_branding_record_version() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN INSERT INTO public.app_branding_history(version,name,snapshot) VALUES(NEW.version,NEW.name,to_jsonb(NEW)-'id');RETURN NEW;END;$$;
REVOKE ALL ON FUNCTION public.app_branding_record_version() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_branding_record_version() TO service_role;
CREATE OR REPLACE TRIGGER app_branding_next_version BEFORE UPDATE ON public.app_branding FOR EACH ROW EXECUTE FUNCTION public.app_branding_next_version();
CREATE OR REPLACE TRIGGER app_branding_record_version AFTER UPDATE ON public.app_branding FOR EACH ROW EXECUTE FUNCTION public.app_branding_record_version();
NOTIFY pgrst,'reload schema';
