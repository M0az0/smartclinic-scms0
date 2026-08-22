import { supabase } from '../lib/supabase';

export const medicalRecordService = {
  async getMedicalRecords(patientId = null) {
    if (!supabase) return [];
    let query = supabase
      .from('medical_records')
      .select('*, patients(id, user_id, full_name, medical_record_number, email), doctors(id, full_name, specialization)')
      .order('record_date', { ascending: false });

    if (patientId) {
      query = query.eq('patient_id', patientId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching medical records:', error);
      throw error;
    }
    return data ?? [];
  },

  async createMedicalRecord(recordData) {
    if (!supabase) throw new Error('Supabase client unavailable');
    const { data, error } = await supabase
      .from('medical_records')
      .insert([recordData])
      .select('*, patients(full_name), doctors(full_name)')
      .single();

    if (error) throw error;
    return data;
  }
};
