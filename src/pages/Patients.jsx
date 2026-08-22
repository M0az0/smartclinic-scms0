import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { patientService } from '../services/patientService';
import { breakGlassService } from '../services/breakGlassService';
import {
  Users,
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  Calendar,
  Phone,
  Mail,
  Heart,
  FileText,
  CreditCard,
  X,
  AlertCircle,
  Activity,
  Check,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Zap,
  Clock
} from 'lucide-react';

export default function Patients() {
  const { role, user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [currentPatient, setCurrentPatient] = useState(null);
  const [activeBreakGlassSessions, setActiveBreakGlassSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState('All');
  const [bloodFilter, setBloodFilter] = useState('All');

  // Modals & Drawers
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [deletingPatient, setDeletingPatient] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [selectedPatientDetails, setSelectedPatientDetails] = useState(null);
  const [activeTab, setActiveTab] = useState('demographics');
  const [submitting, setSubmitting] = useState(false);

  // Break-Glass Emergency Modal State
  const [breakGlassTargetPatient, setBreakGlassTargetPatient] = useState(null);
  const [breakGlassReason, setBreakGlassReason] = useState('');
  const [breakGlassError, setBreakGlassError] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    full_name: '',
    date_of_birth: '',
    gender: 'Male',
    phone: '',
    email: '',
    address: '',
    blood_group: 'O+',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    medical_history_notes: ''
  });

  useEffect(() => {
    loadPatients();
  }, [role, user]);

  const loadPatients = async () => {
    setLoading(true);
    setError(null);
    try {
      let patientRec = null;
      if (user) {
        patientRec = await patientService.getPatientByUserId(user.id);
        setCurrentPatient(patientRec);
      }

      const [patsData, bgSessions] = await Promise.all([
        patientService.getPatients(),
        role === 'Doctor' ? breakGlassService.getMyBreakGlassSessions() : Promise.resolve([])
      ]);

      setPatients(patsData ?? []);
      setActiveBreakGlassSessions(bgSessions ?? []);
    } catch (err) {
      console.error('Error loading patients:', err);
      setError('Failed to fetch patient records from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    if (role !== 'Admin' && role !== 'Receptionist') return;
    setFormData({
      full_name: '',
      date_of_birth: '',
      gender: 'Male',
      phone: '',
      email: '',
      address: '',
      blood_group: 'O+',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      medical_history_notes: ''
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (patient) => {
    if (role !== 'Admin' && role !== 'Receptionist') return;
    setEditingPatient(patient);
    setFormData({
      full_name: patient.full_name || '',
      date_of_birth: patient.date_of_birth || '',
      gender: patient.gender || 'Male',
      phone: patient.phone || '',
      email: patient.email || '',
      address: patient.address || '',
      blood_group: patient.blood_group || 'O+',
      emergency_contact_name: patient.emergency_contact_name || '',
      emergency_contact_phone: patient.emergency_contact_phone || '',
      medical_history_notes: patient.medical_history_notes || ''
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (role !== 'Admin' && role !== 'Receptionist') {
      alert('Forbidden: Your role is not authorized to register or update patient demographic profiles.');
      return;
    }
    setSubmitting(true);
    setSuccessMessage(null);
    try {
      if (editingPatient) {
        await patientService.updatePatient(editingPatient.id, formData);
        setSuccessMessage(`Patient record for ${formData.full_name} updated successfully.`);
      } else {
        await patientService.createPatient(formData);
        setSuccessMessage(`New patient ${formData.full_name} registered successfully.`);
      }
      setIsAddModalOpen(false);
      setEditingPatient(null);
      await loadPatients();
    } catch (err) {
      alert(`Error saving patient: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePatient = async () => {
    if (!deletingPatient || role !== 'Admin') return;
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await patientService.deletePatient(deletingPatient.id);
      setSuccessMessage(`Patient record "${deletingPatient.full_name}" (${deletingPatient.medical_record_number}) deleted successfully.`);
      setDeletingPatient(null);
      await loadPatients();
    } catch (err) {
      setError(`Failed to delete patient: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewPatient = async (patient) => {
    setSelectedPatient(patient);
    setActiveTab('demographics');
    try {
      const details = await patientService.getPatientById(patient.id);
      setSelectedPatientDetails(details);
    } catch (err) {
      console.error('Error fetching patient details:', err);
    }
  };

  // Break-Glass Activation Handler
  const handleOpenBreakGlassModal = (patient) => {
    if (role !== 'Doctor') return;
    setBreakGlassTargetPatient(patient);
    setBreakGlassReason('');
    setBreakGlassError(null);
  };

  const handleConfirmBreakGlass = async (e) => {
    e.preventDefault();
    if (!breakGlassTargetPatient) return;

    const trimmedReason = breakGlassReason.trim();
    if (trimmedReason.length < 15) {
      setBreakGlassError('Reason must be at least 15 non-whitespace characters long.');
      return;
    }

    setSubmitting(true);
    setBreakGlassError(null);
    try {
      await breakGlassService.activateBreakGlass(breakGlassTargetPatient.id, trimmedReason);
      setSuccessMessage(`Emergency Break-Glass access activated for Patient ${breakGlassTargetPatient.full_name}. (Expires in 4 hours)`);
      setBreakGlassTargetPatient(null);
      setBreakGlassReason('');
      await loadPatients();
    } catch (err) {
      console.error('Break-Glass Activation Error:', err);
      setBreakGlassError(err.message || 'Failed to activate Break-Glass emergency access.');
    } finally {
      setSubmitting(false);
    }
  };

  // Enforce strict Patient role isolation
  const filteredPatients = (patients ?? []).filter((p) => {
    if (role === 'Patient') {
      if (!currentPatient) return false;
      return p.id === currentPatient.id || p.user_id === user?.id;
    }

    const matchesSearch =
      (p.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.medical_record_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.phone || '').includes(searchTerm);

    const matchesGender = genderFilter === 'All' || p.gender === genderFilter;
    const matchesBlood = bloodFilter === 'All' || p.blood_group === bloodFilter;

    return matchesSearch && matchesGender && matchesBlood;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {role === 'Patient' ? 'My Patient Profile' : 'Patient Management'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">Directory of patient medical profiles & clinical histories</p>
        </div>

        {/* Register New Patient Action (Strictly for Admin & Receptionist roles) */}
        {(role === 'Admin' || role === 'Receptionist') && (
          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-md shadow-teal-900/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register New Patient</span>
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

      {/* Filter & Search Toolbar */}
      {role !== 'Patient' && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by Patient Name, MRN code, or phone number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center space-x-3">
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:outline-hidden"
            >
              <option value="All">All Genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>

            <select
              value={bloodFilter}
              onChange={(e) => setBloodFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:outline-hidden"
            >
              <option value="All">All Blood Types</option>
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Patient Data Table */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Patient Directory...
        </div>
      ) : filteredPatients.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <Users className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Patient Records Found</p>
          {role === 'Patient' && <p className="text-xs text-slate-400">Your account is not linked to a clinical patient record.</p>}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-4">Medical Record #</th>
                  <th className="p-4">Patient Name</th>
                  <th className="p-4">DOB / Gender</th>
                  <th className="p-4">Contact Phone</th>
                  <th className="p-4">Blood Group</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPatients.map((patient) => {
                  const activeBgSession = activeBreakGlassSessions.find(s => s.patient_id === patient.id);

                  return (
                    <tr key={patient.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 font-mono font-bold text-slate-900">
                        {patient.medical_record_number}
                        {activeBgSession && (
                          <span className="block mt-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 w-max">
                            ⚡ Emergency Active
                          </span>
                        )}
                      </td>
                      <td className="p-4 font-semibold text-slate-800">
                        {patient.full_name}
                        {patient.email && <div className="text-[10px] text-slate-400 font-normal">{patient.email}</div>}
                      </td>
                      <td className="p-4 text-slate-600">
                        {patient.date_of_birth}
                        <span className="text-[10px] text-slate-400 block font-medium">{patient.gender}</span>
                      </td>
                      <td className="p-4 text-slate-600 font-mono">{patient.phone}</td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 bg-rose-50 text-rose-700 font-bold text-[10px] rounded-lg border border-rose-200">
                          {patient.blood_group || 'N/A'}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        {/* View Profile Action */}
                        <button
                          onClick={() => handleViewPatient(patient)}
                          className="p-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 rounded-lg transition-colors cursor-pointer"
                          title="View Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Break-Glass Action strictly for Doctor role */}
                        {role === 'Doctor' && !activeBgSession && (
                          <button
                            onClick={() => handleOpenBreakGlassModal(patient)}
                            className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg transition-colors cursor-pointer"
                            title="Emergency Break-Glass Access"
                          >
                            <ShieldAlert className="w-4 h-4 text-amber-600" />
                          </button>
                        )}

                        {/* Edit Record Action strictly for Admin & Receptionist roles */}
                        {(role === 'Admin' || role === 'Receptionist') && (
                          <button
                            onClick={() => handleOpenEditModal(patient)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                            title="Edit Record"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}

                        {/* Delete Patient Action strictly for Admin users */}
                        {role === 'Admin' && (
                          <button
                            onClick={() => setDeletingPatient(patient)}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg transition-colors cursor-pointer"
                            title="Delete Patient Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Break-Glass Emergency Access Modal (DOCTOR ONLY) */}
      {breakGlassTargetPatient && role === 'Doctor' && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-amber-700 border-b border-slate-100 pb-3">
              <div className="p-2.5 bg-amber-100 rounded-xl border border-amber-200">
                <ShieldAlert className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Activate Break-Glass Emergency Access</h3>
                <span className="text-[11px] text-slate-500 font-mono">{breakGlassTargetPatient.full_name} ({breakGlassTargetPatient.medical_record_number})</span>
              </div>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1 text-amber-800">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Emergency Clinical Override Warning</span>
              </div>
              <p className="leading-relaxed text-[11px]">
                Emergency Break-Glass access is intended only for immediate clinical necessity. This action is audited and automatically expires after 4 hours.
              </p>
            </div>

            {breakGlassError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{breakGlassError}</span>
              </div>
            )}

            <form onSubmit={handleConfirmBreakGlass} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Reason for Emergency Access * <span className="text-[10px] text-slate-400 font-normal">(min 15 characters)</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={breakGlassReason}
                  onChange={(e) => setBreakGlassReason(e.target.value)}
                  placeholder="e.g. Patient acute trauma collapse requiring immediate clinical history review..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
                <span className={`text-[10px] block mt-1 ${breakGlassReason.trim().length >= 15 ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                  {breakGlassReason.trim().length} / 15 characters minimum
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setBreakGlassTargetPatient(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || breakGlassReason.trim().length < 15}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-xl text-xs shadow-md disabled:opacity-50 cursor-pointer flex items-center space-x-1"
                >
                  <Zap className="w-4 h-4" />
                  <span>{submitting ? 'Activating Override...' : 'Activate Break-Glass'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Patient Confirmation Modal (ADMIN ONLY) */}
      {deletingPatient && role === 'Admin' && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-600 border-b border-slate-100 pb-3">
              <div className="p-2.5 bg-rose-100 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Confirm Permanent Deletion</h3>
                <span className="text-[11px] text-slate-500 font-mono">{deletingPatient.medical_record_number}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <p className="font-medium text-slate-800">
                Are you sure you want to delete this patient? This action cannot be undone.
              </p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div><strong className="text-slate-700">Patient:</strong> {deletingPatient.full_name}</div>
                <div><strong className="text-slate-700">MRN Code:</strong> {deletingPatient.medical_record_number}</div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setDeletingPatient(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeletePatient}
                disabled={submitting}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs shadow-md disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Patient Modal (ADMIN & RECEPTIONIST ONLY) */}
      {(isAddModalOpen || editingPatient) && (role === 'Admin' || role === 'Receptionist') && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto scrollbar-thin">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900 text-lg">
                {editingPatient ? 'Edit Patient Record' : 'Register New Patient'}
              </h2>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingPatient(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    placeholder="e.g. Johnathon Davis"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender *</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="e.g. +1 (555) 111-2233"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Blood Group</label>
                  <select
                    value={formData.blood_group}
                    onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden font-mono"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. patient@example.com"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Residential Address</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="e.g. 742 Evergreen Terrace"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Emergency Contact Name</label>
                  <input
                    type="text"
                    value={formData.emergency_contact_name}
                    onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                    placeholder="e.g. Mary Davis"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Emergency Contact Phone</label>
                  <input
                    type="text"
                    value={formData.emergency_contact_phone}
                    onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                    placeholder="e.g. +1 (555) 111-9999"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Medical History Notes</label>
                <textarea
                  rows={3}
                  value={formData.medical_history_notes}
                  onChange={(e) => setFormData({ ...formData, medical_history_notes: e.target.value })}
                  placeholder="Known allergies, chronic conditions, past surgeries..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingPatient(null);
                  }}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-xl shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Saving Record...' : editingPatient ? 'Update Patient' : 'Register Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Patient Detail Drawer */}
      {selectedPatient && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto scrollbar-thin">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white font-bold text-lg flex items-center justify-center shadow-md">
                  {selectedPatient.full_name?.charAt(0) || 'P'}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selectedPatient.full_name}</h2>
                  <span className="text-xs font-mono text-teal-600 font-bold">{selectedPatient.medical_record_number}</span>
                </div>
              </div>
              <button onClick={() => setSelectedPatient(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs Header */}
            <div className="flex space-x-2 border-b border-slate-100 pb-2 text-xs font-semibold">
              <button
                onClick={() => setActiveTab('demographics')}
                className={`px-3 py-1.5 rounded-xl transition-all ${activeTab === 'demographics' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                Demographics
              </button>
              <button
                onClick={() => setActiveTab('appointments')}
                className={`px-3 py-1.5 rounded-xl transition-all ${activeTab === 'appointments' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                Appointments ({(selectedPatientDetails?.appointments ?? []).length})
              </button>
              <button
                onClick={() => setActiveTab('records')}
                className={`px-3 py-1.5 rounded-xl transition-all ${activeTab === 'records' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                Medical History ({(selectedPatientDetails?.medical_records ?? []).length})
              </button>
              <button
                onClick={() => setActiveTab('prescriptions')}
                className={`px-3 py-1.5 rounded-xl transition-all ${activeTab === 'prescriptions' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                Prescriptions ({(selectedPatientDetails?.prescriptions ?? []).length})
              </button>
            </div>

            {/* Tab Content */}
            {activeTab === 'demographics' && (
              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl">
                <div><span className="text-slate-400 font-medium">Date of Birth:</span> <span className="font-semibold text-slate-800">{selectedPatient.date_of_birth}</span></div>
                <div><span className="text-slate-400 font-medium">Gender:</span> <span className="font-semibold text-slate-800">{selectedPatient.gender}</span></div>
                <div><span className="text-slate-400 font-medium">Phone:</span> <span className="font-semibold text-slate-800 font-mono">{selectedPatient.phone}</span></div>
                <div><span className="text-slate-400 font-medium">Email:</span> <span className="font-semibold text-slate-800">{selectedPatient.email || 'N/A'}</span></div>
                <div><span className="text-slate-400 font-medium">Blood Group:</span> <span className="font-semibold text-rose-700">{selectedPatient.blood_group || 'N/A'}</span></div>
                <div><span className="text-slate-400 font-medium">Address:</span> <span className="font-semibold text-slate-800">{selectedPatient.address || 'N/A'}</span></div>
                <div><span className="text-slate-400 font-medium">Emergency Contact:</span> <span className="font-semibold text-slate-800">{selectedPatient.emergency_contact_name} ({selectedPatient.emergency_contact_phone})</span></div>
                <div className="col-span-2 border-t border-slate-200 pt-2 mt-2">
                  <span className="text-slate-400 font-medium block mb-1">Medical Notes:</span>
                  <p className="text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">{selectedPatient.medical_history_notes || 'No historical medical notes recorded.'}</p>
                </div>
              </div>
            )}

            {activeTab === 'appointments' && (
              <div className="space-y-2 text-xs">
                {(selectedPatientDetails?.appointments ?? []).length === 0 ? (
                  <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-xl">No appointment history.</div>
                ) : (
                  (selectedPatientDetails?.appointments ?? []).map(app => (
                    <div key={app.id} className="p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-800">{app.doctors?.full_name}</span>
                        <div className="text-[10px] text-slate-500">{app.reason}</div>
                      </div>
                      <span className="font-mono text-slate-700">{app.appointment_date} @ {app.appointment_time}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'records' && (
              <div className="space-y-2 text-xs">
                {(selectedPatientDetails?.medical_records ?? []).length === 0 ? (
                  <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-xl">No medical records diagnostic entries.</div>
                ) : (
                  (selectedPatientDetails?.medical_records ?? []).map(rec => (
                    <div key={rec.id} className="p-3 bg-slate-50 rounded-xl space-y-1">
                      <div className="font-bold text-slate-800">{rec.diagnosis}</div>
                      <div className="text-[11px] text-slate-600">Symptoms: {rec.symptoms}</div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'prescriptions' && (
              <div className="space-y-2 text-xs">
                {(selectedPatientDetails?.prescriptions ?? []).length === 0 ? (
                  <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-xl">No issued prescriptions.</div>
                ) : (
                  (selectedPatientDetails?.prescriptions ?? []).map(presc => (
                    <div key={presc.id} className="p-3 bg-slate-50 rounded-xl space-y-1">
                      <div className="font-bold text-slate-800">Prescribed by {presc.doctors?.full_name}</div>
                      <div className="text-[10px] text-emerald-600 font-semibold">{presc.status} • {presc.prescription_date}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
