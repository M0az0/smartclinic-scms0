import React, { useEffect, useState } from 'react';
import { projectService } from '../services/projectService';
import { Users2, CheckCircle2, Briefcase, Award, TrendingUp } from 'lucide-react';

export default function Team() {
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadTeam();
  }, []);

  const loadTeam = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectService.getTeamMembers();
      setTeam(data ?? []);
    } catch (err) {
      console.error('Error loading team:', err);
      setError('Failed to fetch team members from Supabase.');
    } fontFinally: {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Project Team & Workload</h1>
          <p className="text-xs text-slate-500 mt-1">SCMS capstone project team members, roles, and task assignment workloads</p>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Team Members...
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs">{error}</div>
      ) : team.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <Users2 className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Team Members Found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {team.map((m) => {
            const completionPct = m.assigned_tasks_count > 0 ? Math.round((m.completed_tasks_count / m.assigned_tasks_count) * 100) : 0;

            return (
              <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 hover:border-teal-300 transition-all">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-teal-600 to-cyan-600 text-white font-bold text-lg flex items-center justify-center shadow-xs">
                    {m.member_name?.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{m.member_name}</h3>
                    <p className="text-xs text-teal-600 font-semibold">{m.role_title}</p>
                  </div>
                </div>

                <div className="space-y-3 bg-slate-50 p-4 rounded-xl text-xs">
                  <div className="flex justify-between items-center text-slate-700">
                    <span>Task Completion</span>
                    <span className="font-bold font-mono text-slate-900">{m.completed_tasks_count} / {m.assigned_tasks_count}</span>
                  </div>

                  <div className="flex justify-between items-center text-slate-700">
                    <span>Workload Allocation</span>
                    <span className="font-bold text-teal-700 font-mono">{m.workload_pct || 75}%</span>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-teal-600 h-full rounded-full" style={{ width: `${m.workload_pct || 75}%` }}></div>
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
