-- ============================================================================
-- MIGRATION: Fix Continuity of Care RLS Policies (Patients & Medical Records)
-- SCMS - Smart Clinic Management System
-- ============================================================================

-- 1. Create performance composite index for care relationship lookup
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_patient_status
ON public.appointments (doctor_id, patient_id, status);

-- 2. Create SECURITY DEFINER helper function for checking valid Doctor-Patient care relationship
CREATE OR REPLACE FUNCTION public.has_doctor_patient_relationship(p_patient_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
SELECT EXISTS (
    SELECT 1
    FROM public.appointments a
    JOIN public.doctors d ON d.id = a.doctor_id
    WHERE a.patient_id = p_patient_id
      AND d.profile_id = auth.uid()
      AND a.status IN ('Pending', 'Confirmed', 'Completed')
);
$$;

-- 3. Replace patients SELECT policy with strict Continuity of Care care relationship scoping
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
        AND public.has_doctor_patient_relationship(id)
    )
);

-- 4. Replace medical_records SELECT policy with care relationship scoping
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
        AND public.has_doctor_patient_relationship(patient_id)
    )
);
