-- Preserve the active theme and monotonic version; remove historical snapshots.
DROP TRIGGER IF EXISTS app_branding_record_version ON public.app_branding;
DROP FUNCTION IF EXISTS public.app_branding_record_version();
DROP TABLE IF EXISTS public.app_branding_history;
NOTIFY pgrst, 'reload schema';
