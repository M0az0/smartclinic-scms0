import { supabase } from '../lib/supabase';

export const paymentService = {
  async getPayments(patientId = null) {
    if (!supabase) return [];

    let query = supabase
      .from('payments')
      .select(
        '*, patients(id, user_id, full_name, medical_record_number, email), appointments(appointment_date, reason)'
      )
      .order('payment_date', { ascending: false });

    if (patientId) {
      query = query.eq('patient_id', patientId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching payments:', error);
      throw error;
    }

    return data ?? [];
  },

  async createPayment(paymentData) {
    if (!supabase) {
      throw new Error('Supabase client unavailable');
    }

    const invoiceNo =
      paymentData.invoice_number ||
      `INV-${new Date().getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;

    const { data, error } = await supabase
      .from('payments')
      .insert([
        {
          ...paymentData,
          invoice_number: invoiceNo
        }
      ])
      .select('*, patients(full_name)')
      .single();

    if (error) {
      console.error('Error creating payment:', error);
      throw error;
    }

    return data;
  },

  async updateStatus(id, paymentStatus) {
    if (!supabase || !id) {
      throw new Error('Invalid payment ID');
    }

    const { data, error } = await supabase
      .from('payments')
      .update({ payment_status: paymentStatus })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating payment status:', error);
      throw error;
    }

    return data;
  }
};