import React, { useEffect, useState } from 'react';
import { projectService } from '../services/projectService';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Kanban,
  Flag,
  TrendingUp,
  Activity,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';

export default function ProjectDashboard() {
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [risks, setRisks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadProjectData();
  }, []);

  const loadProjectData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [proj, tsks, msts, rsks, acts] = await Promise.all([
        projectService.getProjectOverview(),
        projectService.getTasks(),
        projectService.getMilestones(),
        projectService.getRisks(),
        projectService.getActivities()
      ]);

      setProject(proj);
      setTasks(tsks ?? []);
      setMilestones(msts ?? []);
      setRisks(rsks ?? []);
      setActivities(acts ?? []);
    } catch (err) {
      console.error('Error loading project dashboard data:', err);
      setError('Failed to fetch project management data from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  // Dynamic KPI Calculations from DB data
  const safeTasks = tasks ?? [];
  const safeMilestones = milestones ?? [];
  const safeRisks = risks ?? [];
  const safeActivities = activities ?? [];

  const completedTasksCount = safeTasks.filter(t => t.status === 'Done').length;
  const taskProgressPct = safeTasks.length > 0 ? Math.round((completedTasksCount / safeTasks.length) * 100) : 0;
  
  const highCriticalRisks = safeRisks.filter(r => r.severity === 'High' || r.severity === 'Critical');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-cyan-950 to-teal-950 p-6 rounded-2xl text-white shadow-xl">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">Capstone Project Workspace</span>
          <h1 className="text-2xl font-bold tracking-tight mt-1">{project?.title || 'Smart Clinic Management System (SCMS)'}</h1>
          <p className="text-xs text-slate-300 mt-0.5">{project?.description || 'University Capstone Development Roadmap'}</p>
        </div>
        <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 text-xs">
          <FolderKanban className="w-4 h-4 text-cyan-400" />
          <span>Code: <strong className="font-mono">{project?.code || 'SCMS-2026'}</strong></span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Project Overall Progress */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Overall Progress</span>
            <div className="p-2.5 bg-teal-50 text-teal-600 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{project?.progress_pct ?? taskProgressPct}%</span>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
              <div className="bg-teal-500 h-full rounded-full" style={{ width: `${project?.progress_pct ?? taskProgressPct}%` }}></div>
            </div>
          </div>
        </div>

        {/* Tasks Completed */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tasks Completed</span>
            <div className="p-2.5 bg-cyan-50 text-cyan-600 rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{completedTasksCount} / {safeTasks.length}</span>
            <span className="text-[11px] text-slate-400 ml-2">tasks</span>
          </div>
        </div>

        {/* Target Milestone */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Milestones Track</span>
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
              <Flag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{safeMilestones.filter(m => m.status === 'Completed').length} / {safeMilestones.length}</span>
            <span className="text-[11px] text-emerald-600 ml-2 font-semibold">on roadmap</span>
          </div>
        </div>

        {/* High/Critical Risks */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active High Risks</span>
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{highCriticalRisks.length}</span>
            <span className="text-[11px] text-amber-700 ml-2 font-semibold font-mono">Open items</span>
          </div>
        </div>
      </div>

      {/* Main Row: Milestones Roadmap & Activities Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Milestones Roadmap (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-slate-800 text-base flex items-center gap-2">
              <Flag className="w-5 h-5 text-teal-600" />
              Project Delivery Roadmap
            </h2>
            <span className="text-xs text-slate-400 font-mono">Target: {project?.target_date || '2026-09-30'}</span>
          </div>

          {safeMilestones.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">No milestones defined.</div>
          ) : (
            <div className="space-y-4">
              {safeMilestones.map((m) => (
                <div key={m.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-xs">{m.name}</h3>
                      <p className="text-[11px] text-slate-500">{m.description}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      m.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      m.status === 'In Progress' ? 'bg-teal-50 text-teal-700 border border-teal-200' :
                      'bg-slate-200 text-slate-700'
                    }`}>
                      {m.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>Due Date: <strong className="font-mono text-slate-700">{m.due_date}</strong></span>
                    <span className="font-bold text-teal-700">{m.progress_pct}% Completed</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-teal-600 h-full rounded-full" style={{ width: `${m.progress_pct}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Activities Feed (DB Table: project_activities) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-800 text-base flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-600" />
            Recent Project Activity Feed
          </h2>

          {safeActivities.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">No recent activities recorded.</div>
          ) : (
            <div className="space-y-3 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
              {safeActivities.map((act) => (
                <div key={act.id} className="relative pl-7 text-xs space-y-0.5">
                  <div className="absolute left-1 top-1 w-4 h-4 rounded-full bg-teal-500 border-2 border-white ring-2 ring-teal-100"></div>
                  <div className="font-semibold text-slate-900">{act.title}</div>
                  <div className="text-[11px] text-slate-500">{act.details}</div>
                  <div className="text-[10px] text-teal-600 font-mono">By {act.user_name} • {act.user_role}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
