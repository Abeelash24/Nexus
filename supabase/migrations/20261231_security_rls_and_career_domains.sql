-- ==============================================================================
-- AXIOM — Security RLS Hardening (companies, drive_rounds, interview_slots)
--         & Canonical public.career_domains Schema + RLS
-- Migration: 20261231_security_rls_and_career_domains.sql
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. P0-4: Ensure public.career_domains table & Admin-only write RLS exist
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.career_domains (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Software & Engineering',
    tagline TEXT NOT NULL DEFAULT '',
    avg_ctc_range TEXT NOT NULL DEFAULT '₹6 - 14 LPA',
    target_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    roadmap_phases JSONB NOT NULL DEFAULT '[]'::jsonb,
    skills JSONB NOT NULL DEFAULT '[]'::jsonb,
    mock_prep JSONB NOT NULL DEFAULT '{}'::jsonb,
    projects JSONB NOT NULL DEFAULT '[]'::jsonb,
    certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.career_domains ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "career_domains_select_authenticated" ON public.career_domains;
CREATE POLICY "career_domains_select_authenticated"
    ON public.career_domains FOR SELECT
    TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "career_domains_insert_admin" ON public.career_domains;
CREATE POLICY "career_domains_insert_admin"
    ON public.career_domains FOR INSERT
    TO authenticated
    WITH CHECK (public.get_user_role(auth.uid()) = 'admin');

DROP POLICY IF EXISTS "career_domains_update_admin" ON public.career_domains;
CREATE POLICY "career_domains_update_admin"
    ON public.career_domains FOR UPDATE
    TO authenticated
    USING (public.get_user_role(auth.uid()) = 'admin')
    WITH CHECK (public.get_user_role(auth.uid()) = 'admin');

DROP POLICY IF EXISTS "career_domains_delete_admin" ON public.career_domains;
CREATE POLICY "career_domains_delete_admin"
    ON public.career_domains FOR DELETE
    TO authenticated
    USING (public.get_user_role(auth.uid()) = 'admin');

CREATE INDEX IF NOT EXISTS idx_career_domains_sort ON public.career_domains(sort_order ASC, created_at ASC);

-- ------------------------------------------------------------------------------
-- 2. P0-2: Scope companies_update to owning company recruiter(s) or admin
-- ------------------------------------------------------------------------------
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "companies_update" ON public.companies;
CREATE POLICY "companies_update"
    ON public.companies FOR UPDATE
    TO authenticated
    USING (
        public.get_user_role(auth.uid()) = 'admin'
        OR public.is_recruiter_for_company(auth.uid(), companies.name, companies.id)
    )
    WITH CHECK (
        public.get_user_role(auth.uid()) = 'admin'
        OR public.is_recruiter_for_company(auth.uid(), companies.name, companies.id)
    );

-- ------------------------------------------------------------------------------
-- 3. P0-2: Scope drive_rounds_write to owning drive recruiter(s) or admin
-- ------------------------------------------------------------------------------
ALTER TABLE public.drive_rounds ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "drive_rounds_write" ON public.drive_rounds;
CREATE POLICY "drive_rounds_write"
    ON public.drive_rounds FOR ALL
    TO authenticated
    USING (
        public.get_user_role(auth.uid()) = 'admin'
        OR (
            public.get_user_role(auth.uid()) = 'recruiter'
            AND EXISTS (
                SELECT 1 FROM public.placement_drives pd
                WHERE pd.id = drive_rounds.drive_id
                  AND (
                      pd.created_by = auth.uid()
                      OR public.is_recruiter_for_company(auth.uid(), pd.company_name, pd.company_id)
                  )
            )
        )
    )
    WITH CHECK (
        public.get_user_role(auth.uid()) = 'admin'
        OR (
            public.get_user_role(auth.uid()) = 'recruiter'
            AND EXISTS (
                SELECT 1 FROM public.placement_drives pd
                WHERE pd.id = drive_rounds.drive_id
                  AND (
                      pd.created_by = auth.uid()
                      OR public.is_recruiter_for_company(auth.uid(), pd.company_name, pd.company_id)
                  )
            )
        )
    );

-- ------------------------------------------------------------------------------
-- 4. P0-2: Scope interview_slots_select & interview_slots_write strictly
--    (Students never browse unbooked slots in UI; only booked student, owning
--     company recruiter, or admin may view their respective scheduled slots)
-- ------------------------------------------------------------------------------
ALTER TABLE public.interview_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "interview_slots_select" ON public.interview_slots;
CREATE POLICY "interview_slots_select"
    ON public.interview_slots FOR SELECT
    TO authenticated
    USING (
        public.get_user_role(auth.uid()) = 'admin'
        OR student_id = auth.uid()
        OR student_id = public.get_student_id_by_user(auth.uid())
        OR (
            public.get_user_role(auth.uid()) = 'recruiter'
            AND EXISTS (
                SELECT 1 FROM public.placement_drives pd
                WHERE pd.id = interview_slots.drive_id
                  AND (
                      pd.created_by = auth.uid()
                      OR public.is_recruiter_for_company(auth.uid(), pd.company_name, pd.company_id)
                  )
            )
        )
    );

DROP POLICY IF EXISTS "interview_slots_write" ON public.interview_slots;
CREATE POLICY "interview_slots_write"
    ON public.interview_slots FOR ALL
    TO authenticated
    USING (
        public.get_user_role(auth.uid()) = 'admin'
        OR (
            public.get_user_role(auth.uid()) = 'recruiter'
            AND EXISTS (
                SELECT 1 FROM public.placement_drives pd
                WHERE pd.id = interview_slots.drive_id
                  AND (
                      pd.created_by = auth.uid()
                      OR public.is_recruiter_for_company(auth.uid(), pd.company_name, pd.company_id)
                  )
            )
        )
    )
    WITH CHECK (
        public.get_user_role(auth.uid()) = 'admin'
        OR (
            public.get_user_role(auth.uid()) = 'recruiter'
            AND EXISTS (
                SELECT 1 FROM public.placement_drives pd
                WHERE pd.id = interview_slots.drive_id
                  AND (
                      pd.created_by = auth.uid()
                      OR public.is_recruiter_for_company(auth.uid(), pd.company_name, pd.company_id)
                  )
            )
        )
    );

NOTIFY pgrst, 'reload schema';

COMMIT;
