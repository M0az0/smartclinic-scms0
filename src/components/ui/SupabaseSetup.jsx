import React, { useState } from 'react';
import { Database, ShieldAlert, CheckCircle2, Copy, ExternalLink, Terminal } from 'lucide-react';

export default function SupabaseSetup() {
  const [copied, setCopied] = useState(false);

  const envTemplate = `VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-actual-anon-key`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(envTemplate);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-2xl w-full bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-600 to-cyan-600 p-6 text-white">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-white/10 backdrop-blur-md rounded-xl">
              <Database className="w-8 h-8 text-teal-200" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Smart Clinic Management System</h1>
              <p className="text-teal-100 text-sm">Supabase Database Connection Required</p>
            </div>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start space-x-4 bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl">
            <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm">
              <h2 className="font-semibold text-amber-200 text-base mb-1">Database Not Configured</h2>
              <p className="text-amber-300/80">
                SCMS is configured to run strictly on **Supabase PostgreSQL** with zero fake mock data. 
                Please set up your `.env` file with valid Supabase credentials to proceed.
              </p>
            </div>
          </div>

          {/* Quick Setup Instructions */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2">
              <Terminal className="w-5 h-5 text-teal-400" />
              Quick Setup Steps
            </h3>
            
            <ol className="space-y-3 text-sm text-slate-300 list-decimal list-inside bg-slate-900/50 p-4 rounded-xl border border-slate-700/60">
              <li>Create a project on <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-teal-400 hover:underline inline-flex items-center gap-1">Supabase.com <ExternalLink className="w-3 h-3" /></a></li>
              <li>Execute the database script located in <code className="bg-slate-800 text-teal-300 px-2 py-0.5 rounded font-mono text-xs">supabase/schema.sql</code> in your Supabase SQL Editor.</li>
              <li>Create a <code className="bg-slate-800 text-teal-300 px-2 py-0.5 rounded font-mono text-xs">.env</code> file in your project root folder with your credentials:</li>
            </ol>
          </div>

          {/* Code Box */}
          <div className="relative">
            <div className="flex items-center justify-between bg-slate-950 px-4 py-2 rounded-t-xl text-xs font-mono text-slate-400 border border-slate-700 border-b-0">
              <span>.env</span>
              <button
                onClick={copyToClipboard}
                className="flex items-center gap-1.5 text-teal-400 hover:text-teal-300 transition-colors"
              >
                {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy Template'}
              </button>
            </div>
            <pre className="bg-slate-950 p-4 rounded-b-xl border border-slate-700 font-mono text-xs text-teal-300 overflow-x-auto">
              {envTemplate}
            </pre>
          </div>

          {/* Footer Note */}
          <div className="pt-2 border-t border-slate-700/80 flex items-center justify-between text-xs text-slate-400">
            <span>SCMS University Capstone Project</span>
            <span className="text-teal-400 font-mono">v1.0.0</span>
          </div>
        </div>
      </div>
    </div>
  );
}
