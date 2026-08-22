import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { medicalRecordService } from '../services/medicalRecordService';
import { patientService } from '../services/patientService';
import { doctorService } from '../services/doctorService';
import {
  FileText,
  Plus,
  Search,
  Activity,
  Heart,
  Thermometer,
  Stethoscope,
  X
} from 'lucide-react';

export default function MedicalRecords() {
  const { role, user } = useAuth();
  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [currentPatient, setCurrentPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Modal
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    patient_id: '',
    doctor_id: '',
    diagnosis: '',
    symptoms: '',
    vitals_bp: '120/80',
    vitals_hr: 72,
    vitals_temp: 36.6,
    vitals_spo2: 98,
    clinical_notes: ''
  });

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

      const patientIdParam = (role === 'Patient') ? (patientRec?.id || '00000000-0000-0000-0000-000000000000') : null;

      const [recs, pats, docs] = await Promise.all([
        medicalRecordService.getMedicalRecords(patientIdParam),
        role === 'Patient' ? Promise.resolve([]) : patientService.getPatients(),
        doctorService.getDoctors()
      ]);
      setRecords(recs ?? []);
      setPatients(pats ?? []);
      setDoctors(docs ?? []);
    } catch (err) {
      console.error('Error loading medical records:', err);
      setError('Failed to fetch medical records from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await medicalRecordService.createMedicalRecord(formData);
      setIsAddModalOpen(false);
      await loadData();
    } catch (err) {
      alert(`Error creating record: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRecords = (records ?? []).filter(rec => {
    if (role === 'Patient') {
      if (!currentPatient) return false;
      const isMatch = rec.patient_id === currentPatient.id || rec.patients?.user_id === user?.id;
      if (!isMatch) return false;
    }

    return (rec.patients?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
           (rec.diagnosis || '').toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {role === 'Patient' ? 'My Medical Diagnostic History' : 'Clinical Medical Records'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">Diagnostic notes, vital signs monitoring, and physician progress logs</p>
        </div>

        {role !== 'Patient' && (
          <button
            onClick={() => {
              setFormData({
                patient_id: patients[0]?.id || '',
                doctor_id: doctors[0]?.id || '',
                diagnosis: '',
                symptoms: '',
                vitals_bp: '120/80',
                vitals_hr: 72,
                vitals_temp: 36.6,
                vitals_spo2: 98,
                clinical_notes: ''
              });
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Medical Record</span>
          </button>
        )}
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search records by diagnosis or notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-hidden"
          />
        </div>
      </div>

      {/* Records Feed */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Medical Records...
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs">{error}</div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <FileText className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Medical Records Found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRecords.map((rec) => (
            <div key={rec.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 hover:border-teal-300 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{rec.patients?.full_name}</h3>
                  <div className="text-xs text-slate-500 font-mono">
                    MRN: {rec.patients?.medical_record_number} • Record Date: {rec.record_date}
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-xs font-semibold text-teal-700">Attending: {rec.doctors?.full_name}</span>
                  <div className="text-[10px] text-slate-400">{rec.doctors?.specialization}</div>
                </div>
              </div>

              {/* Vitals Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl text-xs">
                <div className="flex items-center space-x-2">
                  <Heart className="w-4 h-4 text-rose-500" />
                  <div>
                    <span className="text-slate-400 text-[10px] block">BP:</span>
                    <span className="font-mono font-bold text-slate-800">{rec.vitals_bp || '120/80'}</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Activity className="w-4 h-4 text-emerald-500" />
                  <div>
                    <span className="text-slate-400 text-[10px] block">Heart Rate:</span>
                    <span className="font-mono font-bold text-slate-800">{rec.vitals_hr || 72} bpm</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Thermometer className="w-4 h-4 text-amber-500" />
                  <div>
                    <span className="text-slate-400 text-[10px] block">Temp:</span>
                    <span className="font-mono font-bold text-slate-800">{rec.vitals_temp || 36.6} °C</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Stethoscope className="w-4 h-4 text-cyan-500" />
                  <div>
                    <span className="text-slate-400 text-[10px] block">SpO2:</span>
                    <span className="font-mono font-bold text-slate-800">{rec.vitals_spo2 || 98}%</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="font-bold text-slate-800">Primary Diagnosis:</span>
                  <p className="text-teal-800 font-semibold bg-teal-50/60 p-2 rounded-lg border border-teal-100 mt-1">
                    {rec.diagnosis}
                  </p>
                </div>
                <div>
                  <span className="font-bold text-slate-800">Presenting Symptoms:</span>
                  <p className="text-slate-600 mt-0.5">{rec.symptoms}</p>
                </div>
                {rec.clinical_notes && (
                  <div>
                    <span className="font-bold text-slate-800">Physician Notes:</span>
                    <p className="text-slate-600 mt-0.5">{rec.clinical_notes}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Medical Record Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900 text-lg">Create Clinical Record</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRecord} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Patient *</label>
                  <select
                    required
                    value={formData.patient_id}
                    onChange={(e) => setFormData({ ...formData, patient_id: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  >
                    <option value="">-- Choose Patient --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.full_name} ({p.medical_record_number})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Attending Physician *</label>
                  <select
                    required
                    value={formData.doctor_id}
                    onChange={(e) => setFormData({ ...formData, doctor_id: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  >
                    <option value="">-- Choose Doctor --</option>
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.full_name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Diagnosis *</label>
                <input
                  type="text"
                  required
                  value={formData.diagnosis}
                  onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                  placeholder="e.g. Essential Hypertension Grade I"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reported Symptoms *</label>
                <input
                  type="text"
                  required
                  value={formData.symptoms}
                  onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                  placeholder="e.g. Occasional morning headache, mild dizziness"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>

              {/* Vitals Grid */}
              <div className="grid grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Blood Pressure</label>
                  <input
                    type="text"
                    value={formData.vitals_bp}
                    onChange={(e) => setFormData({ ...formData, vitals_bp: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Heart Rate</label>
                  <input
                    type="number"
                    value={formData.vitals_hr}
                    onChange={(e) => setFormData({ ...formData, vitals_hr: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Temp (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.vitals_temp}
                    onChange={(e) => setFormData({ ...formData, vitals_temp: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SpO2 (%)</label>
                  <input
                    type="number"
                    value={formData.vitals_spo2}
                    onChange={(e) => setFormData({ ...formData, vitals_spo2: Number(e.target.value) })}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-center font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinical Assessment & Progress Notes</label>
                <textarea
                  rows={3}
                  value={formData.clinical_notes}
                  onChange={(e) => setFormData({ ...formData, clinical_notes: e.target.value })}
                  placeholder="Detailed physician observations..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-xl shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Saving Record...' : 'Save Medical Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
