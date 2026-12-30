-- ==============================================================================
-- AXIOM — Student Self-Service Resume CRUD, Metadata Columns & Hardened RLS
-- Migration: 20261230_student_resume_crud_and_rls.sql
-- ==============================================================================

-- 1. Idempotently extend public.students with resume file metadata & analysis JSON
ALTER TABLE public.students
    ADD COLUMN IF NOT EXISTS resume_file_size BIGINT,
    ADD COLUMN IF NOT EXISTS resume_mime_type TEXT,
    ADD COLUMN IF NOT EXISTS resume_updated_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS resume_analysis JSONB;

-- Ensure core RLS is enabled on public.students and student self-service policies exist
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'students' AND policyname = 'Students can insert own profile'
    ) THEN
        CREATE POLICY "Students can insert own profile" ON public.students
        FOR INSERT TO authenticated
        WITH CHECK (user_id = auth.uid() OR public.get_user_role(auth.uid()) = 'admin');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'students' AND policyname = 'Students can update own profile'
    ) THEN
        CREATE POLICY "Students can update own profile" ON public.students
        FOR UPDATE TO authenticated
        USING (user_id = auth.uid() OR public.get_user_role(auth.uid()) = 'admin')
        WITH CHECK (user_id = auth.uid() OR public.get_user_role(auth.uid()) = 'admin');
    END IF;
END $$;

-- 2. Configure private 'resumes' Storage bucket (PDF, DOCX, DOC up to 10 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'resumes',
    'resumes',
    false,
    10485760,
    ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword'
    ]::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword'
    ]::text[];

-- 3. Preserve Phase 6 scoped read access while supporting folder & legacy student paths
CREATE OR REPLACE FUNCTION public.can_access_resume_file(
    p_user_id UUID,
    p_file_name TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, storage, pg_temp
AS $$
DECLARE
    v_role TEXT;
    v_user_company TEXT;
BEGIN
    SELECT role::text, company INTO v_role, v_user_company FROM public.users WHERE id = p_user_id;

    -- Admin has institutional oversight
    IF v_role = 'admin' THEN
        RETURN TRUE;
    END IF;

    -- Student owns this resume (folder prefix, legacy roll/id prefix, or saved students.resume_url)
    IF EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.user_id = p_user_id
          AND (
              (storage.foldername(p_file_name))[1] = p_user_id::text
              OR p_file_name ~~ (s.user_id::text || '%')
              OR p_file_name ~~ (s.id::text || '%')
              OR storage.filename(p_file_name) ~~ (s.user_id::text || '%')
              OR storage.filename(p_file_name) ~~ (s.id::text || '%')
              OR (s.roll_number IS NOT NULL AND s.roll_number <> '' AND storage.filename(p_file_name) ~~ (s.roll_number || '%'))
              OR (s.resume_url IS NOT NULL AND s.resume_url <> '' AND (s.resume_url = p_file_name OR s.resume_url LIKE ('%' || p_file_name)))
          )
    ) THEN
        RETURN TRUE;
    END IF;

    -- Recruiter: strictly only if candidate applied to recruiter's company
    IF v_role = 'recruiter' AND v_user_company IS NOT NULL AND v_user_company <> '' THEN
        RETURN EXISTS (
            SELECT 1 FROM public.applications a
            WHERE (
                a.company_name = v_user_company
                OR a.company_id IN (SELECT c.id FROM public.companies c WHERE c.name ILIKE v_user_company)
            )
            AND (
                a.student_resume_url = p_file_name
                OR a.student_resume_url ILIKE ('%' || storage.filename(p_file_name))
                OR storage.filename(p_file_name) ILIKE ('%' || a.student_resume_url)
                OR EXISTS (
                    SELECT 1 FROM public.students s
                    WHERE (s.id = a.student_id OR s.user_id = a.student_id)
                      AND (
                          p_file_name ~~ (s.user_id::text || '%')
                          OR p_file_name ~~ (s.id::text || '%')
                          OR storage.filename(p_file_name) ~~ (s.id::text || '%')
                          OR (s.roll_number IS NOT NULL AND s.roll_number <> '' AND storage.filename(p_file_name) ~~ (s.roll_number || '%'))
                      )
                )
            )
        );
    END IF;

    RETURN FALSE;
END;
$$;

REVOKE ALL ON FUNCTION public.can_access_resume_file(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_access_resume_file(UUID, TEXT) TO authenticated, service_role;

-- 4. Owner-only helper for UPDATE/DELETE on storage.objects (never lets recruiters delete student resumes)
CREATE OR REPLACE FUNCTION public.is_resume_file_owner(
    p_user_id UUID,
    p_file_name TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, storage, pg_temp
AS $$
BEGIN
    IF public.get_user_role(p_user_id) = 'admin' THEN
        RETURN TRUE;
    END IF;

    IF (storage.foldername(p_file_name))[1] = p_user_id::text
       OR p_file_name ~~ (p_user_id::text || '%') THEN
        RETURN TRUE;
    END IF;

    RETURN EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.user_id = p_user_id
          AND (
              p_file_name ~~ (s.id::text || '%')
              OR storage.filename(p_file_name) ~~ (s.id::text || '%')
              OR (s.roll_number IS NOT NULL AND s.roll_number <> '' AND storage.filename(p_file_name) ~~ (s.roll_number || '%'))
              OR (s.resume_url IS NOT NULL AND s.resume_url <> '' AND (s.resume_url = p_file_name OR s.resume_url LIKE ('%' || p_file_name)))
          )
    );
END;
$$;

REVOKE ALL ON FUNCTION public.is_resume_file_owner(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_resume_file_owner(UUID, TEXT) TO authenticated, service_role;

-- 5. Hardened Storage Policies on storage.objects ('resumes' bucket)
DROP POLICY IF EXISTS "Authorized users read resumes" ON storage.objects;
CREATE POLICY "Authorized users read resumes"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'resumes'
        AND (
            owner = auth.uid()
            OR (storage.foldername(name))[1] = auth.uid()::text
            OR name ~~ (auth.uid()::text || '%')
            OR public.can_access_resume_file(auth.uid(), name)
        )
    );

DROP POLICY IF EXISTS "Students and authenticated upload resumes" ON storage.objects;
CREATE POLICY "Students and authenticated upload resumes"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'resumes'
        AND auth.uid() IS NOT NULL
        AND (
            (storage.foldername(name))[1] = auth.uid()::text
            OR name ~~ (auth.uid()::text || '%')
            OR public.get_user_role(auth.uid()) = 'admin'
        )
    );

DROP POLICY IF EXISTS "Users update own resumes" ON storage.objects;
CREATE POLICY "Users update own resumes"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'resumes'
        AND (
            owner = auth.uid()
            OR public.is_resume_file_owner(auth.uid(), name)
        )
    )
    WITH CHECK (
        bucket_id = 'resumes'
        AND (
            owner = auth.uid()
            OR public.is_resume_file_owner(auth.uid(), name)
        )
    );

DROP POLICY IF EXISTS "Users delete own resumes" ON storage.objects;
CREATE POLICY "Users delete own resumes"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'resumes'
        AND (
            owner = auth.uid()
            OR public.is_resume_file_owner(auth.uid(), name)
        )
    );
