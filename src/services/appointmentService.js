import { supabase } from '../lib/supabase';

export const appointmentService = {
  async getAppointments(patientId = null) {
    if (!supabase) return [];
    let query = supabase
      .from('appointments')
      .select('*, patients(id, user_id, full_name, medical_record_number, email, phone), doctors(id, full_name, specialization, department_id), departments(id, name, code)')
      .order('appointment_date', { ascending: false });

    if (patientId) {
      query = query.eq('patient_id', patientId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching appointments:', error);
      throw error;
    }
    return data ?? [];
  },

  async checkConflict(doctorId, appointmentDate, appointmentTime, excludeId = null) {
    if (!supabase || !doctorId || !appointmentDate || !appointmentTime) return false;
    
    let query = supabase
      .from('appointments')
      .select('id')
      .eq('doctor_id', doctorId)
      .eq('appointment_date', appointmentDate)
      .eq('appointment_time', appointmentTime)
      .neq('status', 'Cancelled');

    if (excludeId) {
      query = query.neq('id', excludeId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error checking appointment conflict:', error);
      return false;
    }

    return (data && data.length > 0);
  },

  async createAppointment(appointmentData) {
    if (!supabase) throw new Error('Supabase client unavailable');

    // 1. Run Conflict Check
    const hasConflict = await this.checkConflict(
      appointmentData.doctor_id,
      appointmentData.appointment_date,
      appointmentData.appointment_time
    );

    if (hasConflict) {
      throw new Error('Scheduling Conflict: Selected doctor already has an active appointment at this date and time.');
    }

    // 2. Insert Appointment
    const { data, error } = await supabase
      .from('appointments')
      .insert([appointmentData])
      .select('*, patients(full_name), doctors(full_name)')
      .single();

    if (error) throw error;
    return data;
  },

  async updateAppointmentStatus(id, status) {
    if (!supabase || !id) throw new Error('Invalid request');
    const { data, error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
