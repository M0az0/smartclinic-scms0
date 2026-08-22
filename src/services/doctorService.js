import { supabase } from '../lib/supabase';
import { adminService } from './adminService';

export const doctorService = {
  async getDoctors() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('doctors')
      .select('*, departments(id, name, code)')
      .order('full_name', { ascending: true });

    if (error) {
      console.error('Error fetching doctors:', error);
      throw error;
    }
    return data ?? [];
  },

  async getDoctorById(id) {
    if (!supabase || !id) return null;
    const { data, error } = await supabase
      .from('doctors')
      .select('*, departments(id, name, code), appointments(*, patients(full_name, medical_record_number))')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  async createDoctor(doctorData) {
    return adminService.createDoctor(doctorData);
  },

  async updateDoctor(id, doctorData) {
    return adminService.updateDoctor(id, doctorData);
  },

  async updateAvailability(id, isAvailable) {
    if (!supabase || !id) throw new Error('Invalid doctor ID');
    const { data, error } = await supabase
      .from('doctors')
      .update({ is_available: isAvailable })
      .eq('id', id)
      .select('*, departments(id, name, code)')
      .single();

    if (error) throw error;
    return data;
  }
};
