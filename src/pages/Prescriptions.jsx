import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { prescriptionService } from '../services/prescriptionService';
import { patientService } from '../services/patientService';
import { doctorService } from '../services/doctorService';
import {
  Pill,
  Plus,
  Search,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Trash2,
  X,
  FileText,
  Edit2,
  CheckCheck,
  Ban,
  Clock,
  UserCheck,
  AlertCircle
} from 'lucide-react';

export default function Prescriptions() {
  const { role, user, profile } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [availableDrugs, setAvailableDrugs] = useState([]);
  const [currentPatient, setCurrentPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals & Action States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPrescription, setEditingPrescription] = useState(null);
  const [finalizingPrescription, setFinalizingPrescription] = useState(null);
  const [voidingPrescription, setVoidingPrescription] = useState(null);
  const [deletingDraft, setDeletingDraft] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [interactionWarnings, setInteractionWarnings] = useState([]);
  const [voidReasonInput, setVoidReasonInput] = useState('');

  // Form State for Create / Edit Draft
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [prescriptionNotes, setPrescriptionNotes] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);

  useEffect(() => {
    loadData();
  }, [role, user]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      let patientRec = null;
      if (role === 'Patient' && user) {
        patientRec = await patientService.getPatientByUserId(user.id);
        setCurrentPatient(patientRec);
      }

      const patientIdParam = role === 'Patient' ? (patientRec?.id || '00000000-0000-0000-0000-000000000000') : null;

      const [prescs, pats, docs, drugs] = await Promise.all([
        prescriptionService.getPrescriptions(patientIdParam),
        role === 'Patient' ? Promise.resolve([]) : patientService.getPatients(),
        doctorService.getDoctors(),
        prescriptionService.getDrugs()
      ]);
      setPrescriptions(prescs ?? []);
      setPatients(pats ?? []);
      setDoctors(docs ?? []);
      setAvailableDrugs(drugs ?? []);
    } catch (err) {
      console.error('Error loading prescriptions:', err);
      setError('Failed to fetch prescription records from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  // Open Modal for Create Draft
  const handleOpenCreateModal = () => {
    setEditingPrescription(null);
    setPatientId(patients[0]?.id || '');
    const currentDoctorRec = doctors.find(d => d.profile_id === user?.id) || doctors[0];
    setDoctorId(currentDoctorRec?.id || '');
    setPrescriptionNotes('');
    setSelectedItems([]);
    setInteractionWarnings([]);
    setIsModalOpen(true);
  };

  // Open Modal for Edit Draft
  const handleOpenEditModal = (presc) => {
    if (presc.status !== 'Draft') return;
    setEditingPrescription(presc);
    setPatientId(presc.patient_id || '');
    setDoctorId(presc.doctor_id || '');
    setPrescriptionNotes(presc.notes || '');

    const formattedItems = (presc.prescription_items ?? []).map(item => ({
      drug_id: item.drug_id,
      dosage: item.dosage,
      frequency: item.frequency,
      duration: item.duration,
      instructions: item.instructions || ''
    }));

    setSelectedItems(formattedItems);
    checkInteractions(formattedItems);
    setIsModalOpen(true);
  };

  const handleAddItem = () => {
    if (availableDrugs.length === 0) return;
    const firstDrug = availableDrugs[0];
    const newItems = [
      ...selectedItems,
      { drug_id: firstDrug.id, dosage: '1 tablet', frequency: 'Twice daily', duration: '7 days', instructions: 'Take after meals' }
    ];
    setSelectedItems(newItems);
    checkInteractions(newItems);
  };

  const handleRemoveItem = (index) => {
    const newItems = selectedItems.filter((_, i) => i !== index);
    setSelectedItems(newItems);
    checkInteractions(newItems);
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...selectedItems];
    updated[index][field] = value;
    setSelectedItems(updated);
    if (field === 'drug_id') {
      checkInteractions(updated);
    }
  };

  const checkInteractions = async (items) => {
    const drugIds = items.map(item => item.drug_id).filter(Boolean);
    if (drugIds.length < 2) {
      setInteractionWarnings([]);
      return;
    }
    const conflicts = await prescriptionService.checkDrugInteractions(drugIds);
    setInteractionWarnings(conflicts);
  };

  // Submit Handler (Create Draft OR Update Draft)
  const handleSaveDraftSubmit = async (e) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      alert('Please add at least one medication to the prescription.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      if (editingPrescription) {
        await prescriptionService.updateDraftPrescription(
          editingPrescription.id,
          { patient_id: patientId, doctor_id: doctorId, notes: prescriptionNotes },
          selectedItems
        );
        setSuccessMessage('Draft prescription updated successfully.');
      } else {
        await prescriptionService.createPrescription(
          { patient_id: patientId, doctor_id: doctorId, notes: prescriptionNotes },
          selectedItems
        );
        setSuccessMessage('New prescription draft created successfully.');
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      console.error('Save Draft Error:', err);
      setError(err.message || 'Failed to save draft prescription.');
    } finally {
      setSubmitting(false);
    }
  };

  // Finalize & Sign Handler
  const handleConfirmFinalize = async () => {
    if (!finalizingPrescription) return;
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await prescriptionService.finalizePrescription(finalizingPrescription.id);
      setSuccessMessage(`Prescription for ${finalizingPrescription.patients?.full_name} has been Finalized & Signed!`);
      setFinalizingPrescription(null);
      await loadData();
    } catch (err) {
      console.error('Finalization Error:', err);
      setError(err.message || 'Failed to finalize prescription.');
    } finally {
      setSubmitting(false);
    }
  };

  // Void Prescription Handler
  const handleConfirmVoid = async (e) => {
    e.preventDefault();
    if (!voidingPrescription) return;
    if (!voidReasonInput.trim()) {
      alert('A valid void reason is required.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await prescriptionService.voidPrescription(voidingPrescription.id, voidReasonInput);
      setSuccessMessage(`Prescription for ${voidingPrescription.patients?.full_name} has been permanently Voided.`);
      setVoidingPrescription(null);
      setVoidReasonInput('');
      await loadData();
    } catch (err) {
      console.error('Void Error:', err);
      setError(err.message || 'Failed to void prescription.');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Draft Handler
  const handleConfirmDeleteDraft = async () => {
    if (!deletingDraft) return;
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await prescriptionService.deleteDraftPrescription(deletingDraft.id);
      setSuccessMessage('Draft prescription deleted.');
      setDeletingDraft(null);
      await loadData();
    } catch (err) {
      console.error('Delete Draft Error:', err);
      setError(err.message || 'Failed to delete draft prescription.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredPrescriptions = (prescriptions ?? []).filter(presc => {
    if (role === 'Patient') {
      if (!currentPatient) return false;
      const isMatch = presc.patient_id === currentPatient.id || presc.patients?.user_id === user?.id;
      if (!isMatch) return false;
    }

    const matchesSearch =
      (presc.patients?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (presc.doctors?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || presc.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {role === 'Patient' ? 'My Medical Prescriptions' : 'Prescriptions & Drug Safety'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">Lifecycle control (Draft $\rightarrow$ Finalized $\rightarrow$ Voided) & Drug interaction checker</p>
        </div>

        {(role === 'Admin' || role === 'Doctor') && (
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-md shadow-teal-900/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Draft Prescription</span>
          </button>
        )}
      </div>

      {/* Success Notification Banner */}
      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold">{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-600 hover:text-rose-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Status Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by Patient Name or Prescribing Physician..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <label className="text-slate-500 font-medium">Status Filter:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:outline-hidden"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Finalized">Finalized</option>
            <option value="Dispensed">Dispensed</option>
            <option value="Voided">Voided</option>
          </select>
        </div>
      </div>

      {/* Prescriptions List Cards */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Prescriptions...
        </div>
      ) : filteredPrescriptions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <Pill className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Prescriptions Found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPrescriptions.map((presc) => {
            const isDraft = presc.status === 'Draft';
            const isFinalized = presc.status === 'Finalized';
            const isDispensed = presc.status === 'Dispensed';
            const isVoided = presc.status === 'Voided';

            return (
              <div key={presc.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-teal-200 transition-all space-y-4">
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center space-x-3">
                      <span className="font-bold text-slate-900 text-base">{presc.patients?.full_name || 'Patient'}</span>
                      <span className="text-xs text-slate-400 font-mono">({presc.patients?.medical_record_number})</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Prescribed by <strong className="text-slate-700">{presc.doctors?.full_name || 'Physician'}</strong> ({presc.doctors?.specialization}) on {presc.prescription_date}
                    </p>
                  </div>

                  {/* Status Badge */}
                  <div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border inline-flex items-center space-x-1.5 ${
                      isDraft ? 'bg-amber-50 text-amber-800 border-amber-200' :
                      isFinalized ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                      isDispensed ? 'bg-cyan-50 text-cyan-800 border-cyan-200' :
                      'bg-rose-50 text-rose-800 border-rose-200'
                    }`}>
                      {isDraft && <Clock className="w-3.5 h-3.5 text-amber-600" />}
                      {isFinalized && <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />}
                      {isDispensed && <Pill className="w-3.5 h-3.5 text-cyan-600" />}
                      {isVoided && <Ban className="w-3.5 h-3.5 text-rose-600" />}
                      <span>{presc.status.toUpperCase()}</span>
                    </span>
                  </div>
                </div>

                {/* Medication Items List */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Prescribed Medications</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(presc.prescription_items ?? []).map((item) => (
                      <div key={item.id} className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl text-xs flex justify-between items-center">
                        <div>
                          <div className="font-bold text-slate-800">
                            {item.drugs?.name} <span className="text-[11px] font-normal text-slate-500">({item.drugs?.strength} - {item.drugs?.dosage_form})</span>
                          </div>
                          <div className="text-[11px] text-teal-700 font-medium mt-0.5">
                            {item.dosage} • {item.frequency} • {item.duration}
                          </div>
                          {item.instructions && <div className="text-[10px] text-slate-400 italic mt-0.5">{item.instructions}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clinical Notes & Metadata */}
                {presc.notes && (
                  <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-700 border border-slate-100">
                    <strong className="text-slate-800 font-semibold block mb-0.5">Clinical Notes:</strong>
                    {presc.notes}
                  </div>
                )}

                {/* Finalized Metadata */}
                {isFinalized && (
                  <div className="p-2.5 bg-emerald-50/60 border border-emerald-200/60 rounded-xl text-[11px] text-emerald-900 flex items-center space-x-2">
                    <CheckCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Finalized & Signed by <strong>{presc.finalizer?.full_name || 'Attending Physician'}</strong> on {new Date(presc.finalized_at || presc.created_at).toLocaleString()}. (Permanently Read-Only)
                    </span>
                  </div>
                )}

                {/* Voided Metadata */}
                {isVoided && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 space-y-1">
                    <div className="flex items-center space-x-2 font-bold text-rose-800">
                      <Ban className="w-4 h-4 text-rose-600" />
                      <span>Voided by {presc.voider?.full_name || 'Authorized User'} on {new Date(presc.voided_at || presc.created_at).toLocaleString()}</span>
                    </div>
                    <div className="text-[11px]">
                      <strong>Void Reason:</strong> {presc.void_reason || 'N/A'}
                    </div>
                  </div>
                )}

                {/* Action Controls Footer */}
                {(role === 'Admin' || role === 'Doctor') && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    {/* Draft Actions */}
                    {isDraft && (
                      <div className="flex items-center space-x-2 w-full justify-between">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleOpenEditModal(presc)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl flex items-center space-x-1.5 transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit Draft</span>
                          </button>

                          <button
                            onClick={() => setDeletingDraft(presc)}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-xl flex items-center space-x-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Draft</span>
                          </button>
                        </div>

                        <button
                          onClick={() => setFinalizingPrescription(presc)}
                          className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl shadow-md flex items-center space-x-1.5 transition-all cursor-pointer"
                        >
                          <CheckCheck className="w-4 h-4" />
                          <span>Finalize & Sign</span>
                        </button>
                      </div>
                    )}

                    {/* Finalized Actions */}
                    {isFinalized && (
                      <div className="flex items-center justify-end w-full">
                        <button
                          onClick={() => setVoidingPrescription(presc)}
                          className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-xl border border-rose-200 flex items-center space-x-1.5 transition-colors cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Void Prescription</span>
                        </button>
                      </div>
                    )}

                    {(isVoided || isDispensed) && (
                      <span className="text-[11px] text-slate-400 font-medium">Record Immutable & Archived</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Draft Prescription Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto scrollbar-thin">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-teal-50 text-teal-600 rounded-xl">
                  <Pill className="w-5 h-5" />
                </div>
                <h2 className="font-bold text-slate-900 text-base">
                  {editingPrescription ? 'Edit Draft Prescription' : 'Create Draft Prescription'}
                </h2>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Interaction Warnings */}
            {interactionWarnings.length > 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs text-amber-900">
                <div className="flex items-center space-x-2 font-bold text-amber-800">
                  <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>Drug Interaction Warnings Detected ({interactionWarnings.length})</span>
                </div>
                <ul className="list-disc pl-5 space-y-1">
                  {interactionWarnings.map((warn) => (
                    <li key={warn.id}>
                      <strong>{warn.drug1?.name}</strong> + <strong>{warn.drug2?.name}</strong>: {warn.interaction_description} ({warn.severity} Severity)
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <form onSubmit={handleSaveDraftSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Patient *</label>
                  <select
                    required
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  >
                    <option value="">-- Select Patient --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.full_name} ({p.medical_record_number})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Attending Physician *</label>
                  <select
                    required
                    value={doctorId}
                    onChange={(e) => setDoctorId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  >
                    <option value="">-- Select Doctor --</option>
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.full_name} ({d.specialization})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Medication Items Section */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Prescribed Medication Items</span>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="px-3 py-1.5 bg-teal-50 text-teal-700 hover:bg-teal-100 font-semibold rounded-xl text-xs inline-flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Medication</span>
                  </button>
                </div>

                {selectedItems.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    No medications added yet. Click "Add Medication" above.
                  </div>
                ) : (
                  selectedItems.map((item, index) => (
                    <div key={index} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={item.drug_id}
                          onChange={(e) => handleItemChange(index, 'drug_id', e.target.value)}
                          className="flex-1 p-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800"
                        >
                          {availableDrugs.map(d => (
                            <option key={d.id} value={d.id}>{d.name} ({d.generic_name}) - {d.strength}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="Dosage (e.g. 500mg)"
                          value={item.dosage}
                          onChange={(e) => handleItemChange(index, 'dosage', e.target.value)}
                          className="p-2 bg-white border border-slate-200 rounded-xl"
                        />
                        <input
                          type="text"
                          placeholder="Frequency (e.g. Twice daily)"
                          value={item.frequency}
                          onChange={(e) => handleItemChange(index, 'frequency', e.target.value)}
                          className="p-2 bg-white border border-slate-200 rounded-xl"
                        />
                        <input
                          type="text"
                          placeholder="Duration (e.g. 7 days)"
                          value={item.duration}
                          onChange={(e) => handleItemChange(index, 'duration', e.target.value)}
                          className="p-2 bg-white border border-slate-200 rounded-xl"
                        />
                      </div>

                      <input
                        type="text"
                        placeholder="Instructions (e.g. Take after meals)"
                        value={item.instructions}
                        onChange={(e) => handleItemChange(index, 'instructions', e.target.value)}
                        className="w-full p-2 bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  ))
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinical Notes</label>
                <textarea
                  rows={2}
                  value={prescriptionNotes}
                  onChange={(e) => setPrescriptionNotes(e.target.value)}
                  placeholder="Additional patient instructions or clinical warnings..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-xl shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Saving Draft...' : editingPrescription ? 'Update Draft' : 'Save as Draft'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Finalize & Sign Confirmation Modal */}
      {finalizingPrescription && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-emerald-600 border-b border-slate-100 pb-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl">
                <CheckCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Finalize & Sign Prescription</h3>
                <span className="text-[11px] text-slate-500">{finalizingPrescription.patients?.full_name}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <p className="font-medium text-slate-800">
                After finalization, this prescription becomes <strong>permanently read-only</strong>. No further modifications to medication items or clinical notes will be allowed.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setFinalizingPrescription(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmFinalize}
                disabled={submitting}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-md disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Finalizing...' : 'Confirm & Sign'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Void Prescription Modal */}
      {voidingPrescription && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-600 border-b border-slate-100 pb-3">
              <div className="p-2.5 bg-rose-100 rounded-xl">
                <Ban className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Void Prescription</h3>
                <span className="text-[11px] text-slate-500">{voidingPrescription.patients?.full_name}</span>
              </div>
            </div>

            <form onSubmit={handleConfirmVoid} className="space-y-4 text-xs">
              <p className="text-slate-600 font-medium">
                Voiding this prescription is permanent. Please provide a mandatory reason for clinical audit logs.
              </p>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Void Reason *</label>
                <textarea
                  required
                  rows={3}
                  value={voidReasonInput}
                  onChange={(e) => setVoidReasonInput(e.target.value)}
                  placeholder="e.g. Clinical correction required, dosage update needed..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => { setVoidingPrescription(null); setVoidReasonInput(''); }}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !voidReasonInput.trim()}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Voiding...' : 'Void Permanently'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Draft Confirmation Modal */}
      {deletingDraft && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-600 border-b border-slate-100 pb-3">
              <div className="p-2.5 bg-rose-100 rounded-xl">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Delete Draft Prescription</h3>
                <span className="text-[11px] text-slate-500">{deletingDraft.patients?.full_name}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              Are you sure you want to delete this unfinalized draft prescription?
            </p>

            <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2 text-xs">
              <button
                type="button"
                onClick={() => setDeletingDraft(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteDraft}
                disabled={submitting}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl shadow-md disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Deleting...' : 'Delete Draft'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
