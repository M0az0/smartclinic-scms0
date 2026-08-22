-- ============================================================================
-- MIGRATION: Break-Glass Emergency Access Database Layer
-- SCMS - Smart Clinic Management System
-- ============================================================================

-- 1. CREATE BREAK-GLASS SESSIONS TABLE
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.break_glass_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    doctor_id UUID NOT NULL
        REFERENCES public.doctors(id)
        ON DELETE CASCADE,

    patient_id UUID NOT NULL
        REFERENCES public.patients(id)
        ON DELETE CASCADE,

    reason TEXT NOT NULL
        CHECK (char_length(trim(reason)) >= 15),

    status TEXT NOT NULL DEFAULT 'Active'
        CHECK (status IN ('Active', 'Expired', 'Revoked')),

    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '4 hours'),

    revoked_at TIMESTAMPTZ,
    revoked_by UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CREATE OPTIMIZED INDEX FOR ACTIVE SESSIONS
CREATE INDEX IF NOT EXISTS idx_break_glass_active_session
ON public.break_glass_sessions (doctor_id, patient_id, status, expires_at);

-- 3. ENABLE RLS ON BREAK-GLASS SESSIONS
ALTER TABLE public.break_glass_sessions ENABLE ROW LEVEL SECURITY;

-- 4. RLS POLICIES FOR BREAK-GLASS SESSIONS
DROP POLICY IF EXISTS break_glass_sessions_select ON public.break_glass_sessions;
DROP POLICY IF EXISTS break_glass_sessions_mutation ON public.break_glass_sessions;

-- Read policy: Admins can audit all sessions; Doctors can view their own sessions
CREATE POLICY break_glass_sessions_select
ON public.break_glass_sessions
FOR SELECT
TO authenticated
USING (
    public.is_admin()
    OR doctor_id IN (
        SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
);

-- Direct client mutation (INSERT/UPDATE/DELETE) is BLOCKED for non-admins;
-- Emergency activation occurs strictly via SECURITY DEFINER RPC activate_break_glass()
CREATE POLICY break_glass_sessions_mutation
ON public.break_glass_sessions
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


-- ============================================================================
-- 5. HELPER SECURITY FUNCTION: HAS BREAK-GLASS ACCESS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.has_break_glass_access(p_patient_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
SELECT EXISTS (
    SELECT 1
    FROM public.break_glass_sessions b
    JOIN public.doctors d ON d.id = b.doctor_id
    WHERE b.patient_id = p_patient_id
      AND d.profile_id = auth.uid()
      AND b.status = 'Active'
      AND b.expires_at > NOW()
);
$$;


-- ============================================================================
-- 6. SECURE RPC FUNCTION: ACTIVATE BREAK-GLASS (DOCTOR ONLY)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.activate_break_glass(p_patient_id UUID, p_reason TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_user_email TEXT;
    v_doctor_id UUID;
    v_doctor_name TEXT;
    v_patient_name TEXT;
    v_session_id UUID;
    v_trimmed_reason TEXT := trim(p_reason);
BEGIN
    -- A. VERIFY CALLER IS STRICTLY AN AUTHENTICATED DOCTOR (Admin cannot activate)
    IF NOT public.is_doctor() THEN
        RAISE EXCEPTION 'Forbidden: Only authenticated doctors can activate Break-Glass emergency access.';
    END IF;

    -- B. RESOLVE DOCTOR PROFILE FOR CURRENT AUTHENTICATED USER
    SELECT id, full_name INTO v_doctor_id, v_doctor_name
    FROM public.doctors
    WHERE profile_id = v_user_id;

    IF (v_doctor_id IS NULL) THEN
        RAISE EXCEPTION 'Doctor profile not found for authenticated user.';
    END IF;

    -- C. VALIDATE PATIENT EXISTS
    SELECT full_name INTO v_patient_name
    FROM public.patients
    WHERE id = p_patient_id;

    IF (v_patient_name IS NULL) THEN
        RAISE EXCEPTION 'Patient record % not found.', p_patient_id;
    END IF;

    -- D. VALIDATE REASON LENGTH (MIN 15 NON-WHITESPACE CHARACTERS)
    IF (v_trimmed_reason IS NULL OR char_length(v_trimmed_reason) < 15) THEN
        RAISE EXCEPTION 'Emergency Break-Glass reason must be at least 15 characters long.';
    END IF;

    -- E. RESOLVE CALLER EMAIL FOR AUDIT LOG
    SELECT email INTO v_user_email
    FROM public.profiles
    WHERE id = v_user_id;

    -- F. EXPIRE ANY PREVIOUS ACTIVE SESSIONS FOR THIS DOCTOR & PATIENT
    UPDATE public.break_glass_sessions
    SET status = 'Expired'
    WHERE doctor_id = v_doctor_id
      AND patient_id = p_patient_id
      AND status = 'Active';

    -- G. CREATE NEW ACTIVE EMERGENCY SESSION (EXPIRES IN EXACTLY 4 HOURS)
    INSERT INTO public.break_glass_sessions (
        doctor_id,
        patient_id,
        reason,
        status,
        expires_at
    )
    VALUES (
        v_doctor_id,
        p_patient_id,
        v_trimmed_reason,
        'Active',
        NOW() + INTERVAL '4 hours'
    )
    RETURNING id INTO v_session_id;

    -- H. CREATE IMMUTABLE AUDIT LOG ENTRY ATOMICALLY
    INSERT INTO public.audit_logs (
        user_id,
        user_email,
        action,
        entity_type,
        entity_id,
        details
    )
    VALUES (
        v_user_id,
        v_user_email,
        'BREAK_GLASS_ACTIVATED',
        'Patient',
        p_patient_id::text,
        format('Emergency Break-Glass access activated by Dr. %s for Patient %s (%s). Session ID: %s. Reason: %s', 
            v_doctor_name, v_patient_name, p_patient_id, v_session_id, v_trimmed_reason)
    );

    -- I. BROADCAST URGENT NOTIFICATION TO ALL ADMIN PROFILES ATOMICALLY
    INSERT INTO public.notifications (
        user_id,
        title,
        message,
        type
    )
    SELECT 
        id,
        'URGENT: Emergency Break-Glass Activated',
        format('Dr. %s activated emergency Break-Glass access for Patient %s. Reason: %s', v_doctor_name, v_patient_name, v_trimmed_reason),
        'urgent'
    FROM public.profiles
    WHERE role = 'Admin';

    -- J. RETURN SUCCESSFUL RESPONSE PAYLOAD
    RETURN jsonb_build_object(
        'success', true,
        'session_id', v_session_id,
        'doctor_id', v_doctor_id,
        'patient_id', p_patient_id,
        'patient_name', v_patient_name,
        'status', 'Active',
        'expires_at', (NOW() + INTERVAL '4 hours')
    );
END;
$$;


-- ============================================================================
-- 7. INTEGRATE BREAK-GLASS ACCESS INTO PATIENTS & MEDICAL RECORDS RLS
-- ============================================================================

-- Update patients SELECT policy
DROP POLICY IF EXISTS patients_select ON public.patients;

CREATE POLICY patients_select
ON public.patients
FOR SELECT
TO authenticated
USING (
    public.is_admin()
    OR public.is_receptionist()
    OR user_id = auth.uid()
    OR (
        public.is_doctor()
        AND (
            public.has_doctor_patient_relationship(id)
            OR public.has_break_glass_access(id)
        )
    )
);

-- Update medical_records SELECT policy
DROP POLICY IF EXISTS medical_records_select ON public.medical_records;

CREATE POLICY medical_records_select
ON public.medical_records
FOR SELECT
TO authenticated
USING (
    public.is_admin()
    OR patient_id IN (
        SELECT id
        FROM public.patients
        WHERE user_id = auth.uid()
    )
    OR (
        public.is_doctor()
        AND (
            public.has_doctor_patient_relationship(patient_id)
            OR public.has_break_glass_access(patient_id)
        )
    )
);
