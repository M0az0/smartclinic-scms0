import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  Settings as SettingsIcon,
  ShieldCheck,
  Database,
  Bot,
  User,
  CheckCircle2,
  AlertCircle,
  Activity,
  Sliders
} from 'lucide-react';

export default function Settings() {
  const { user, profile, role, switchRole } = useAuth();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Settings & Health</h1>
          <p className="text-xs text-slate-500 mt-1">Application diagnostics, role authorization simulator, and database status</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Profile & Active Role Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900 text-base flex items-center gap-2 border-b border-slate-100 pb-3">
            <User className="w-5 h-5 text-teal-600" />
            Active User Profile & Authorization
          </h2>

          <div className="space-y-3 text-xs bg-slate-50 p-4 rounded-xl">
            <div>
              <span className="text-slate-400 font-medium">User Full Name:</span>
              <p className="font-bold text-slate-900 text-sm mt-0.5">{profile?.full_name || 'Dr. Administrator'}</p>
            </div>
            <div>
              <span className="text-slate-400 font-medium">Email Account:</span>
              <p className="font-semibold text-slate-800 font-mono mt-0.5">{user?.email || 'admin@smartclinic.edu'}</p>
            </div>
            <div>
              <span className="text-slate-400 font-medium">Active Authorized Role:</span>
              <div className="mt-1">
                <span className="px-3 py-1 bg-purple-100 text-purple-800 font-bold rounded-lg border border-purple-200 text-xs">
                  {role}
                </span>
              </div>
            </div>
          </div>

          {/* Role Simulator Switcher */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="block text-xs font-bold text-slate-700">Simulate Role Authorization Preview:</label>
            <div className="grid grid-cols-3 gap-2">
              {['Admin', 'Doctor', 'Receptionist'].map((r) => (
                <button
                  key={r}
                  onClick={() => switchRole(r)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                    role === r
                      ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400">
              Switching roles updates sidebar permissions live across Clinical and Project workspaces.
            </p>
          </div>
        </div>

        {/* Database & Infrastructure Health */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900 text-base flex items-center gap-2 border-b border-slate-100 pb-3">
            <Database className="w-5 h-5 text-teal-600" />
            Infrastructure Status Diagnostics
          </h2>

          <div className="space-y-3 text-xs">
            {/* Supabase Connection */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Database className="w-5 h-5 text-teal-600" />
                <div>
                  <h3 className="font-bold text-slate-900 text-xs">Supabase PostgreSQL Database</h3>
                  <p className="text-[10px] text-slate-500 font-mono">20 Relational 3NF Tables</p>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] flex items-center gap-1 ${
                isSupabaseConfigured
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-amber-100 text-amber-800 border border-amber-200'
              }`}>
                <CheckCircle2 className="w-3 h-3" />
                {isSupabaseConfigured ? 'Connected (Live)' : 'Environment Warning'}
              </span>
            </div>

            {/* AI Engine Status */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Bot className="w-5 h-5 text-cyan-600" />
                <div>
                  <h3 className="font-bold text-slate-900 text-xs">AI Clinical Support Engine</h3>
                  <p className="text-[10px] text-slate-500 font-mono">Triage Rules Matrix v1.0</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full font-bold text-[10px] bg-cyan-100 text-cyan-800 border border-cyan-200 flex items-center gap-1">
                <Activity className="w-3 h-3 text-cyan-600" /> Operational
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
