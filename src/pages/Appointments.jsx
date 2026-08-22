import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { appointmentService } from '../services/appointmentService';
import { patientService } from '../services/patientService';
import { doctorService } from '../services/doctorService';
import { departmentService } from '../services/departmentService';
import {
  Calendar as CalendarIcon,
  Plus,
  Search,
  Filter,
  Clock,
  UserCheck,
  User,
  Building2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  X,
  List,
  Grid,
  AlertCircle
} from 'lucide-react';

export default function Appointments() {
  const { role, user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [currentPatient, setCurrentPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // View state
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [doctorFilter, setDoctorFilter] = useState('All');

  // Modal State
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [conflictWarning, setConflictWarning] = useState(null);

  const todayStr = new Date().toISOString().split('T')[0];

  // Form State
  const [formData, setFormData] = useState({
    patient_id: '',
    doctor_id: '',
    department_id: '',
    appointment_date: todayStr,
    appointment_time: '09:00',
    reason: '',
    notes: ''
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

      const [apps, pats, docs, depts] = await Promise.all([
        appointmentService.getAppointments(patientIdParam),
        role === 'Patient' ? Promise.resolve([]) : patientService.getPatients(),
        doctorService.getDoctors(),
        departmentService.getDepartments()
      ]);

      setAppointments(apps ?? []);
      setPatients(pats ?? []);
      setDoctors(docs ?? []);
      setDepartments(depts ?? []);
    } catch (err) {
      console.error('Error loading appointments data:', err);
      setError('Failed to fetch appointment schedules from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorChange = (doctorId) => {
    const selectedDoc = doctors.find(d => d.id === doctorId);
    setFormData(prev => ({
      ...prev,
      doctor_id: doctorId,
      department_id: selectedDoc?.department_id || prev.department_id
    }));
    checkConflictLive(doctorId, formData.appointment_date, formData.appointment_time);
  };

  const checkConflictLive = async (docId, date, time) => {
    if (!docId || !date || !time) return;
    const hasConflict = await appointmentService.checkConflict(docId, date, time);
    if (hasConflict) {
      setConflictWarning('Scheduling Conflict: Selected physician already has an active appointment at this date and time.');
    } else {
      setConflictWarning(null);
    }
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setConflictWarning(null);
    setSuccessMessage(null);
    setError(null);

    try {
      const payload = {
        ...formData,
        patient_id: role === 'Patient' ? currentPatient?.id : formData.patient_id
      };

      if (!payload.patient_id) {
        throw new Error('Patient profile record is missing. Please contact reception.');
      }

      if (payload.appointment_date < todayStr) {
        throw new Error('Appointments cannot be scheduled in the past.');
      }

      await appointmentService.createAppointment(payload);
      setSuccessMessage('Appointment booked successfully.');
      setIsBookModalOpen(false);
      await loadData();
    } catch (err) {
      console.error('Booking Error:', err);
      setConflictWarning(err.message || 'Error booking appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (appointmentId, newStatus) => {
    setError(null);
    setSuccessMessage(null);
    try {
      await appointmentService.updateAppointmentStatus(appointmentId, newStatus);
      setSuccessMessage(`Appointment status updated to "${newStatus}".`);
      await loadData();
    } catch (err) {
      console.error('Status Change Error:', err);
      setError(err.message || 'Error updating appointment status.');
    }
  };

  // Enforce Strict Patient Data Isolation at Frontend level (NO FALLBACK)
  const filteredAppointments = (appointments ?? []).filter(app => {
    if (role === 'Patient') {
      if (!currentPatient) return false;
      const isMatch = app.patient_id === currentPatient.id || app.patients?.user_id === user?.id;
      if (!isMatch) return false;
    }

    const matchesSearch =
      (app.reason || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.patients?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.doctors?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || app.status === statusFilter;
    const matchesDoctor = doctorFilter === 'All' || app.doctor_id === doctorFilter;

    return matchesSearch && matchesStatus && matchesDoctor;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {role === 'Patient' ? 'My Appointments Schedule' : 'Clinical Appointments Management'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">Book, reschedule, and track patient consultation schedules</p>
        </div>

        <div className="flex items-center space-x-3">
          {/* View Toggle */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center space-x-1 border border-slate-200">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${viewMode === 'calendar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              title="Calendar Grid"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => {
              setFormData({
                patient_id: role === 'Patient' ? (currentPatient?.id || '') : (patients[0]?.id || ''),
                doctor_id: doctors[0]?.id || '',
                department_id: doctors[0]?.department_id || '',
                appointment_date: todayStr,
                appointment_time: '09:00',
                reason: '',
                notes: ''
              });
              setConflictWarning(null);
              setIsBookModalOpen(true);
            }}
            className="inline-flex items-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Book Appointment</span>
          </button>
        </div>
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

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search appointment by reason..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-hidden"
          />
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:outline-hidden"
          >
            <option value="All">All Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          {role !== 'Patient' && (
            <select
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:outline-hidden"
            >
              <option value="All">All Doctors</option>
              {doctors.map(d => (
                <option key={d.id} value={d.id}>{d.full_name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Appointments View Content */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Appointments...
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <CalendarIcon className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Appointments Found</p>
          {role === 'Patient' && <p className="text-xs text-slate-400">You currently have no scheduled appointments.</p>}
        </div>
      ) : viewMode === 'list' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-4">Date & Time</th>
                  <th className="p-4">Patient</th>
                  <th className="p-4">Attending Doctor</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Reason</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAppointments.map((app) => {
                  const isPending = app.status === 'Pending';
                  const isConfirmed = app.status === 'Confirmed';
                  const isTerminal = app.status === 'Completed' || app.status === 'Cancelled';

                  return (
                    <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 font-mono font-semibold text-slate-800">
                        {app.appointment_date}
                        <div className="text-[10px] text-teal-600">{app.appointment_time}</div>
                      </td>
                      <td className="p-4 font-semibold text-slate-900">
                        {app.patients?.full_name || 'N/A'}
                        <div className="text-[10px] text-slate-400 font-mono">{app.patients?.medical_record_number}</div>
                      </td>
                      <td className="p-4 text-slate-700">
                        {app.doctors?.full_name || 'Unassigned'}
                        <div className="text-[10px] text-slate-400">{app.doctors?.specialization}</div>
                      </td>
                      <td className="p-4 text-slate-600">{app.departments?.name || 'General'}</td>
                      <td className="p-4 text-slate-700 max-w-xs truncate">{app.reason}</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full font-semibold text-[10px] border inline-block ${
                          app.status === 'Confirmed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          app.status === 'Pending' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                          app.status === 'Completed' ? 'bg-cyan-50 text-cyan-700 border-cyan-200' :
                          'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-1">
                        {isTerminal ? (
                          <span className="text-[10px] text-slate-400 font-medium italic">Archived</span>
                        ) : (
                          <select
                            value={app.status}
                            onChange={(e) => handleStatusChange(app.id, e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700 focus:outline-hidden"
                          >
                            <option value={app.status}>{app.status} (Current)</option>
                            {isPending && <option value="Confirmed">Confirm</option>}
                            {isConfirmed && <option value="Completed">Complete</option>}
                            <option value="Cancelled">Cancel</option>
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Calendar Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAppointments.map((app) => (
            <div key={app.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-mono text-xs font-bold text-teal-700">{app.appointment_date} @ {app.appointment_time}</span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-700 rounded">{app.status}</span>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">{app.patients?.full_name}</h4>
                <p className="text-xs text-teal-600">Doctor: {app.doctors?.full_name}</p>
                <p className="text-xs text-slate-500 mt-2 bg-slate-50 p-2 rounded-lg">{app.reason}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Book Appointment Modal */}
      {isBookModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900 text-lg">Book Clinical Appointment</h2>
              <button onClick={() => setIsBookModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Conflict Warning Alert */}
            {conflictWarning && (
              <div className="p-3 bg-amber-50 border border-amber-300 text-amber-800 rounded-xl text-xs flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span className="font-medium">{conflictWarning}</span>
              </div>
            )}

            <form onSubmit={handleBookSubmit} className="space-y-4 text-xs">
              {role !== 'Patient' ? (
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
              ) : (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-semibold">Patient Account</span>
                  <span className="font-bold text-slate-900 text-xs">
                    {currentPatient?.full_name || 'Patient'} ({currentPatient?.medical_record_number || 'MRN-UNLINKED'})
                  </span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Attending Doctor *</label>
                <select
                  required
                  value={formData.doctor_id}
                  onChange={(e) => handleDoctorChange(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                >
                  <option value="">-- Choose Doctor --</option>
                  {doctors.map(d => (
                    <option key={d.id} value={d.id}>{d.full_name} ({d.specialization})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Appointment Date *</label>
                  <input
                    type="date"
                    required
                    min={todayStr}
                    value={formData.appointment_date}
                    onChange={(e) => {
                      setFormData({ ...formData, appointment_date: e.target.value });
                      checkConflictLive(formData.doctor_id, e.target.value, formData.appointment_time);
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Appointment Time *</label>
                  <input
                    type="time"
                    required
                    value={formData.appointment_time}
                    onChange={(e) => {
                      setFormData({ ...formData, appointment_time: e.target.value });
                      checkConflictLive(formData.doctor_id, formData.appointment_date, e.target.value);
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason for Visit *</label>
                <input
                  type="text"
                  required
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="e.g. Annual cardiology checkup, consultation..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsBookModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-xl text-xs shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Scheduling...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
