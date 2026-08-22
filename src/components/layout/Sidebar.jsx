import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Building2,
  Calendar,
  FileText,
  Pill,
  CreditCard,
  Bot,
  Kanban,
  Flag,
  AlertTriangle,
  Users2,
  FolderGit2,
  Settings,
  ArrowRightLeft,
  X,
  Stethoscope,
  FolderKanban,
  ShieldCheck,
  UserPlus
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const { activeWorkspace, toggleWorkspace, isProjectWorkspaceAllowed } = useWorkspace();
  const { role, hasPermission } = useAuth();
  const location = useLocation();

  // Navigation items for Clinic Workspace
  const clinicNav = [
    { name: 'Dashboard', path: '/', key: 'dashboard', icon: LayoutDashboard },
    { name: 'Patients', path: '/patients', key: 'patients', icon: Users },
    { name: 'Doctors', path: '/doctors', key: 'doctors', icon: UserCheck },
    { name: 'Receptionists', path: '/receptionists', key: 'receptionists', icon: UserPlus },
    { name: 'Departments', path: '/departments', key: 'departments', icon: Building2 },
    { name: 'Appointments', path: '/appointments', key: 'appointments', icon: Calendar },
    { name: 'Medical Records', path: '/medical-records', key: 'medical-records', icon: FileText },
    { name: 'Prescriptions', path: '/prescriptions', key: 'prescriptions', icon: Pill },
    { name: 'Payments', path: '/payments', key: 'payments', icon: CreditCard },
    { name: 'Audit Trail', path: '/audit-logs', key: 'settings', icon: ShieldCheck },
    { name: 'AI Assistant', path: '/ai-assistant', key: 'ai-assistant', icon: Bot, badge: 'Prototype' }
  ];

  // Navigation items for Project Workspace (Admin only)
  const projectNav = [
    { name: 'Project Overview', path: '/project-dashboard', key: 'projects', icon: LayoutDashboard },
    { name: 'Tasks (Kanban)', path: '/tasks', key: 'tasks', icon: Kanban },
    { name: 'Milestones', path: '/milestones', key: 'milestones', icon: Flag },
    { name: 'Risk Register', path: '/risks', key: 'risks', icon: AlertTriangle },
    { name: 'Team Workload', path: '/team', key: 'team', icon: Users2 },
    { name: 'Documents', path: '/documents', key: 'documents', icon: FolderGit2 },
    { name: 'Audit Trail', path: '/audit-logs', key: 'settings', icon: ShieldCheck },
    { name: 'System Settings', path: '/settings', key: 'settings', icon: Settings }
  ];

  const currentNav = (activeWorkspace === 'project' && isProjectWorkspaceAllowed) ? projectNav : clinicNav;
  const filteredNav = currentNav.filter(item => hasPermission(item.key));

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 left-0 bottom-0 w-64 bg-slate-900 text-slate-300 z-50 transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col border-r border-slate-800`}
      >
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-teal-500/20 text-teal-400 rounded-xl border border-teal-500/30">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-white tracking-tight text-base leading-tight">SmartClinic</h1>
              <span className="text-[10px] uppercase font-semibold text-teal-400 tracking-wider">SCMS Platform</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace Switcher Bar (Visible strictly to Admin) */}
        {isProjectWorkspaceAllowed ? (
          <div className="p-3 bg-slate-950/60 border-b border-slate-800/80">
            <button
              onClick={toggleWorkspace}
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 transition-all text-xs font-medium text-slate-200 group"
            >
              <div className="flex items-center space-x-2.5">
                {activeWorkspace === 'clinic' ? (
                  <Stethoscope className="w-4 h-4 text-teal-400" />
                ) : (
                  <FolderKanban className="w-4 h-4 text-cyan-400" />
                )}
                <span className="font-semibold">
                  {activeWorkspace === 'clinic' ? 'Clinic Workspace' : 'Project Workspace'}
                </span>
              </div>
              <ArrowRightLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-400 transition-colors" />
            </button>
          </div>
        ) : (
          <div className="px-4 py-2.5 bg-slate-950/40 border-b border-slate-800/80 text-xs flex items-center space-x-2 text-teal-400 font-semibold">
            <Stethoscope className="w-4 h-4" />
            <span>Clinic Workspace</span>
          </div>
        )}

        {/* Active Role Indicator */}
        <div className="px-4 py-2 bg-slate-900/40 flex items-center justify-between text-xs border-b border-slate-800/40">
          <span className="text-slate-500 text-[11px]">Current Role:</span>
          <span className={`px-2 py-0.5 rounded-full font-semibold text-[11px] ${
            role === 'Admin' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
            role === 'Doctor' ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30' :
            role === 'Receptionist' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
            'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
          }`}>
            {role}
          </span>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-thin">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            {activeWorkspace === 'clinic' ? 'Clinical Operations' : 'Project Management'}
          </div>

          {filteredNav.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-md shadow-teal-900/40 font-semibold'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  }`
                }
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase bg-teal-500/30 text-teal-200 rounded border border-teal-400/30">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Workspace Footer */}
        <div className="p-4 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between bg-slate-950/40">
          <span>SCMS Healthcare Platform</span>
          <span className="text-teal-500 font-mono">v1.0</span>
        </div>
      </aside>
    </>
  );
}
