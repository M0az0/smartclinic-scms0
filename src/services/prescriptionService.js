import { supabase } from '../lib/supabase';

export const prescriptionService = {
  // 1. Fetch Prescriptions with related Patient, Doctor, Finalizer, Voider, and Items
  async getPrescriptions(patientId = null) {
    if (!supabase) return [];
    let query = supabase
      .from('prescriptions')
      .select(`
        *,
        patients(id, user_id, full_name, medical_record_number, email),
        doctors(id, profile_id, full_name, specialization),
        finalizer:finalized_by(id, full_name),
        voider:voided_by(id, full_name),
        prescription_items(*, drugs(id, name, generic_name, strength, dosage_form))
      `)
      .order('created_at', { ascending: false });

    if (patientId) {
      query = query.eq('patient_id', patientId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching prescriptions:', error);
      throw error;
    }
    return data ?? [];
  },

  // 2. Fetch Active Drugs for Prescription Picker
  async getDrugs() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('drugs')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching drugs:', error);
      throw error;
    }
    return data ?? [];
  },

  // 3. Drug Interaction Safety Checker
  async checkDrugInteractions(drugIds = []) {
    if (!supabase || !drugIds || drugIds.length < 2) return [];

    const { data, error } = await supabase
      .from('drug_interactions')
      .select('*, drug1:drug1_id(name), drug2:drug2_id(name)')
      .or(`drug1_id.in.(${drugIds.join(',')}),drug2_id.in.(${drugIds.join(',')})`);

    if (error) {
      console.error('Error checking drug interactions:', error);
      return [];
    }

    const conflicts = (data ?? []).filter(item => 
      drugIds.includes(item.drug1_id) && drugIds.includes(item.drug2_id)
    );

    return conflicts;
  },

  // 4. Create New Prescription (Always starts as 'Draft')
  async createPrescription(headerData, itemsData = []) {
    if (!supabase) throw new Error('Supabase client unavailable');

    const draftPayload = {
      ...headerData,
      status: 'Draft'
    };

    // A. Insert Prescription Header as Draft
    const { data: prescription, error: headerErr } = await supabase
      .from('prescriptions')
      .insert([draftPayload])
      .select()
      .single();

    if (headerErr) {
      console.error('Error creating prescription header:', headerErr);
      throw new Error(headerErr.message || 'Failed to create draft prescription.');
    }

    // B. Insert Prescription Items
    if (itemsData.length > 0) {
      const formattedItems = itemsData.map(item => ({
        prescription_id: prescription.id,
        drug_id: item.drug_id,
        dosage: item.dosage,
        frequency: item.frequency,
        duration: item.duration,
        instructions: item.instructions || ''
      }));

      const { error: itemsErr } = await supabase
        .from('prescription_items')
        .insert(formattedItems);

      if (itemsErr) {
        console.error('Error inserting prescription items:', itemsErr);
        // Rollback draft if items failed
        await supabase.from('prescriptions').delete().eq('id', prescription.id);
        throw new Error(itemsErr.message || 'Failed to attach prescription medication items.');
      }
    }

    return prescription;
  },

  // 5. Update Draft Prescription (Header + Items)
  async updateDraftPrescription(prescriptionId, headerData, itemsData = []) {
    if (!supabase || !prescriptionId) throw new Error('Invalid prescription ID');

    // Update Header
    const { data: updatedHeader, error: headerErr } = await supabase
      .from('prescriptions')
      .update({
        notes: headerData.notes,
        patient_id: headerData.patient_id,
        doctor_id: headerData.doctor_id,
        medical_record_id: headerData.medical_record_id || null
      })
      .eq('id', prescriptionId)
      .eq('status', 'Draft')
      .select()
      .single();

    if (headerErr) {
      console.error('Error updating draft prescription header:', headerErr);
      throw new Error(headerErr.message || 'Failed to update draft prescription.');
    }

    // Replace Items: Delete old items & insert new items
    await supabase.from('prescription_items').delete().eq('prescription_id', prescriptionId);

    if (itemsData.length > 0) {
      const formattedItems = itemsData.map(item => ({
        prescription_id: prescriptionId,
        drug_id: item.drug_id,
        dosage: item.dosage,
        frequency: item.frequency,
        duration: item.duration,
        instructions: item.instructions || ''
      }));

      const { error: itemsErr } = await supabase
        .from('prescription_items')
        .insert(formattedItems);

      if (itemsErr) {
        console.error('Error updating prescription items:', itemsErr);
        throw new Error(itemsErr.message || 'Failed to update prescription medication items.');
      }
    }

    return updatedHeader;
  },

  // 6. Finalize & Sign Prescription (Draft -> Finalized)
  async finalizePrescription(prescriptionId) {
    if (!supabase || !prescriptionId) throw new Error('Invalid prescription ID');

    const { data, error } = await supabase
      .from('prescriptions')
      .update({ status: 'Finalized' })
      .eq('id', prescriptionId)
      .eq('status', 'Draft')
      .select()
      .single();

    if (error) {
      console.error('Error finalizing prescription:', error);
      throw new Error(error.message || 'Failed to finalize and sign prescription.');
    }

    return data;
  },

  // 7. Void Finalized Prescription with Mandatory Reason (Finalized -> Voided)
  async voidPrescription(prescriptionId, voidReason) {
    if (!supabase || !prescriptionId) throw new Error('Invalid prescription ID');
    if (!voidReason || !voidReason.trim()) {
      throw new Error('A non-empty void reason is required to void a finalized prescription.');
    }

    const { data, error } = await supabase
      .from('prescriptions')
      .update({
        status: 'Voided',
        void_reason: voidReason.trim()
      })
      .eq('id', prescriptionId)
      .eq('status', 'Finalized')
      .select()
      .single();

    if (error) {
      console.error('Error voiding prescription:', error);
      throw new Error(error.message || 'Failed to void prescription.');
    }

    return data;
  },

  // 8. Delete Draft Prescription
  async deleteDraftPrescription(prescriptionId) {
    if (!supabase || !prescriptionId) throw new Error('Invalid prescription ID');

    const { error } = await supabase
      .from('prescriptions')
      .delete()
      .eq('id', prescriptionId)
      .eq('status', 'Draft');

    if (error) {
      console.error('Error deleting draft prescription:', error);
      throw new Error(error.message || 'Failed to delete draft prescription.');
    }

    return true;
  }
};
