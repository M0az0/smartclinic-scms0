-- ============================================================================
-- SMART CLINIC MANAGEMENT SYSTEM (SCMS)
-- Production Supabase Database - Single SQL File
-- No Demo / Seed Data
-- Authentication + Profiles + RBAC + RLS
-- ============================================================================

-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- ============================================================================
-- 2. PROFILES
-- Links Supabase Auth users to application roles
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,

    role TEXT NOT NULL DEFAULT 'Patient'
        CHECK (role IN ('Admin', 'Receptionist', 'Doctor', 'Patient')),

    phone TEXT,
    avatar_url TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 3. DEPARTMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,

    description TEXT,
    location TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 4. DOCTORS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    profile_id UUID UNIQUE
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    full_name TEXT NOT NULL,

    department_id UUID
        REFERENCES public.departments(id)
        ON DELETE SET NULL,

    specialization TEXT NOT NULL,
    qualification TEXT,

    experience_years INTEGER NOT NULL DEFAULT 0
        CHECK (experience_years >= 0),

    consultation_fee NUMERIC(10,2) NOT NULL DEFAULT 0
        CHECK (consultation_fee >= 0),

    is_available BOOLEAN NOT NULL DEFAULT TRUE,

    working_hours TEXT,

    phone TEXT,
    email TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 5. PATIENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    user_id UUID UNIQUE
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    medical_record_number TEXT NOT NULL UNIQUE,

    full_name TEXT NOT NULL,

    date_of_birth DATE NOT NULL,

    gender TEXT NOT NULL
        CHECK (gender IN ('Male', 'Female', 'Other')),

    phone TEXT NOT NULL,

    email TEXT,

    address TEXT,

    blood_group TEXT
        CHECK (
            blood_group IN
            ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
        ),

    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,

    medical_history_notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 6. APPOINTMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    patient_id UUID NOT NULL
        REFERENCES public.patients(id)
        ON DELETE CASCADE,

    doctor_id UUID NOT NULL
        REFERENCES public.doctors(id)
        ON DELETE CASCADE,

    department_id UUID
        REFERENCES public.departments(id)
        ON DELETE SET NULL,

    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,

    reason TEXT NOT NULL,

    status TEXT NOT NULL DEFAULT 'Pending'
        CHECK (
            status IN
            ('Pending', 'Confirmed', 'Completed', 'Cancelled')
        ),

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Prevent duplicate doctor appointments
CREATE UNIQUE INDEX IF NOT EXISTS
idx_unique_doctor_appointment
ON public.appointments (
    doctor_id,
    appointment_date,
    appointment_time
)
WHERE status <> 'Cancelled';


CREATE INDEX IF NOT EXISTS
idx_appointments_patient
ON public.appointments(patient_id);

CREATE INDEX IF NOT EXISTS
idx_appointments_doctor
ON public.appointments(doctor_id);

CREATE INDEX IF NOT EXISTS
idx_appointments_date
ON public.appointments(appointment_date);

CREATE INDEX IF NOT EXISTS
idx_appointments_doctor_patient_status
ON public.appointments (doctor_id, patient_id, status);


-- ============================================================================
-- 7. MEDICAL RECORDS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.medical_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    patient_id UUID NOT NULL
        REFERENCES public.patients(id)
        ON DELETE CASCADE,

    doctor_id UUID NOT NULL
        REFERENCES public.doctors(id)
        ON DELETE CASCADE,

    appointment_id UUID
        REFERENCES public.appointments(id)
        ON DELETE SET NULL,

    diagnosis TEXT NOT NULL,
    symptoms TEXT NOT NULL,

    vitals_bp TEXT,
    vitals_hr INTEGER,
    vitals_temp NUMERIC(4,1),
    vitals_spo2 INTEGER,

    clinical_notes TEXT,

    record_date DATE NOT NULL DEFAULT CURRENT_DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 8. DRUGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.drugs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    name TEXT NOT NULL UNIQUE,
    generic_name TEXT NOT NULL,

    category TEXT NOT NULL,
    dosage_form TEXT NOT NULL,
    strength TEXT NOT NULL,

    manufacturer TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 9. DRUG INTERACTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.drug_interactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    drug1_id UUID NOT NULL
        REFERENCES public.drugs(id)
        ON DELETE CASCADE,

    drug2_id UUID NOT NULL
        REFERENCES public.drugs(id)
        ON DELETE CASCADE,

    severity TEXT NOT NULL
        CHECK (
            severity IN
            ('Minor', 'Moderate', 'Severe', 'Critical')
        ),

    interaction_description TEXT NOT NULL,

    recommendation TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT unique_drug_pair
        UNIQUE (drug1_id, drug2_id)
);


-- ============================================================================
-- 10. PRESCRIPTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.prescriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    patient_id UUID NOT NULL
        REFERENCES public.patients(id)
        ON DELETE CASCADE,

    doctor_id UUID NOT NULL
        REFERENCES public.doctors(id)
        ON DELETE CASCADE,

    medical_record_id UUID
        REFERENCES public.medical_records(id)
        ON DELETE SET NULL,

    prescription_date DATE NOT NULL DEFAULT CURRENT_DATE,

    status TEXT NOT NULL DEFAULT 'Draft'
        CHECK (
            status IN
            ('Draft', 'Finalized', 'Dispensed', 'Voided')
        ),

    notes TEXT,

    finalized_at TIMESTAMPTZ,
    finalized_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,

    voided_at TIMESTAMPTZ,
    voided_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,

    void_reason TEXT,

    previous_prescription_id UUID
        REFERENCES public.prescriptions(id)
        ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 11. PRESCRIPTION ITEMS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.prescription_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    prescription_id UUID NOT NULL
        REFERENCES public.prescriptions(id)
        ON DELETE CASCADE,

    drug_id UUID NOT NULL
        REFERENCES public.drugs(id)
        ON DELETE RESTRICT,

    dosage TEXT NOT NULL,
    frequency TEXT NOT NULL,
    duration TEXT NOT NULL,

    instructions TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 12. PAYMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    invoice_number TEXT NOT NULL UNIQUE,

    patient_id UUID NOT NULL
        REFERENCES public.patients(id)
        ON DELETE CASCADE,

    appointment_id UUID
        REFERENCES public.appointments(id)
        ON DELETE SET NULL,

    amount NUMERIC(10,2) NOT NULL
        CHECK (amount >= 0),

    payment_method TEXT NOT NULL
        CHECK (
            payment_method IN
            ('Cash', 'Credit Card', 'Insurance', 'Bank Transfer')
        ),

    payment_status TEXT NOT NULL DEFAULT 'Pending'
        CHECK (
            payment_status IN
            ('Paid', 'Pending', 'Refunded')
        ),

    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 13. NOTIFICATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    user_id UUID
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    title TEXT NOT NULL,
    message TEXT NOT NULL,

    type TEXT NOT NULL DEFAULT 'info'
        CHECK (
            type IN
            ('info', 'warning', 'urgent', 'success')
        ),

    is_read BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 14. AUDIT LOGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    user_id UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    user_email TEXT,

    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,

    details TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 14B. BREAK-GLASS EMERGENCY ACCESS SESSIONS
-- ============================================================================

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

CREATE INDEX IF NOT EXISTS idx_break_glass_active_session
ON public.break_glass_sessions (doctor_id, patient_id, status, expires_at);


-- ============================================================================
-- 15. PROJECTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    title TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,

    description TEXT,

    status TEXT NOT NULL DEFAULT 'Planning'
        CHECK (
            status IN
            ('Planning', 'In Progress', 'On Hold', 'Completed')
        ),

    progress_pct INTEGER NOT NULL DEFAULT 0
        CHECK (progress_pct BETWEEN 0 AND 100),

    start_date DATE NOT NULL,
    target_date DATE NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 16. PROJECT TASKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.project_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    project_id UUID
        REFERENCES public.projects(id)
        ON DELETE CASCADE,

    title TEXT NOT NULL,
    description TEXT,

    category TEXT NOT NULL DEFAULT 'Development',

    priority TEXT NOT NULL DEFAULT 'Medium'
        CHECK (
            priority IN
            ('Low', 'Medium', 'High', 'Urgent')
        ),

    status TEXT NOT NULL DEFAULT 'To Do'
        CHECK (
            status IN
            ('Backlog', 'To Do', 'In Progress', 'In Review', 'Done')
        ),

    assignee_name TEXT,

    due_date DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 17. PROJECT MILESTONES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.project_milestones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    project_id UUID
        REFERENCES public.projects(id)
        ON DELETE CASCADE,

    name TEXT NOT NULL,
    description TEXT,

    due_date DATE NOT NULL,

    status TEXT NOT NULL DEFAULT 'Pending'
        CHECK (
            status IN
            ('Pending', 'In Progress', 'Completed', 'Delayed')
        ),

    progress_pct INTEGER NOT NULL DEFAULT 0
        CHECK (progress_pct BETWEEN 0 AND 100),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 18. PROJECT RISKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.project_risks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    project_id UUID
        REFERENCES public.projects(id)
        ON DELETE CASCADE,

    risk_code TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,

    severity TEXT NOT NULL
        CHECK (
            severity IN
            ('Low', 'Medium', 'High', 'Critical')
        ),

    probability TEXT NOT NULL
        CHECK (
            probability IN
            ('Low', 'Medium', 'High')
        ),

    impact TEXT NOT NULL
        CHECK (
            impact IN
            ('Low', 'Medium', 'High')
        ),

    owner TEXT NOT NULL,

    mitigation_plan TEXT,

    status TEXT NOT NULL DEFAULT 'Open'
        CHECK (
            status IN
            ('Open', 'Mitigated', 'Closed')
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 19. PROJECT ACTIVITIES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.project_activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    project_id UUID
        REFERENCES public.projects(id)
        ON DELETE CASCADE,

    user_name TEXT NOT NULL,
    user_role TEXT,

    activity_type TEXT NOT NULL,
    title TEXT NOT NULL,

    details TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 20. PROJECT TEAM MEMBERS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.project_team_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    project_id UUID
        REFERENCES public.projects(id)
        ON DELETE CASCADE,

    member_name TEXT NOT NULL,
    role_title TEXT NOT NULL,

    assigned_tasks_count INTEGER NOT NULL DEFAULT 0,
    completed_tasks_count INTEGER NOT NULL DEFAULT 0,

    workload_pct INTEGER NOT NULL DEFAULT 0
        CHECK (workload_pct BETWEEN 0 AND 100),

    avatar_url TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 21. PROJECT DOCUMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.project_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    project_id UUID
        REFERENCES public.projects(id)
        ON DELETE CASCADE,

    title TEXT NOT NULL,
    document_type TEXT NOT NULL,

    file_size TEXT,

    author_name TEXT NOT NULL,

    version TEXT NOT NULL DEFAULT 'v1.0',

    download_url TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- 22. ROLE FUNCTIONS
-- SECURITY DEFINER prevents RLS recursion
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT role
    FROM public.profiles
    WHERE id = auth.uid()
    LIMIT 1;
$$;


CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT public.get_current_user_role() = 'Admin';
$$;


CREATE OR REPLACE FUNCTION public.is_doctor()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT public.get_current_user_role() = 'Doctor';
$$;


CREATE OR REPLACE FUNCTION public.is_receptionist()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT public.get_current_user_role() = 'Receptionist';
$$;


CREATE OR REPLACE FUNCTION public.is_patient()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT public.get_current_user_role() = 'Patient';
$$;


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
    IF NOT public.is_doctor() THEN
        RAISE EXCEPTION 'Forbidden: Only authenticated doctors can activate Break-Glass emergency access.';
    END IF;

    SELECT id, full_name INTO v_doctor_id, v_doctor_name
    FROM public.doctors
    WHERE profile_id = v_user_id;

    IF (v_doctor_id IS NULL) THEN
        RAISE EXCEPTION 'Doctor profile not found for authenticated user.';
    END IF;

    SELECT full_name INTO v_patient_name
    FROM public.patients
    WHERE id = p_patient_id;

    IF (v_patient_name IS NULL) THEN
        RAISE EXCEPTION 'Patient record % not found.', p_patient_id;
    END IF;

    IF (v_trimmed_reason IS NULL OR char_length(v_trimmed_reason) < 15) THEN
        RAISE EXCEPTION 'Emergency Break-Glass reason must be at least 15 characters long.';
    END IF;

    SELECT email INTO v_user_email
    FROM public.profiles
    WHERE id = v_user_id;

    UPDATE public.break_glass_sessions
    SET status = 'Expired'
    WHERE doctor_id = v_doctor_id
      AND patient_id = p_patient_id
      AND status = 'Active';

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
        format('Emergency Break-Glass access activated by %s for Patient %s (%s). Session ID: %s. Reason: %s', 
            v_doctor_name, v_patient_name, p_patient_id, v_session_id, v_trimmed_reason)
    );

    INSERT INTO public.notifications (
        user_id,
        title,
        message,
        type
    )
    SELECT 
        id,
        'URGENT: Emergency Break-Glass Activated',
        format('%s activated emergency Break-Glass access for Patient %s. Reason: %s', v_doctor_name, v_patient_name, v_trimmed_reason),
        'urgent'
    FROM public.profiles
    WHERE role = 'Admin';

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
-- 23. AUTO-CREATE PROFILE AFTER AUTH SIGNUP
-- New users become Patients by default
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN

    INSERT INTO public.profiles (
        id,
        full_name,
        email,
        role
    )
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data ->> 'full_name',
            'New User'
        ),
        NEW.email,
        'Patient'
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;

END;
$$;


DROP TRIGGER IF EXISTS on_auth_user_created
ON auth.users;


CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();


-- ============================================================================
-- 24. UPDATED_AT FUNCTION
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


DROP TRIGGER IF EXISTS profiles_updated_at
ON public.profiles;


CREATE TRIGGER profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();


DROP TRIGGER IF EXISTS patients_updated_at
ON public.patients;


CREATE TRIGGER patients_updated_at
BEFORE UPDATE ON public.patients
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();


-- ============================================================================
-- 24B. APPOINTMENT SECURITY TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enforce_appointment_date_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF (TG_OP = 'INSERT' AND NEW.appointment_date < CURRENT_DATE) THEN
        RAISE EXCEPTION 'Cannot schedule appointments in the past. Appointment date % must be today or a future date.', NEW.appointment_date;
    END IF;

    IF (TG_OP = 'UPDATE' AND NEW.appointment_date IS DISTINCT FROM OLD.appointment_date AND NEW.appointment_date < CURRENT_DATE) THEN
        RAISE EXCEPTION 'Cannot reschedule appointment to a past date (%).', NEW.appointment_date;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_appointment_date_guard ON public.appointments;

CREATE TRIGGER trg_enforce_appointment_date_guard
BEFORE INSERT OR UPDATE ON public.appointments
FOR EACH ROW
EXECUTE FUNCTION public.enforce_appointment_date_guard();


CREATE OR REPLACE FUNCTION public.enforce_appointment_lifecycle()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF (OLD.status IS NOT DISTINCT FROM NEW.status) THEN
        RETURN NEW;
    END IF;

    IF (OLD.status = 'Completed') THEN
        RAISE EXCEPTION 'Completed appointment % is finalized and cannot be modified or reverted to "%".', OLD.id, NEW.status;
    END IF;

    IF (OLD.status = 'Cancelled') THEN
        RAISE EXCEPTION 'Cancelled appointment % cannot be reopened or changed to "%".', OLD.id, NEW.status;
    END IF;

    IF (OLD.status = 'Pending') THEN
        IF (NEW.status NOT IN ('Confirmed', 'Cancelled')) THEN
            RAISE EXCEPTION 'Invalid status transition for appointment % from "Pending" to "%". Allowed: Confirmed, Cancelled.', OLD.id, NEW.status;
        END IF;
    END IF;

    IF (OLD.status = 'Confirmed') THEN
        IF (NEW.status NOT IN ('Completed', 'Cancelled')) THEN
            RAISE EXCEPTION 'Invalid status transition for appointment % from "Confirmed" to "%". Allowed: Completed, Cancelled.', OLD.id, NEW.status;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_appointment_lifecycle ON public.appointments;

CREATE TRIGGER trg_enforce_appointment_lifecycle
BEFORE UPDATE ON public.appointments
FOR EACH ROW
EXECUTE FUNCTION public.enforce_appointment_lifecycle();


CREATE OR REPLACE FUNCTION public.audit_appointment_lifecycle()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_user_email TEXT;
    v_action TEXT;
    v_details TEXT;
BEGIN
    IF (v_user_id IS NOT NULL) THEN
        SELECT email INTO v_user_email FROM public.profiles WHERE id = v_user_id;
    END IF;

    IF (TG_OP = 'INSERT') THEN
        v_action := 'APPOINTMENT_CREATED';
        v_details := format('Appointment %s created for Patient ID %s with Doctor ID %s on %s at %s. Status: %s',
            NEW.id, NEW.patient_id, NEW.doctor_id, NEW.appointment_date, NEW.appointment_time, NEW.status);
    ELSIF (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status) THEN
        IF (NEW.status = 'Confirmed') THEN
            v_action := 'APPOINTMENT_CONFIRMED';
        ELSIF (NEW.status = 'Completed') THEN
            v_action := 'APPOINTMENT_COMPLETED';
        ELSIF (NEW.status = 'Cancelled') THEN
            v_action := 'APPOINTMENT_CANCELLED';
        ELSE
            v_action := 'APPOINTMENT_UPDATED';
        END IF;

        v_details := format('Appointment %s status changed from "%s" to "%s".', NEW.id, OLD.status, NEW.status);
    ELSE
        RETURN NEW;
    END IF;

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
        v_action,
        'Appointment',
        NEW.id::text,
        v_details
    );

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_appointment_lifecycle ON public.appointments;

CREATE TRIGGER trg_audit_appointment_lifecycle
AFTER INSERT OR UPDATE ON public.appointments
FOR EACH ROW
EXECUTE FUNCTION public.audit_appointment_lifecycle();


-- ============================================================================
-- 25. ENABLE RLS
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drug_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_risks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_documents ENABLE ROW LEVEL SECURITY;


-- ============================================================================
-- 26. REMOVE OLD POLICIES
-- ============================================================================

DO $$
DECLARE
    policy_record RECORD;
BEGIN

    FOR policy_record IN
        SELECT schemaname, tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
    LOOP

        EXECUTE format(
            'DROP POLICY IF EXISTS %I ON %I.%I',
            policy_record.policyname,
            policy_record.schemaname,
            policy_record.tablename
        );

    END LOOP;

END $$;


-- ============================================================================
-- 27. PROFILES RLS
-- ============================================================================

CREATE POLICY profiles_select
ON public.profiles
FOR SELECT
TO authenticated
USING (
    id = auth.uid()
    OR public.is_admin()
);


CREATE POLICY profiles_insert
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (
    id = auth.uid()
    OR public.is_admin()
);


CREATE POLICY profiles_update
ON public.profiles
FOR UPDATE
TO authenticated
USING (
    id = auth.uid()
    OR public.is_admin()
)
WITH CHECK (
    id = auth.uid()
    OR public.is_admin()
);


CREATE POLICY profiles_delete
ON public.profiles
FOR DELETE
TO authenticated
USING (
    public.is_admin()
);


-- ============================================================================
-- 28. DEPARTMENTS
-- ============================================================================

CREATE POLICY departments_select
ON public.departments
FOR SELECT
TO authenticated
USING (true);


CREATE POLICY departments_admin
ON public.departments
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


-- ============================================================================
-- 29. DOCTORS
-- ============================================================================

CREATE POLICY doctors_select
ON public.doctors
FOR SELECT
TO authenticated
USING (true);


CREATE POLICY doctors_admin
ON public.doctors
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


-- ============================================================================
-- 30. PATIENTS
-- ============================================================================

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


CREATE POLICY patients_insert
ON public.patients
FOR INSERT
TO authenticated
WITH CHECK (
    public.is_admin()
    OR public.is_receptionist()
    OR user_id = auth.uid()
);


CREATE POLICY patients_update
ON public.patients
FOR UPDATE
TO authenticated
USING (
    public.is_admin()
    OR public.is_receptionist()
    OR user_id = auth.uid()
)
WITH CHECK (
    public.is_admin()
    OR public.is_receptionist()
    OR user_id = auth.uid()
);


CREATE POLICY patients_delete
ON public.patients
FOR DELETE
TO authenticated
USING (
    public.is_admin()
);


-- ============================================================================
-- 31. APPOINTMENTS
-- ============================================================================

CREATE POLICY appointments_select
ON public.appointments
FOR SELECT
TO authenticated
USING (
    public.is_admin()
    OR public.is_receptionist()

    OR doctor_id IN (
        SELECT id
        FROM public.doctors
        WHERE profile_id = auth.uid()
    )

    OR patient_id IN (
        SELECT id
        FROM public.patients
        WHERE user_id = auth.uid()
    )
);


CREATE POLICY appointments_insert
ON public.appointments
FOR INSERT
TO authenticated
WITH CHECK (
    public.is_admin()
    OR public.is_receptionist()

    OR patient_id IN (
        SELECT id
        FROM public.patients
        WHERE user_id = auth.uid()
    )
);


CREATE POLICY appointments_update
ON public.appointments
FOR UPDATE
TO authenticated
USING (
    public.is_admin()
    OR public.is_receptionist()

    OR doctor_id IN (
        SELECT id
        FROM public.doctors
        WHERE profile_id = auth.uid()
    )

    OR patient_id IN (
        SELECT id
        FROM public.patients
        WHERE user_id = auth.uid()
    )
)
WITH CHECK (
    public.is_admin()
    OR public.is_receptionist()

    OR doctor_id IN (
        SELECT id
        FROM public.doctors
        WHERE profile_id = auth.uid()
    )

    OR patient_id IN (
        SELECT id
        FROM public.patients
        WHERE user_id = auth.uid()
    )
);


CREATE POLICY appointments_delete
ON public.appointments
FOR DELETE
TO authenticated
USING (
    public.is_admin()
    OR public.is_receptionist()
);


-- ============================================================================
-- 32. MEDICAL RECORDS
-- ============================================================================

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


CREATE POLICY medical_records_insert
ON public.medical_records
FOR INSERT
TO authenticated
WITH CHECK (
    public.is_admin()
    OR public.is_doctor()
);


CREATE POLICY medical_records_update
ON public.medical_records
FOR UPDATE
TO authenticated
USING (
    public.is_admin()
    OR public.is_doctor()
)
WITH CHECK (
    public.is_admin()
    OR public.is_doctor()
);


CREATE POLICY medical_records_delete
ON public.medical_records
FOR DELETE
TO authenticated
USING (
    public.is_admin()
);


-- ============================================================================
-- 32B. BREAK-GLASS SESSIONS RLS
-- ============================================================================

ALTER TABLE public.break_glass_sessions ENABLE ROW LEVEL SECURITY;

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

CREATE POLICY break_glass_sessions_mutation
ON public.break_glass_sessions
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


-- ============================================================================
-- 33. DRUGS
-- ============================================================================

CREATE POLICY drugs_select
ON public.drugs
FOR SELECT
TO authenticated
USING (true);


CREATE POLICY drugs_admin
ON public.drugs
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


-- ============================================================================
-- 34. DRUG INTERACTIONS
-- ============================================================================

CREATE POLICY drug_interactions_select
ON public.drug_interactions
FOR SELECT
TO authenticated
USING (true);


CREATE POLICY drug_interactions_admin
ON public.drug_interactions
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


-- ============================================================================
-- 35. PRESCRIPTIONS
-- ============================================================================

CREATE POLICY prescriptions_select
ON public.prescriptions
FOR SELECT
TO authenticated
USING (
    public.is_admin()
    OR public.is_receptionist()
    OR patient_id IN (
        SELECT id FROM public.patients WHERE user_id = auth.uid()
    )
    OR (
        public.is_doctor()
        AND public.has_doctor_patient_relationship(patient_id)
    )
);


CREATE POLICY prescriptions_insert
ON public.prescriptions
FOR INSERT
TO authenticated
WITH CHECK (
    (public.is_admin() OR public.is_doctor())
    AND status = 'Draft'
);


CREATE POLICY prescriptions_update
ON public.prescriptions
FOR UPDATE
TO authenticated
USING (
    public.is_admin()
    OR (
        public.is_doctor()
        AND doctor_id IN (SELECT id FROM public.doctors WHERE profile_id = auth.uid())
    )
)
WITH CHECK (
    public.is_admin()
    OR (
        public.is_doctor()
        AND doctor_id IN (SELECT id FROM public.doctors WHERE profile_id = auth.uid())
    )
);


CREATE POLICY prescriptions_delete
ON public.prescriptions
FOR DELETE
TO authenticated
USING (
    status = 'Draft'
    AND (
        public.is_admin()
        OR (
            public.is_doctor()
            AND doctor_id IN (SELECT id FROM public.doctors WHERE profile_id = auth.uid())
        )
    )
);


-- ============================================================================
-- 36. PRESCRIPTION ITEMS
-- ============================================================================

CREATE POLICY prescription_items_select
ON public.prescription_items
FOR SELECT
TO authenticated
USING (
    public.is_admin()
    OR public.is_receptionist()
    OR prescription_id IN (
        SELECT id FROM public.prescriptions
        WHERE patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid())
           OR (public.is_doctor() AND public.has_doctor_patient_relationship(patient_id))
    )
);


CREATE POLICY prescription_items_insert
ON public.prescription_items
FOR INSERT
TO authenticated
WITH CHECK (
    (public.is_admin() OR public.is_doctor())
    AND prescription_id IN (SELECT id FROM public.prescriptions WHERE status = 'Draft')
);


CREATE POLICY prescription_items_update
ON public.prescription_items
FOR UPDATE
TO authenticated
USING (
    (public.is_admin() OR public.is_doctor())
    AND prescription_id IN (SELECT id FROM public.prescriptions WHERE status = 'Draft')
)
WITH CHECK (
    (public.is_admin() OR public.is_doctor())
    AND prescription_id IN (SELECT id FROM public.prescriptions WHERE status = 'Draft')
);


CREATE POLICY prescription_items_delete
ON public.prescription_items
FOR DELETE
TO authenticated
USING (
    (public.is_admin() OR public.is_doctor())
    AND prescription_id IN (SELECT id FROM public.prescriptions WHERE status = 'Draft')
);


-- ============================================================================
-- 37. PAYMENTS
-- ============================================================================

CREATE POLICY payments_select
ON public.payments
FOR SELECT
TO authenticated
USING (
    public.is_admin()
    OR public.is_receptionist()
    OR public.is_doctor()

    OR patient_id IN (
        SELECT id
        FROM public.patients
        WHERE user_id = auth.uid()
    )
);


CREATE POLICY payments_insert
ON public.payments
FOR INSERT
TO authenticated
WITH CHECK (
    public.is_admin()
    OR public.is_receptionist()
);


CREATE POLICY payments_update
ON public.payments
FOR UPDATE
TO authenticated
USING (
    public.is_admin()
    OR public.is_receptionist()
)
WITH CHECK (
    public.is_admin()
    OR public.is_receptionist()
);


CREATE POLICY payments_delete
ON public.payments
FOR DELETE
TO authenticated
USING (
    public.is_admin()
);


-- ============================================================================
-- 38. NOTIFICATIONS
-- ============================================================================

CREATE POLICY notifications_select
ON public.notifications
FOR SELECT
TO authenticated
USING (
    user_id = auth.uid()
    OR public.is_admin()
);


CREATE POLICY notifications_insert
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = auth.uid()
    OR public.is_admin()
);


CREATE POLICY notifications_update
ON public.notifications
FOR UPDATE
TO authenticated
USING (
    user_id = auth.uid()
    OR public.is_admin()
)
WITH CHECK (
    user_id = auth.uid()
    OR public.is_admin()
);


CREATE POLICY notifications_delete
ON public.notifications
FOR DELETE
TO authenticated
USING (
    user_id = auth.uid()
    OR public.is_admin()
);


-- ============================================================================
-- 39. AUDIT LOGS
-- ============================================================================

CREATE POLICY audit_logs_select
ON public.audit_logs
FOR SELECT
TO authenticated
USING (
    public.is_admin()
);


CREATE POLICY audit_logs_insert
ON public.audit_logs
FOR INSERT
TO authenticated
WITH CHECK (
    public.is_admin()
);


-- ============================================================================
-- 40. PROJECT MANAGEMENT
-- Admin only
-- ============================================================================

CREATE POLICY projects_admin
ON public.projects
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


CREATE POLICY project_tasks_admin
ON public.project_tasks
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


CREATE POLICY project_milestones_admin
ON public.project_milestones
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


CREATE POLICY project_risks_admin
ON public.project_risks
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


CREATE POLICY project_activities_admin
ON public.project_activities
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


CREATE POLICY project_team_members_admin
ON public.project_team_members
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


CREATE POLICY project_documents_admin
ON public.project_documents
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


-- ============================================================================
-- 41. GRANTS
-- ============================================================================

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON ALL TABLES IN SCHEMA public
TO authenticated;

GRANT USAGE, SELECT
ON ALL SEQUENCES IN SCHEMA public
TO authenticated;


-- ============================================================================
-- 42. FUNCTION SECURITY
-- ============================================================================

REVOKE ALL ON FUNCTION public.get_current_user_role()
FROM PUBLIC;

REVOKE ALL ON FUNCTION public.is_admin()
FROM PUBLIC;

REVOKE ALL ON FUNCTION public.is_doctor()
FROM PUBLIC;

REVOKE ALL ON FUNCTION public.is_receptionist()
FROM PUBLIC;

REVOKE ALL ON FUNCTION public.is_patient()
FROM PUBLIC;


GRANT EXECUTE ON FUNCTION public.get_current_user_role()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_doctor()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_receptionist()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_patient()
TO authenticated;


-- ============================================================================
-- END OF SCMS PRODUCTION DATABASE
-- ============================================================================