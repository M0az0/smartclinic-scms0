import { supabase } from '../lib/supabase';

export const patientService = {
  async getPatients() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('patients')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching patients:', error);
      throw error;
    }
    return data ?? [];
  },

  async getPatientById(id) {
    if (!supabase || !id) return null;
    const { data, error } = await supabase
      .from('patients')
      .select(`
        *,
        appointments(*, doctors(full_name, specialization)),
        medical_records(*, doctors(full_name)),
        prescriptions(*, doctors(full_name), prescription_items(*, drugs(name, strength))),
        payments(*)
      `)
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching patient details:', error);
      throw error;
    }
    return data;
  },

  async getPatientByUserId(userId) {
    if (!supabase || !userId) return null;
    const { data, error } = await supabase
      .from('patients')
      .select(`
        *,
        appointments(*, doctors(full_name, specialization)),
        medical_records(*, doctors(full_name)),
        prescriptions(*, doctors(full_name), prescription_items(*, drugs(name, strength))),
        payments(*)
      `)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching patient profile by user id:', error);
      return null;
    }
    return data;
  },

  async createPatient(patientData) {
    if (!supabase) throw new Error('Supabase client unavailable');
    
    // Auto-generate MRN if not provided
    const mrn = patientData.medical_record_number || `MRN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    
    const payload = {
      ...patientData,
      medical_record_number: mrn
    };

    const { data, error } = await supabase
      .from('patients')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updatePatient(id, patientData) {
    if (!supabase || !id) throw new Error('Invalid update request');
    const { data, error } = await supabase
      .from('patients')
      .update(patientData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deletePatient(id) {
    if (!supabase || !id) throw new Error('Invalid delete request');
    const { error } = await supabase
      .from('patients')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  }
};
