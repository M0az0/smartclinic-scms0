import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  Menu,
  Bell,
  User,
  LogOut,
  ChevronDown,
  ShieldCheck,
  Stethoscope,
  FolderKanban,
  Activity
} from 'lucide-react';

export default function Header({ onMenuClick }) {
  const { user, profile, role, switchRole, logout } = useAuth();
  const { activeWorkspace, toggleWorkspace, isProjectWorkspaceAllowed } = useWorkspace();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleRoleSelect = (newRole) => {
    switchRole(newRole);
    setDropdownOpen(false);
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between shadow-xs">
      {/* Left section: Mobile menu & Workspace Badge */}
      <div className="flex items-center space-x-3 sm:space-x-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Active Workspace Pill */}
        <div className="flex items-center space-x-2">
          <div className={`px-3 py-1.5 rounded-xl border flex items-center space-x-2 text-xs font-semibold ${
            activeWorkspace === 'clinic'
              ? 'bg-teal-50 text-teal-700 border-teal-200'
              : 'bg-cyan-50 text-cyan-700 border-cyan-200'
          }`}>
            {activeWorkspace === 'clinic' ? (
              <Stethoscope className="w-4 h-4 text-teal-600" />
            ) : (
              <FolderKanban className="w-4 h-4 text-cyan-600" />
            )}
            <span className="hidden sm:inline">
              {activeWorkspace === 'clinic' ? 'Clinic Management Workspace' : 'Project Management Workspace'}
            </span>
            <span className="sm:hidden">
              {activeWorkspace === 'clinic' ? 'Clinic' : 'Project'}
            </span>
          </div>

          {isProjectWorkspaceAllowed && (
            <button
              onClick={toggleWorkspace}
              className="text-xs text-slate-500 hover:text-teal-600 underline font-medium hidden md:inline-block ml-2 cursor-pointer"
            >
              Switch to {activeWorkspace === 'clinic' ? 'Project Workspace' : 'Clinic Workspace'}
            </button>
          )}
        </div>
      </div>

      {/* Right section: System status, Notifications & Profile dropdown */}
      <div className="flex items-center space-x-3">
        {/* Connection status indicator */}
        <div className="hidden xl:flex items-center space-x-2 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <Activity className="w-3.5 h-3.5 text-emerald-600" />
          <span>System Online</span>
        </div>

        {/* Notifications */}
        <button
          className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors relative"
          title="Notifications"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-teal-500 rounded-full"></span>
        </button>

        {/* Profile / Role Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center space-x-2.5 p-1.5 rounded-xl hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all"
          >
            <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : (user?.email ? user.email.charAt(0).toUpperCase() : 'U')}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-slate-800 leading-tight">
                {profile?.full_name || user?.email || 'User'}
              </div>
              <div className="text-[10px] text-slate-500 flex items-center space-x-1">
                <ShieldCheck className="w-3 h-3 text-teal-600 inline" />
                <span>{role}</span>
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 py-2 text-xs divide-y divide-slate-100">
              <div className="px-4 py-2 text-slate-500">
                <div className="font-semibold text-slate-800">{profile?.full_name || 'Active User'}</div>
                <div className="text-[11px] text-slate-500 truncate">{user?.email || ''}</div>
              </div>

              {/* Role Simulator Switcher */}
              <div className="py-2 px-2">
                <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400 tracking-wider">Switch Role Preview</div>
                {['Admin', 'Doctor', 'Receptionist', 'Patient'].map((r) => (
                  <button
                    key={r}
                    onClick={() => handleRoleSelect(r)}
                    className={`w-full text-left px-3 py-1.5 rounded-lg flex items-center justify-between transition-colors ${
                      role === r ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{r}</span>
                    {role === r && <span className="w-1.5 h-1.5 rounded-full bg-teal-600"></span>}
                  </button>
                ))}
              </div>

              <div className="pt-2 px-2">
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-lg flex items-center space-x-2 font-medium transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
