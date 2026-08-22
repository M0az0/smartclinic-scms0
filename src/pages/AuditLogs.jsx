import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import {
  FileText,
  Search,
  Filter,
  ShieldCheck,
  ShieldAlert,
  Clock,
  User,
  Zap,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';

export default function AuditLogs() {
  const { role } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('All');
  const [entityFilter, setEntityFilter] = useState('All');

  useEffect(() => {
    if (role === 'Admin') {
      loadLogs();
    }
  }, [role]);

  const loadLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getAuditLogs();
      setLogs(data ?? []);
    } catch (err) {
      console.error('Error loading audit logs:', err);
      setError('Failed to fetch system audit logs from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  if (role !== 'Admin') {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-800 p-6 rounded-2xl max-w-2xl mx-auto my-8 space-y-2">
        <div className="flex items-center space-x-2 font-bold text-lg">
          <ShieldAlert className="w-5 h-5 text-rose-600" />
          <span>Access Restricted</span>
        </div>
        <p className="text-xs">Audit Logs are strictly restricted to System Administrators.</p>
      </div>
    );
  }

  const filteredLogs = (logs ?? []).filter(log => {
    const matchesSearch =
      (log.action || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.user_email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.details || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.entity_id || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction = actionFilter === 'All' || log.action === actionFilter;
    const matchesEntity = entityFilter === 'All' || log.entity_type === entityFilter;

    return matchesSearch && matchesAction && matchesEntity;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-6 h-6 text-purple-600" />
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Audit Trail</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">Immutable PostgreSQL database audit log stream of clinical and security actions</p>
        </div>

        <button
          onClick={loadLogs}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs flex items-center space-x-1.5 transition-colors"
        >
          <Clock className="w-4 h-4 text-slate-500" />
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Error Alert */}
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

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search audit details, user email, or entity ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-hidden"
          />
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:outline-hidden"
          >
            <option value="All">All Actions</option>
            <option value="BREAK_GLASS_ACTIVATED">BREAK_GLASS_ACTIVATED</option>
            <option value="APPOINTMENT_CREATED">APPOINTMENT_CREATED</option>
            <option value="APPOINTMENT_CONFIRMED">APPOINTMENT_CONFIRMED</option>
            <option value="APPOINTMENT_COMPLETED">APPOINTMENT_COMPLETED</option>
            <option value="APPOINTMENT_CANCELLED">APPOINTMENT_CANCELLED</option>
            <option value="PRESCRIPTION_CREATED">PRESCRIPTION_CREATED</option>
            <option value="PRESCRIPTION_FINALIZED">PRESCRIPTION_FINALIZED</option>
            <option value="PRESCRIPTION_VOIDED">PRESCRIPTION_VOIDED</option>
          </select>

          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-medium focus:outline-hidden"
          >
            <option value="All">All Entity Types</option>
            <option value="Patient">Patient</option>
            <option value="Appointment">Appointment</option>
            <option value="Prescription">Prescription</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Audit Log Stream...
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <FileText className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Audit Events Found</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">User Email</th>
                  <th className="p-4">Action</th>
                  <th className="p-4">Entity</th>
                  <th className="p-4">Audit Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => {
                  const isBreakGlass = log.action === 'BREAK_GLASS_ACTIVATED';
                  const isPrescriptionVoid = log.action === 'PRESCRIPTION_VOIDED';
                  const isAppointmentCancelled = log.action === 'APPOINTMENT_CANCELLED';

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 font-mono text-[11px] text-slate-600 shrink-0 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="p-4 font-semibold text-slate-800 whitespace-nowrap">
                        {log.user_email || 'System'}
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] border inline-flex items-center space-x-1 ${
                          isBreakGlass ? 'bg-amber-50 text-amber-800 border-amber-300' :
                          isPrescriptionVoid || isAppointmentCancelled ? 'bg-rose-50 text-rose-800 border-rose-200' :
                          'bg-purple-50 text-purple-800 border-purple-200'
                        }`}>
                          {isBreakGlass && <Zap className="w-3 h-3 text-amber-600 shrink-0" />}
                          <span>{log.action}</span>
                        </span>
                      </td>
                      <td className="p-4 font-medium text-slate-700 whitespace-nowrap">
                        {log.entity_type} <span className="text-[10px] font-mono text-slate-400">({log.entity_id ? log.entity_id.substring(0, 8) + '...' : 'N/A'})</span>
                      </td>
                      <td className="p-4 text-slate-700 leading-relaxed max-w-lg">
                        {log.details}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
