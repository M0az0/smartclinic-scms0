import React, { useEffect, useState } from 'react';
import { projectService } from '../services/projectService';
import { Flag, CheckCircle2, Clock, Calendar, AlertCircle } from 'lucide-react';

export default function Milestones() {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadMilestones();
  }, []);

  const loadMilestones = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectService.getMilestones();
      setMilestones(data ?? []);
    } catch (err) {
      console.error('Error loading milestones:', err);
      setError('Failed to fetch project milestones from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Milestone Roadmap</h1>
          <p className="text-xs text-slate-500 mt-1">Delivery milestones, completion progress, and capstone target dates</p>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Milestones...
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs">{error}</div>
      ) : milestones.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <Flag className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Milestones Found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {milestones.map((m) => (
            <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3 hover:border-teal-300 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-teal-50 text-teal-600 rounded-2xl border border-teal-200">
                    <Flag className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{m.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{m.description}</p>
                  </div>
                </div>

                <span className={`px-3 py-1 rounded-full font-bold text-xs self-start sm:self-center ${
                  m.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                  m.status === 'In Progress' ? 'bg-teal-50 text-teal-700 border border-teal-200' :
                  'bg-slate-100 text-slate-700'
                }`}>
                  {m.status}
                </span>
              </div>

              <div className="pt-2">
                <div className="flex justify-between text-xs mb-1 font-semibold">
                  <span className="text-slate-500">Target Due Date: <strong className="font-mono text-slate-800">{m.due_date}</strong></span>
                  <span className="text-teal-700">{m.progress_pct}% Completed</span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div className="bg-teal-600 h-full rounded-full transition-all" style={{ width: `${m.progress_pct}%` }}></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
