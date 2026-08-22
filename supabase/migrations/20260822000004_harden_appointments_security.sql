-- ============================================================================
-- MIGRATION: Harden Appointments Security & Lifecycle
-- SCMS - Smart Clinic Management System
-- ============================================================================

-- 1. PAST DATE CHECK FUNCTION & TRIGGER FOR NEW / UPDATED APPOINTMENTS
CREATE OR REPLACE FUNCTION public.enforce_appointment_date_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Prevent inserting appointments in the past
    IF (TG_OP = 'INSERT' AND NEW.appointment_date < CURRENT_DATE) THEN
        RAISE EXCEPTION 'Cannot schedule appointments in the past. Appointment date % must be today or a future date.', NEW.appointment_date;
    END IF;

    -- Prevent updating appointment date to a past date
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


-- ============================================================================
-- 2. STATUS LIFECYCLE MONOTONICITY TRIGGER
-- Pending -> Confirmed -> Completed
-- Pending / Confirmed -> Cancelled
-- Completed / Cancelled are terminal states
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enforce_appointment_lifecycle()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Ignore if status did not change
    IF (OLD.status IS NOT DISTINCT FROM NEW.status) THEN
        RETURN NEW;
    END IF;

    -- A. Terminal state: Completed
    IF (OLD.status = 'Completed') THEN
        RAISE EXCEPTION 'Completed appointment % is finalized and cannot be modified or reverted to "%".', OLD.id, NEW.status;
    END IF;

    -- B. Terminal state: Cancelled
    IF (OLD.status = 'Cancelled') THEN
        RAISE EXCEPTION 'Cancelled appointment % cannot be reopened or changed to "%".', OLD.id, NEW.status;
    END IF;

    -- C. Valid transitions from Pending
    IF (OLD.status = 'Pending') THEN
        IF (NEW.status NOT IN ('Confirmed', 'Cancelled')) THEN
            RAISE EXCEPTION 'Invalid status transition for appointment % from "Pending" to "%". Allowed: Confirmed, Cancelled.', OLD.id, NEW.status;
        END IF;
    END IF;

    -- D. Valid transitions from Confirmed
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


-- ============================================================================
-- 3. AUDIT LOGGING TRIGGER FOR APPOINTMENT LIFECYCLE
-- ============================================================================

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
