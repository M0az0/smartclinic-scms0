import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { patientService } from '../services/patientService';
import { appointmentService } from '../services/appointmentService';
import { doctorService } from '../services/doctorService';
import { paymentService } from '../services/paymentService';
import { departmentService } from '../services/departmentService';
import { adminService } from '../services/adminService';
import { Link } from 'react-router-dom';
import {
  Users,
  Calendar,
  UserCheck,
  CreditCard,
  Building2,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  Activity,
  Heart,
  FileText,
  Pill,
  ShieldCheck,
  UserPlus,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';

export default function Dashboard() {
  const { role, user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    totalPatients: 0,
    todaysAppointments: 0,
    availableDoctors: 0,
    pendingPayments: 0,
    pendingPaymentsAmount: 0
  });
  const [recentPatients, setRecentPatients] = useState([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [patientProfile, setPatientProfile] = useState(null);
  const [appointmentStatusCount, setAppointmentStatusCount] = useState({
    Confirmed: 0,
    Pending: 0,
    Completed: 0,
    Cancelled: 0
  });

  // Admin User Breakdown Stats
  const [adminUserCounts, setAdminUserCounts] = useState({
    Admin: 0,
    Doctor: 0,
    Receptionist: 0,
    Patient: 0
  });

  useEffect(() => {
    loadDashboardData();
  }, [role, user]);

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (role === 'Patient') {
        let pData = null;
        if (user) {
          pData = await patientService.getPatientByUserId(user.id);
        }
        setPatientProfile(pData);
      } else {
        // Fetch Parallel Data with Promise.allSettled for safety
        const results = await Promise.allSettled([
          patientService.getPatients(),
          appointmentService.getAppointments(),
          doctorService.getDoctors(),
          paymentService.getPayments(),
          departmentService.getDepartments(),
          role === 'Admin' ? adminService.getAllUsers() : Promise.resolve([])
        ]);

        const safePatients = results[0].status === 'fulfilled' ? (results[0].value ?? []) : [];
        const safeAppointments = results[1].status === 'fulfilled' ? (results[1].value ?? []) : [];
        const safeDoctors = results[2].status === 'fulfilled' ? (results[2].value ?? []) : [];
        const safePayments = results[3].status === 'fulfilled' ? (results[3].value ?? []) : [];
        const safeDepartments = results[4].status === 'fulfilled' ? (results[4].value ?? []) : [];
        const safeAllUsers = results[5].status === 'fulfilled' ? (results[5].value ?? []) : [];

        const todayStr = new Date().toISOString().split('T')[0];
        const todayApps = safeAppointments.filter(app => app.appointment_date === todayStr);
        const availableDocs = safeDoctors.filter(doc => doc.is_available);
        
        const pendingPays = safePayments.filter(p => p.payment_status === 'Pending');
        const pendingAmount = pendingPays.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

        const statusMap = { Confirmed: 0, Pending: 0, Completed: 0, Cancelled: 0 };
        safeAppointments.forEach(app => {
          if (statusMap[app.status] !== undefined) {
            statusMap[app.status]++;
          }
        });

        if (role === 'Admin') {
          const userCounts = { Admin: 0, Doctor: safeDoctors.length, Receptionist: 0, Patient: safePatients.length };
          safeAllUsers.forEach(u => {
            if (userCounts[u.role] !== undefined) {
              userCounts[u.role]++;
            }
          });
          setAdminUserCounts(userCounts);
        }

        setStats({
          totalPatients: safePatients.length,
          todaysAppointments: todayApps.length,
          availableDoctors: availableDocs.length,
          pendingPayments: pendingPays.length,
          pendingPaymentsAmount: pendingAmount
        });

        setRecentPatients(safePatients.slice(0, 5));
        setUpcomingAppointments(safeAppointments.slice(0, 5));
        setDepartments(safeDepartments);
        setAppointmentStatusCount(statusMap);
      }
    } catch (err) {
      console.error('Failed to load dashboard statistics:', err);
      setError('Failed to fetch live database analytics.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[500px] flex items-center justify-center">
        <div className="flex items-center space-x-3 text-slate-500 font-medium text-sm">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Loading SCMS Dashboard...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <AlertCircle className="w-6 h-6 text-rose-600 shrink-0" />
          <div>
            <h3 className="font-semibold text-base">Dashboard Load Error</h3>
            <p className="text-xs text-rose-600">{error}</p>
          </div>
        </div>
        <button
          onClick={loadDashboardData}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs rounded-xl shadow-sm transition-colors cursor-pointer"
        >
          Retry Load
        </button>
      </div>
    );
  }

  // Personal Patient Dashboard View (100% Data Isolated)
  if (role === 'Patient') {
    const patientApps = patientProfile?.appointments ?? [];
    const patientPrescs = patientProfile?.prescriptions ?? [];
    const patientRecords = patientProfile?.medical_records ?? [];

    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-cyan-950 p-6 rounded-2xl text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-400">Patient Health Portal</span>
            <h1 className="text-2xl font-bold tracking-tight">
              Welcome, {patientProfile?.full_name || profile?.full_name || 'Patient'}
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              MRN: <span className="font-mono text-teal-300 font-bold">{patientProfile?.medical_record_number || 'Unlinked Account'}</span> • Track your appointments, prescriptions & medical history
            </p>
          </div>
          <div className="px-3 py-1.5 bg-white/10 backdrop-blur-md rounded-xl text-xs flex items-center space-x-2 border border-white/10">
            <Heart className="w-4 h-4 text-rose-400" />
            <span>Blood Group: <strong>{patientProfile?.blood_group || 'N/A'}</strong></span>
          </div>
        </div>

        {!patientProfile && (
          <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl text-xs flex items-center space-x-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold block">No Clinical Patient Record Linked</span>
              <span>Your user account ({user?.email}) is not yet linked to a clinical patient record in the database. Please request registration at the reception desk.</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
            <div className="p-3 bg-teal-50 text-teal-600 rounded-2xl border border-teal-200">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-medium">My Appointments</span>
              <div className="text-xl font-bold text-slate-900 mt-0.5">
                {patientApps.length} Scheduled
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
            <div className="p-3 bg-cyan-50 text-cyan-600 rounded-2xl border border-cyan-200">
              <Pill className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-medium">Active Prescriptions</span>
              <div className="text-xl font-bold text-slate-900 mt-0.5">
                {patientPrescs.length} Active
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-200">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-medium">Medical Records</span>
              <div className="text-xl font-bold text-slate-900 mt-0.5">
                {patientRecords.length} Diagnostic Records
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900 text-base">My Scheduled Consultations</h2>
          {patientApps.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <Calendar className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-600">No Appointments Found</p>
              <p className="text-[11px] text-slate-400">You have no upcoming consultations scheduled.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-400 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-3">Date & Time</th>
                    <th className="p-3">Attending Physician</th>
                    <th className="p-3">Reason</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patientApps.map(app => (
                    <tr key={app.id}>
                      <td className="p-3 font-mono font-semibold text-slate-800">{app.appointment_date} @ {app.appointment_time}</td>
                      <td className="p-3 text-slate-700">{app.doctors?.full_name || 'Assigned Physician'}</td>
                      <td className="p-3 text-slate-600">{app.reason}</td>
                      <td className="p-3">
                        <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 font-bold rounded-full text-[10px]">
                          {app.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Clinical Staff & Admin Dashboard View
  return (
    <div className="space-y-6">
      {/* Page Title & Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-teal-900 via-slate-900 to-cyan-950 p-6 rounded-2xl text-white shadow-xl">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-400">Clinical Operations</span>
          <h1 className="text-2xl font-bold tracking-tight">Main Clinic Dashboard</h1>
          <p className="text-xs text-slate-300 mt-1">Real-time statistics & patient management portal ({role} Access)</p>
        </div>
        <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 text-xs">
          <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
          <span>Live Supabase Stream Active</span>
        </div>
      </div>

      {/* ADMINISTRATION PANEL (Strictly for Admin role) */}
      {role === 'Admin' && (
        <div className="bg-gradient-to-r from-purple-900 via-slate-900 to-slate-950 p-6 rounded-2xl text-white shadow-xl space-y-4 border border-purple-500/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-purple-800/50 pb-3">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-6 h-6 text-purple-400" />
              <h2 className="text-lg font-bold">Administration & User Management</h2>
            </div>
            <span className="text-xs font-mono text-purple-300 bg-purple-500/20 px-2.5 py-1 rounded-lg border border-purple-500/30">
              Admin Privilege Control
            </span>
          </div>

          {/* User Breakdown Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white/5 p-3 rounded-xl border border-white/10">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Admins</span>
              <span className="text-xl font-bold text-purple-300">{adminUserCounts.Admin || 1}</span>
            </div>
            <div className="bg-white/5 p-3 rounded-xl border border-white/10">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Doctors</span>
              <span className="text-xl font-bold text-teal-300">{adminUserCounts.Doctor}</span>
            </div>
            <div className="bg-white/5 p-3 rounded-xl border border-white/10">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Receptionists</span>
              <span className="text-xl font-bold text-amber-300">{adminUserCounts.Receptionist}</span>
            </div>
            <div className="bg-white/5 p-3 rounded-xl border border-white/10">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Patients</span>
              <span className="text-xl font-bold text-cyan-300">{adminUserCounts.Patient}</span>
            </div>
          </div>

          {/* Management Shortcuts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <Link
              to="/doctors"
              className="p-3 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 rounded-xl flex items-center justify-between text-xs font-semibold text-teal-200 transition-all group"
            >
              <div className="flex items-center space-x-2">
                <UserCheck className="w-4 h-4 text-teal-400" />
                <span>Doctor Management (Add / Edit / Duty)</span>
              </div>
              <ArrowRight className="w-4 h-4 text-teal-400 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              to="/receptionists"
              className="p-3 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-xl flex items-center justify-between text-xs font-semibold text-amber-200 transition-all group"
            >
              <div className="flex items-center space-x-2">
                <UserPlus className="w-4 h-4 text-amber-400" />
                <span>Receptionist Management (Add / Accounts)</span>
              </div>
              <ArrowRight className="w-4 h-4 text-amber-400 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Patients */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-teal-200 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Registered Patients</span>
            <div className="p-2.5 bg-teal-50 text-teal-600 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{stats.totalPatients}</span>
            <span className="text-[11px] text-emerald-600 font-semibold ml-2 inline-flex items-center">
              <TrendingUp className="w-3 h-3 mr-0.5" /> Live count
            </span>
          </div>
        </div>

        {/* Today's Appointments */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-cyan-200 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Today's Appointments</span>
            <div className="p-2.5 bg-cyan-50 text-cyan-600 rounded-xl">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{stats.todaysAppointments}</span>
            <span className="text-[11px] text-slate-400 ml-2">Scheduled today</span>
          </div>
        </div>

        {/* Available Doctors */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-200 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Available Physicians</span>
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{stats.availableDoctors}</span>
            <span className="text-[11px] text-emerald-600 font-semibold ml-2">On Duty</span>
          </div>
        </div>

        {/* Pending Payments */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-200 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Pending Billing</span>
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div>
              <span className="text-2xl font-bold text-slate-900">{stats.pendingPayments}</span>
              <span className="text-[11px] text-slate-400 ml-1.5">invoices</span>
            </div>
            <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
              ${stats.pendingPaymentsAmount.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Charts & Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Appointments Table (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-slate-800 text-base">Upcoming Appointments</h2>
              <p className="text-xs text-slate-400">Scheduled patient consultations</p>
            </div>
          </div>

          {upcomingAppointments.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No upcoming appointments recorded.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                    <th className="pb-3">Patient</th>
                    <th className="pb-3">Doctor</th>
                    <th className="pb-3">Date & Time</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {upcomingAppointments.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 font-semibold text-slate-800">
                        {app.patients?.full_name || 'N/A'}
                        <div className="text-[10px] text-slate-400 font-mono">{app.patients?.medical_record_number}</div>
                      </td>
                      <td className="py-3 text-slate-600">
                        {app.doctors?.full_name || 'Unassigned'}
                        <div className="text-[10px] text-teal-600">{app.doctors?.specialization}</div>
                      </td>
                      <td className="py-3 text-slate-600 font-mono">
                        {app.appointment_date} <span className="text-slate-400">@ {app.appointment_time}</span>
                      </td>
                      <td className="py-3">
                        <span className={`px-2.5 py-1 rounded-full font-semibold text-[10px] ${
                          app.status === 'Confirmed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          app.status === 'Pending' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          app.status === 'Completed' ? 'bg-cyan-50 text-cyan-700 border border-cyan-200' :
                          'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Appointment Status Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-800 text-base">Appointment Distribution</h2>
          
          <div className="space-y-3 pt-2">
            <div>
              <div className="flex justify-between text-xs mb-1 font-medium">
                <span className="text-emerald-700 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Confirmed</span>
                <span className="font-bold">{appointmentStatusCount.Confirmed}</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${(appointmentStatusCount.Confirmed / (upcomingAppointments.length || 1)) * 100}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 font-medium">
                <span className="text-amber-700 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Pending</span>
                <span className="font-bold">{appointmentStatusCount.Pending}</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full rounded-full transition-all" style={{ width: `${(appointmentStatusCount.Pending / (upcomingAppointments.length || 1)) * 100}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 font-medium">
                <span className="text-cyan-700 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Completed</span>
                <span className="font-bold">{appointmentStatusCount.Completed}</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-cyan-500 h-full rounded-full transition-all" style={{ width: `${(appointmentStatusCount.Completed / (upcomingAppointments.length || 1)) * 100}%` }}></div>
              </div>
            </div>
          </div>

          {/* Department Breakdown */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="font-semibold text-slate-700 text-xs mb-3">Clinical Departments</h3>
            <div className="space-y-2">
              {departments.map(dept => (
                <div key={dept.id} className="flex items-center justify-between text-xs p-2 bg-slate-50 rounded-xl">
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-4 h-4 text-teal-600" />
                    <span className="font-medium text-slate-700">{dept.name}</span>
                  </div>
                  <span className="text-[10px] font-bold bg-teal-100 text-teal-800 px-2 py-0.5 rounded-md">
                    {(dept.doctors ?? []).length} Doctors
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
