import React, { useEffect, useState } from 'react';
import { departmentService } from '../services/departmentService';
import { Building2, Users, MapPin, UserCheck, Activity } from 'lucide-react';

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await departmentService.getDepartments();
      setDepartments(data ?? []);
    } catch (err) {
      console.error('Error loading departments:', err);
      setError('Failed to fetch departments from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Clinical Departments</h1>
          <p className="text-xs text-slate-500 mt-1">Medical specialties, staff breakdown, and facility wings</p>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Departments...
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs">{error}</div>
      ) : departments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <Building2 className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Departments Configured</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {departments.map((dept) => {
            const docs = dept.doctors ?? [];
            const activeDocs = docs.filter((d) => d.is_available);

            return (
              <div key={dept.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 hover:border-teal-300 transition-all">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-teal-50 text-teal-600 rounded-2xl border border-teal-200">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h2 className="text-lg font-bold text-slate-900">{dept.name}</h2>
                        <span className="px-2 py-0.5 bg-slate-100 font-mono text-[10px] font-bold text-slate-600 rounded">
                          {dept.code}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{dept.description}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
                  <div className="flex items-center space-x-2 text-slate-700">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>{dept.location}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-700">
                    <UserCheck className="w-4 h-4 text-slate-400" />
                    <span>Head: {dept.head_doctor_name || 'Unassigned'}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Total Medical Staff</span>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-800">{docs.length} Doctors</span>
                    <span className="text-emerald-600 font-medium">({activeDocs.length} On Duty)</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
