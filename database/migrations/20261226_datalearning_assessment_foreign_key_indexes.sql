-- Applied and verified against the DataLearning production Supabase project on 2026-12-26.
-- Supporting indexes only: no data mutation, access-policy or foreign-key changes.
SET LOCAL lock_timeout = '3s';
CREATE INDEX IF NOT EXISTS dalp_capstone_certificate_fk_idx ON public.capstone_submissions(certificate_id);
CREATE INDEX IF NOT EXISTS dalp_capstone_reviewer_fk_idx ON public.capstone_submissions(reviewed_by);
CREATE INDEX IF NOT EXISTS dalp_certificate_submission_fk_idx ON public.certificates(capstone_submission_id);
