import { supabase } from '../lib/supabase';

export const adminService = {
  // 1. Create a Doctor via Supabase Edge Function 'create-doctor' (Admin Only, No Client Signup Fallback)
  async createDoctor(doctorData) {
    if (!supabase) throw new Error('Supabase client is unavailable.');

    const {
      email,
      password,
      full_name,
      phone,
      specialization,
      qualification,
      department_id,
      experience_years,
      consultation_fee,
      working_hours,
      is_available
    } = doctorData;

    if (!email || !password || !full_name || !specialization || !department_id) {
      throw new Error('Please provide all required doctor details (Full Name, Email, Password, Department, Specialization).');
    }

    const { data: edgeData, error: edgeError } = await supabase.functions.invoke('create-doctor', {
      body: doctorData
    });

    if (edgeError) {
      console.error('Edge Function create-doctor error:', edgeError);
      throw new Error(edgeError.message || 'Failed to invoke create-doctor Edge Function.');
    }

    if (edgeData && !edgeData.success && edgeData.error) {
      throw new Error(edgeData.error);
    }

    if (!edgeData?.success || !edgeData?.doctor) {
      throw new Error(edgeData?.error || 'Unexpected response from create-doctor Edge Function.');
    }

    return edgeData.doctor;
  },

  // 2. Update Doctor Record
  async updateDoctor(doctorId, doctorData) {
    if (!supabase || !doctorId) throw new Error('Invalid doctor ID.');

    const { data, error } = await supabase
      .from('doctors')
      .update(doctorData)
      .eq('id', doctorId)
      .select('*, departments(id, name, code)')
      .single();

    if (error) {
      console.error('Error updating doctor:', error);
      throw error;
    }

    if (data?.profile_id) {
      await supabase
        .from('profiles')
        .update({
          full_name: doctorData.full_name || data.full_name,
          phone: doctorData.phone || data.phone,
          email: doctorData.email || data.email
        })
        .eq('id', data.profile_id);
    }

    return data;
  },

  // 3. Create a Receptionist via Supabase Edge Function 'create-receptionist' (Admin Only, No Client Signup Fallback)
  async createReceptionist(receptionistData) {
    if (!supabase) throw new Error('Supabase client is unavailable.');

    const { email, password, full_name, phone } = receptionistData;

    if (!email || !password || !full_name) {
      throw new Error('Please provide Full Name, Email, and Password for the receptionist.');
    }

    const { data: edgeData, error: edgeError } = await supabase.functions.invoke('create-receptionist', {
      body: receptionistData
    });

    if (edgeError) {
      console.error('Edge Function create-receptionist error:', edgeError);
      throw new Error(edgeError.message || 'Failed to invoke create-receptionist Edge Function.');
    }

    if (edgeData && !edgeData.success && edgeData.error) {
      throw new Error(edgeData.error);
    }

    if (!edgeData?.success || !edgeData?.profile) {
      throw new Error(edgeData?.error || 'Unexpected response from create-receptionist Edge Function.');
    }

    return edgeData.profile;
  },

  // 4. Fetch All Receptionists
  async getReceptionists() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'Receptionist')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching receptionists:', error);
      throw error;
    }
    return data ?? [];
  },

  // 5. Fetch All System Users
  async getAllUsers() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching all users:', error);
      throw error;
    }
    return data ?? [];
  },

  // 6. Update Profile
  async updateUserProfile(userId, updateData) {
    if (!supabase || !userId) throw new Error('Invalid user ID.');
    const { data, error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
    return data;
  },

  // 7. Fetch System Audit Logs (Admin Only)
  async getAuditLogs() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      console.error('Error fetching audit logs:', error);
      throw error;
    }
    return data ?? [];
  }
};
