-- ============================================================================
-- MIGRATION: Prescription Immutability & Lifecycle Security
-- SCMS - Smart Clinic Management System
-- ============================================================================

-- 1. ADD LIFECYCLE COLUMNS TO public.prescriptions
ALTER TABLE public.prescriptions
ADD COLUMN IF NOT EXISTS finalized_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS finalized_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS voided_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS voided_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS void_reason TEXT,
ADD COLUMN IF NOT EXISTS previous_prescription_id UUID REFERENCES public.prescriptions(id) ON DELETE SET NULL;

-- 2. MIGRATE EXISTING PRESCRIPTION DATA SAFELY
UPDATE public.prescriptions
SET 
    finalized_at = created_at,
    status = 'Finalized'
WHERE status = 'Active';

UPDATE public.prescriptions
SET 
    finalized_at = created_at,
    status = 'Dispensed'
WHERE status = 'Dispensed';

UPDATE public.prescriptions
SET 
    voided_at = created_at,
    status = 'Voided'
WHERE status = 'Cancelled';

-- 3. DROP OLD STATUS CONSTRAINT AND ADD NEW STATUS CONSTRAINT
ALTER TABLE public.prescriptions
DROP CONSTRAINT IF EXISTS prescriptions_status_check;

ALTER TABLE public.prescriptions
ADD CONSTRAINT prescriptions_status_check
CHECK (status IN ('Draft', 'Finalized', 'Dispensed', 'Voided'));

ALTER TABLE public.prescriptions
ALTER COLUMN status SET DEFAULT 'Draft';


-- ============================================================================
-- 4. PRESCRIPTION IMMUTABILITY TRIGGER FUNCTION
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enforce_prescription_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    current_user_id UUID := auth.uid();
    doc_profile_id UUID;
BEGIN
    -- A. BLOCK DELETION OF FINALIZED, DISPENSED, OR VOIDED PRESCRIPTIONS
    IF (TG_OP = 'DELETE') THEN
        IF (OLD.status IN ('Finalized', 'Dispensed', 'Voided')) THEN
            RAISE EXCEPTION 'Prescription % in status "%" is immutable and cannot be deleted.', OLD.id, OLD.status;
        END IF;
        RETURN OLD;
    END IF;

    IF (TG_OP = 'UPDATE') THEN
        -- B. BLOCK ATTEMPTS TO RETURN TO DRAFT FROM FINALIZED/VOIDED/DISPENSED
        IF (OLD.status IN ('Finalized', 'Dispensed', 'Voided') AND NEW.status = 'Draft') THEN
            RAISE EXCEPTION 'Cannot revert prescription % from "%" back to "Draft".', OLD.id, OLD.status;
        END IF;

        -- C. BLOCK RETURNING TO FINALIZED FROM VOIDED
        IF (OLD.status = 'Voided' AND NEW.status <> 'Voided') THEN
            RAISE EXCEPTION 'Voided prescription % is permanently immutable.', OLD.id;
        END IF;

        -- D. DRAFT -> FINALIZED TRANSITION RULES
        IF (OLD.status = 'Draft' AND NEW.status = 'Finalized') THEN
            NEW.finalized_at := COALESCE(NEW.finalized_at, NOW());
            NEW.finalized_by := COALESCE(NEW.finalized_by, current_user_id);
            
            -- Verify finalizing user is doctor or admin
            SELECT profile_id INTO doc_profile_id
            FROM public.doctors
            WHERE id = NEW.doctor_id;

            IF NOT (public.is_admin() OR (current_user_id IS NOT NULL AND doc_profile_id = current_user_id)) THEN
                RAISE EXCEPTION 'Only the assigned physician or Admin can finalize prescription %.', NEW.id;
            END IF;
            RETURN NEW;
        END IF;

        -- E. FINALIZED -> VOIDED TRANSITION RULES
        IF (OLD.status = 'Finalized' AND NEW.status = 'Voided') THEN
            IF (NEW.void_reason IS NULL OR TRIM(NEW.void_reason) = '') THEN
                RAISE EXCEPTION 'A non-empty void_reason is required to void prescription %.', NEW.id;
            END IF;
            NEW.voided_at := COALESCE(NEW.voided_at, NOW());
            NEW.voided_by := COALESCE(NEW.voided_by, current_user_id);
            RETURN NEW;
        END IF;

        -- F. FINALIZED -> DISPENSED TRANSITION
        IF (OLD.status = 'Finalized' AND NEW.status = 'Dispensed') THEN
            RETURN NEW;
        END IF;

        -- G. BLOCK CLINICAL CONTENT MUTATIONS ON FINALIZED/DISPENSED/VOIDED RECORDS
        IF (OLD.status IN ('Finalized', 'Dispensed', 'Voided')) THEN
            IF (
                OLD.patient_id IS DISTINCT FROM NEW.patient_id OR
                OLD.doctor_id IS DISTINCT FROM NEW.doctor_id OR
                OLD.medical_record_id IS DISTINCT FROM NEW.medical_record_id OR
                OLD.prescription_date IS DISTINCT FROM NEW.prescription_date OR
                OLD.notes IS DISTINCT FROM NEW.notes OR
                OLD.previous_prescription_id IS DISTINCT FROM NEW.previous_prescription_id
            ) THEN
                RAISE EXCEPTION 'Clinical details of prescription % (status: %) are immutable.', OLD.id, OLD.status;
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_prescription_immutability ON public.prescriptions;

CREATE TRIGGER trg_enforce_prescription_immutability
BEFORE UPDATE OR DELETE ON public.prescriptions
FOR EACH ROW
EXECUTE FUNCTION public.enforce_prescription_immutability();


-- ============================================================================
-- 5. PRESCRIPTION ITEMS PROTECTION TRIGGER FUNCTION
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enforce_prescription_item_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    parent_status TEXT;
    target_prescription_id UUID;
BEGIN
    IF (TG_OP = 'DELETE') THEN
        target_prescription_id := OLD.prescription_id;
    ELSE
        target_prescription_id := NEW.prescription_id;
    END IF;

    SELECT status INTO parent_status
    FROM public.prescriptions
    WHERE id = target_prescription_id;

    IF (parent_status IS NULL) THEN
        RAISE EXCEPTION 'Parent prescription % not found.', target_prescription_id;
    END IF;

    IF (parent_status <> 'Draft') THEN
        RAISE EXCEPTION 'Prescription items cannot be % because parent prescription % is "%". Only Draft items can be modified.', 
            TG_OP, target_prescription_id, parent_status;
    END IF;

    IF (TG_OP = 'DELETE') THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_prescription_item_immutability ON public.prescription_items;

CREATE TRIGGER trg_enforce_prescription_item_immutability
BEFORE INSERT OR UPDATE OR DELETE ON public.prescription_items
FOR EACH ROW
EXECUTE FUNCTION public.enforce_prescription_item_immutability();


-- ============================================================================
-- 6. AUDIT LOGGING TRIGGER FUNCTION FOR PRESCRIPTION LIFECYCLE
-- ============================================================================

CREATE OR REPLACE FUNCTION public.audit_prescription_lifecycle()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    acting_user_id UUID := auth.uid();
    acting_email TEXT;
    log_action TEXT;
BEGIN
    IF (acting_user_id IS NOT NULL) THEN
        SELECT email INTO acting_email FROM public.profiles WHERE id = acting_user_id;
    END IF;

    IF (TG_OP = 'INSERT') THEN
        log_action := 'PRESCRIPTION_CREATED';
        INSERT INTO public.audit_logs (user_id, user_email, action, entity_type, entity_id, details)
        VALUES (acting_user_id, acting_email, log_action, 'Prescription', NEW.id::text, 'Created initial draft prescription.');
        RETURN NEW;
    ELSIF (TG_OP = 'UPDATE') THEN
        IF (OLD.status <> NEW.status) THEN
            IF (NEW.status = 'Finalized') THEN
                log_action := 'PRESCRIPTION_FINALIZED';
            ELSIF (NEW.status = 'Voided') THEN
                log_action := 'PRESCRIPTION_VOIDED';
            ELSIF (NEW.status = 'Dispensed') THEN
                log_action := 'PRESCRIPTION_DISPENSED';
            ELSE
                log_action := 'PRESCRIPTION_STATUS_CHANGED';
            END IF;

            INSERT INTO public.audit_logs (user_id, user_email, action, entity_type, entity_id, details)
            VALUES (
                acting_user_id, 
                acting_email, 
                log_action, 
                'Prescription', 
                NEW.id::text, 
                format('Status transitioned from %s to %s. Reason: %s', OLD.status, NEW.status, COALESCE(NEW.void_reason, 'N/A'))
            );
        END IF;
        RETURN NEW;
    ELSIF (TG_OP = 'DELETE') THEN
        log_action := 'PRESCRIPTION_DELETED';
        INSERT INTO public.audit_logs (user_id, user_email, action, entity_type, entity_id, details)
        VALUES (acting_user_id, acting_email, log_action, 'Prescription', OLD.id::text, 'Deleted draft prescription.');
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_prescription_lifecycle ON public.prescriptions;

CREATE TRIGGER trg_audit_prescription_lifecycle
AFTER INSERT OR UPDATE OR DELETE ON public.prescriptions
FOR EACH ROW
EXECUTE FUNCTION public.audit_prescription_lifecycle();


-- ============================================================================
-- 7. REPLACE PRESCRIPTIONS RLS POLICIES
-- ============================================================================

DROP POLICY IF EXISTS prescriptions_select ON public.prescriptions;
DROP POLICY IF EXISTS prescriptions_insert ON public.prescriptions;
DROP POLICY IF EXISTS prescriptions_update ON public.prescriptions;
DROP POLICY IF EXISTS prescriptions_delete ON public.prescriptions;

-- SELECT Policy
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

-- INSERT Policy: Must start as 'Draft'
CREATE POLICY prescriptions_insert
ON public.prescriptions
FOR INSERT
TO authenticated
WITH CHECK (
    (public.is_admin() OR public.is_doctor())
    AND status = 'Draft'
);

-- UPDATE Policy: Doctor can edit own Drafts or transition Finalized -> Voided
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

-- DELETE Policy: Strictly Draft prescriptions only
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
-- 8. REPLACE PRESCRIPTION ITEMS RLS POLICIES
-- ============================================================================

DROP POLICY IF EXISTS prescription_items_select ON public.prescription_items;
DROP POLICY IF EXISTS prescription_items_insert ON public.prescription_items;
DROP POLICY IF EXISTS prescription_items_update ON public.prescription_items;
DROP POLICY IF EXISTS prescription_items_delete ON public.prescription_items;

-- SELECT Policy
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

-- INSERT Policy: Parent prescription must be Draft
CREATE POLICY prescription_items_insert
ON public.prescription_items
FOR INSERT
TO authenticated
WITH CHECK (
    (public.is_admin() OR public.is_doctor())
    AND prescription_id IN (SELECT id FROM public.prescriptions WHERE status = 'Draft')
);

-- UPDATE Policy: Parent prescription must be Draft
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

-- DELETE Policy: Parent prescription must be Draft
CREATE POLICY prescription_items_delete
ON public.prescription_items
FOR DELETE
TO authenticated
USING (
    (public.is_admin() OR public.is_doctor())
    AND prescription_id IN (SELECT id FROM public.prescriptions WHERE status = 'Draft')
);
