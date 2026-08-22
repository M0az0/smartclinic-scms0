import { supabase } from '../lib/supabase';

export const breakGlassService = {
  // 1. Activate Emergency Break-Glass Access via Supabase RPC
  async activateBreakGlass(patientId, reason) {
    if (!supabase) throw new Error('Supabase client is unavailable.');

    const trimmedReason = (reason || '').trim();
    if (trimmedReason.length < 15) {
      throw new Error('Emergency Break-Glass reason must be at least 15 characters long.');
    }

    const { data, error } = await supabase.rpc('activate_break_glass', {
      p_patient_id: patientId,
      p_reason: trimmedReason
    });

    if (error) {
      console.error('Error activating Break-Glass access:', error);
      throw new Error(error.message || 'Failed to activate emergency Break-Glass access.');
    }

    return data;
  },

  // 2. Fetch Active Break-Glass Sessions for Current Doctor
  async getMyBreakGlassSessions() {
    if (!supabase) return [];

    const { data, error } = await supabase
      .from('break_glass_sessions')
      .select('*, patients(id, full_name, medical_record_number)')
      .eq('status', 'Active')
      .gt('expires_at', new Date().toISOString());

    if (error) {
      console.error('Error fetching active Break-Glass sessions:', error);
      return [];
    }

    return data ?? [];
  },

  // 3. Fetch All Active Break-Glass Sessions (Admin/Audit view)
  async getActiveBreakGlassSessions() {
    if (!supabase) return [];

    const { data, error } = await supabase
      .from('break_glass_sessions')
      .select('*, patients(id, full_name, medical_record_number), doctors(id, full_name)')
      .eq('status', 'Active')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching all active Break-Glass sessions:', error);
      return [];
    }

    return data ?? [];
  },

  // 4. Fetch Break-Glass Audit History for a Specific Patient
  async getBreakGlassHistory(patientId) {
    if (!supabase || !patientId) return [];

    const { data, error } = await supabase
      .from('break_glass_sessions')
      .select('*, doctors(id, full_name, specialization)')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching Break-Glass history:', error);
      return [];
    }

    return data ?? [];
  }
};
