import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { doctorService } from '../services/doctorService';
import { departmentService } from '../services/departmentService';
import {
  UserCheck,
  Search,
  Building2,
  Clock,
  DollarSign,
  Award,
  X,
  Eye,
  Plus,
  UserPlus,
  Edit,
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  Phone
} from 'lucide-react';

export default function Doctors() {
  const { role } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');

  // Selected Doctor for Detail Modal
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDoctorDetails, setSelectedDoctorDetails] = useState(null);

  // Add / Edit Doctor Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [formSuccess, setFormSuccess] = useState(null);
  const [editingDoctorId, setEditingDoctorId] = useState(null);

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    department_id: '',
    specialization: '',
    qualification: '',
    experience_years: 0,
    consultation_fee: 50.00,
    working_hours: '08:00 AM - 04:00 PM',
    is_available: true
  });

  useEffect(() => {
    loadDoctorsAndDepartments();
  }, []);

  const loadDoctorsAndDepartments = async () => {
    setLoading(true);
    setError(null);
    try {
      const [docsData, deptsData] = await Promise.all([
        doctorService.getDoctors(),
        departmentService.getDepartments()
      ]);
      setDoctors(docsData ?? []);
      setDepartments(deptsData ?? []);
    } catch (err) {
      console.error('Error loading doctors:', err);
      setError('Failed to fetch doctor directory from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAvailability = async (doctor) => {
    try {
      const updated = await doctorService.updateAvailability(doctor.id, !doctor.is_available);
      setDoctors(prev => prev.map(d => (d.id === doctor.id ? { ...d, is_available: updated.is_available } : d)));
      if (selectedDoctor && selectedDoctor.id === doctor.id) {
        setSelectedDoctor(prev => ({ ...prev, is_available: updated.is_available }));
      }
    } catch (err) {
      alert(`Failed to update availability: ${err.message}`);
    }
  };

  const handleViewDoctor = async (doctor) => {
    setSelectedDoctor(doctor);
    try {
      const details = await doctorService.getDoctorById(doctor.id);
      setSelectedDoctorDetails(details);
    } catch (err) {
      console.error('Error loading doctor details:', err);
    }
  };

  const handleOpenAddModal = () => {
    setFormData({
      full_name: '',
      email: '',
      password: '',
      phone: '',
      department_id: departments[0]?.id || '',
      specialization: '',
      qualification: 'MD',
      experience_years: 5,
      consultation_fee: 100.00,
      working_hours: '08:00 AM - 04:00 PM',
      is_available: true
    });
    setFormError(null);
    setFormSuccess(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (doctor) => {
    setEditingDoctorId(doctor.id);
    setFormData({
      full_name: doctor.full_name || '',
      email: doctor.email || '',
      password: '',
      phone: doctor.phone || '',
      department_id: doctor.department_id || (departments[0]?.id || ''),
      specialization: doctor.specialization || '',
      qualification: doctor.qualification || '',
      experience_years: doctor.experience_years || 0,
      consultation_fee: doctor.consultation_fee || 0,
      working_hours: doctor.working_hours || '08:00 AM - 04:00 PM',
      is_available: doctor.is_available ?? true
    });
    setFormError(null);
    setFormSuccess(null);
    setIsEditModalOpen(true);
  };

  const handleAddDoctorSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    // Sanitize email and validate standard RFC 5322 format
    const cleanEmail = (formData.email || '').trim().toLowerCase();
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Validation
    if (!formData.full_name.trim()) return setFormError('Full Name is required.');
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) return setFormError(`Email address "${formData.email}" is invalid.`);
    if (!formData.password || formData.password.length < 6) return setFormError('Password must be at least 6 characters.');
    if (!formData.department_id) return setFormError('Please select a Department.');
    if (!formData.specialization.trim()) return setFormError('Specialization is required.');
    if (Number(formData.experience_years) < 0) return setFormError('Experience years cannot be negative.');
    if (Number(formData.consultation_fee) < 0) return setFormError('Consultation fee cannot be negative.');

    setSubmitting(true);
    try {
      await doctorService.createDoctor({ ...formData, email: cleanEmail });
      setFormSuccess(`Doctor profile & Auth user created successfully for ${formData.full_name}!`);
      setTimeout(() => {
        setIsAddModalOpen(false);
        setFormSuccess(null);
      }, 1500);
      await loadDoctorsAndDepartments();
    } catch (err) {
      console.error('Full backend/Supabase error creating doctor:', err);
      setFormError(err.message || 'Failed to create doctor account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditDoctorSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const cleanEmail = (formData.email || '').trim().toLowerCase();

    if (!formData.full_name.trim()) return setFormError('Full Name is required.');
    if (!formData.department_id) return setFormError('Department is required.');
    if (!formData.specialization.trim()) return setFormError('Specialization is required.');

    setSubmitting(true);
    try {
      await doctorService.updateDoctor(editingDoctorId, {
        full_name: formData.full_name,
        department_id: formData.department_id,
        specialization: formData.specialization,
        qualification: formData.qualification,
        experience_years: Number(formData.experience_years),
        consultation_fee: Number(formData.consultation_fee),
        working_hours: formData.working_hours,
        phone: formData.phone,
        email: cleanEmail,
        is_available: formData.is_available
      });
      setFormSuccess('Doctor details updated successfully!');
      setTimeout(() => {
        setIsEditModalOpen(false);
        setFormSuccess(null);
      }, 1500);
      await loadDoctorsAndDepartments();
    } catch (err) {
      console.error('Error updating doctor:', err);
      setFormError(err.message || 'Failed to update doctor.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDoctors = (doctors ?? []).filter((doc) => {
    const matchesSearch =
      (doc.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.specialization || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDept = departmentFilter === 'All' || doc.department_id === departmentFilter;
    const matchesAvail =
      availabilityFilter === 'All' ||
      (availabilityFilter === 'Available' && doc.is_available) ||
      (availabilityFilter === 'Unavailable' && !doc.is_available);

    return matchesSearch && matchesDept && matchesAvail;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Physician Directory</h1>
          <p className="text-xs text-slate-500 mt-1">Medical specialists, duty hours, and consultation availability</p>
        </div>

        {role === 'Admin' && (
          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-md transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Doctor</span>
          </button>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search doctor by name or medical specialization..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-hidden"
          />
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:outline-hidden"
          >
            <option value="All">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>

          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:outline-hidden"
          >
            <option value="All">All Availability</option>
            <option value="Available">Available On Duty</option>
            <option value="Unavailable">Unavailable</option>
          </select>
        </div>
      </div>

      {/* Doctor Grid Cards */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Doctor Directory...
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs">{error}</div>
      ) : filteredDoctors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <UserCheck className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Physicians Found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.map((doctor) => (
            <div key={doctor.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-teal-300 transition-all flex flex-col justify-between space-y-4">
              <div>
                {/* Header Info */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center font-bold text-lg">
                      {doctor.full_name?.charAt(4) || 'D'}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{doctor.full_name}</h3>
                      <p className="text-xs text-teal-600 font-semibold">{doctor.specialization}</p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${
                    doctor.is_available
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}>
                    {doctor.is_available ? 'Available' : 'Off Duty'}
                  </span>
                </div>

                {/* Details List */}
                <div className="mt-4 space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-4 h-4 text-slate-400" />
                    <span>{doctor.departments?.name || 'General Clinic'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Award className="w-4 h-4 text-slate-400" />
                    <span>{doctor.qualification} • {doctor.experience_years} Years Exp.</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span>{doctor.working_hours}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <DollarSign className="w-4 h-4 text-slate-400" />
                    <span className="font-semibold text-slate-800">${Number(doctor.consultation_fee).toFixed(2)} Consultation Fee</span>
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                {role === 'Admin' ? (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleToggleAvailability(doctor)}
                      className={`text-xs font-semibold px-2.5 py-1.5 rounded-xl border transition-colors ${
                        doctor.is_available
                          ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      {doctor.is_available ? 'Deactivate' : 'Activate'}
                    </button>

                    <button
                      onClick={() => handleOpenEditModal(doctor)}
                      className="p-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl transition-colors"
                      title="Edit Doctor"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400 font-medium">Physician Directory Card</div>
                )}
                <button
                  onClick={() => handleViewDoctor(doctor)}
                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center space-x-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Profile</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Doctor Modal (ADMIN ONLY) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto scrollbar-thin">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-teal-50 text-teal-600 rounded-xl">
                  <UserPlus className="w-5 h-5" />
                </div>
                <h2 className="font-bold text-slate-900 text-base">Add New Doctor (Auth & Clinical Profile)</h2>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{formSuccess}</span>
              </div>
            )}

            <form onSubmit={handleAddDoctorSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    placeholder="e.g. Dr. Robert Chen"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. r.chen@smartclinic.edu"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Account Password *</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Minimum 6 characters"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="e.g. +1 (555) 234-5678"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department *</label>
                  <select
                    required
                    value={formData.department_id}
                    onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  >
                    <option value="">-- Select Department --</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Medical Specialization *</label>
                  <input
                    type="text"
                    required
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    placeholder="e.g. Cardiology"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Qualification</label>
                  <input
                    type="text"
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    placeholder="e.g. MD, FACC"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Exp. Years</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.experience_years}
                    onChange={(e) => setFormData({ ...formData, experience_years: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-center"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Consultation Fee ($)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={formData.consultation_fee}
                    onChange={(e) => setFormData({ ...formData, consultation_fee: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-center font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Duty Hours</label>
                <input
                  type="text"
                  value={formData.working_hours}
                  onChange={(e) => setFormData({ ...formData, working_hours: e.target.value })}
                  placeholder="e.g. 08:00 AM - 04:00 PM"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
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
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-xl shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Creating Auth Doctor Account...' : 'Create Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Doctor Modal (ADMIN ONLY) */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto scrollbar-thin">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900 text-base">Edit Doctor Profile</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">{formError}</div>
            )}
            {formSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs">{formSuccess}</div>
            )}

            <form onSubmit={handleEditDoctorSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    required
                    value={formData.department_id}
                    onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Specialization</label>
                  <input
                    type="text"
                    required
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Consultation Fee ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.consultation_fee}
                    onChange={(e) => setFormData({ ...formData, consultation_fee: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-xl shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Doctor Profile View Modal */}
      {selectedDoctor && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white font-bold text-lg flex items-center justify-center">
                  {selectedDoctor.full_name?.charAt(4) || 'D'}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selectedDoctor.full_name}</h2>
                  <p className="text-xs text-teal-600 font-semibold">{selectedDoctor.specialization}</p>
                </div>
              </div>
              <button
                onClick={() => { setSelectedDoctor(null); setSelectedDoctorDetails(null); }}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl">
              <div>
                <span className="text-slate-400">Department:</span>
                <p className="font-semibold text-slate-800">{selectedDoctor.departments?.name}</p>
              </div>
              <div>
                <span className="text-slate-400">Qualifications:</span>
                <p className="font-semibold text-slate-800">{selectedDoctor.qualification}</p>
              </div>
              <div>
                <span className="text-slate-400">Duty Schedule:</span>
                <p className="font-semibold text-slate-800">{selectedDoctor.working_hours}</p>
              </div>
              <div>
                <span className="text-slate-400">Consultation Fee:</span>
                <p className="font-semibold text-slate-800">${Number(selectedDoctor.consultation_fee).toFixed(2)}</p>
              </div>
              <div>
                <span className="text-slate-400">Phone Contact:</span>
                <p className="font-semibold text-slate-800 font-mono">{selectedDoctor.phone || 'N/A'}</p>
              </div>
              <div>
                <span className="text-slate-400">Email:</span>
                <p className="font-semibold text-slate-800">{selectedDoctor.email || 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
