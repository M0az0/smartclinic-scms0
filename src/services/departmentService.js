import { supabase } from '../lib/supabase';

export const departmentService = {
  async getDepartments() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('departments')
      .select('*, doctors(id, full_name, is_available)')
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching departments:', error);
      throw error;
    }
    return data ?? [];
  }
};
