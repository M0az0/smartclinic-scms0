import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { isSupabaseConfigured } from './lib/supabase';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WorkspaceProvider } from './context/WorkspaceContext';
import SupabaseSetup from './components/ui/SupabaseSetup';
import Layout from './components/layout/Layout';
import { ShieldAlert } from 'lucide-react';

// Page Imports
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import Doctors from './pages/Doctors';
import Receptionists from './pages/Receptionists';
import Departments from './pages/Departments';
import Appointments from './pages/Appointments';
import MedicalRecords from './pages/MedicalRecords';
import Prescriptions from './pages/Prescriptions';
import Payments from './pages/Payments';
import AIAssistant from './pages/AIAssistant';
import ProjectDashboard from './pages/ProjectDashboard';
import Tasks from './pages/Tasks';
import Milestones from './pages/Milestones';
import Risks from './pages/Risks';
import Team from './pages/Team';
import Documents from './pages/Documents';
import Settings from './pages/Settings';
import AuditLogs from './pages/AuditLogs';
import Login from './pages/Login';

// Protected Route Guard Wrapper
function ProtectedRoute({ children, pageKey, requireAdmin = false }) {
  const { user, role, hasPermission, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="flex items-center space-x-3 text-slate-500 text-sm font-medium">
          <div className="w-5 h-5 border-2 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Loading SCMS System...</span>
        </div>
      </div>
    );
  }

  // Require active authentication session
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Strictly enforce Admin-only boundary for Project Management Workspace
  if (requireAdmin && role !== 'Admin') {
    return (
      <div className="bg-rose-50 border-2 border-rose-200 text-rose-800 p-8 rounded-2xl max-w-2xl mx-auto my-8 shadow-sm space-y-3">
        <div className="flex items-center space-x-3 text-rose-700">
          <ShieldAlert className="w-8 h-8 shrink-0" />
          <h2 className="font-bold text-xl">Project Workspace Restricted</h2>
        </div>
        <p className="text-sm text-rose-700 leading-relaxed">
          Access to the Project Management Workspace is restricted exclusively to System Administrators. 
          Your current authorized role (<strong>{role}</strong>) does not have permission to view this section.
        </p>
      </div>
    );
  }

  if (pageKey && !hasPermission(pageKey)) {
    return (
      <div className="bg-amber-50 border border-amber-200 text-amber-800 p-6 rounded-2xl max-w-2xl mx-auto my-8 space-y-2">
        <h2 className="font-bold text-lg">Access Restricted</h2>
        <p className="text-sm">Your current role ({role}) does not have permission to view this section.</p>
      </div>
    );
  }

  return children;
}

export default function App() {
  // If Supabase credentials are missing, render the Configuration screen
  if (!isSupabaseConfigured) {
    return <SupabaseSetup />;
  }

  return (
    <AuthProvider>
      <WorkspaceProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />

            {/* Application Main Layout */}
            <Route path="/" element={<Layout />}>
              {/* Clinic Workspace Routes */}
              <Route index element={<ProtectedRoute pageKey="dashboard"><Dashboard /></ProtectedRoute>} />
              <Route path="patients" element={<ProtectedRoute pageKey="patients"><Patients /></ProtectedRoute>} />
              <Route path="doctors" element={<ProtectedRoute pageKey="doctors"><Doctors /></ProtectedRoute>} />
              <Route path="receptionists" element={<ProtectedRoute pageKey="receptionists"><Receptionists /></ProtectedRoute>} />
              <Route path="departments" element={<ProtectedRoute pageKey="departments"><Departments /></ProtectedRoute>} />
              <Route path="appointments" element={<ProtectedRoute pageKey="appointments"><Appointments /></ProtectedRoute>} />
              <Route path="medical-records" element={<ProtectedRoute pageKey="medical-records"><MedicalRecords /></ProtectedRoute>} />
              <Route path="prescriptions" element={<ProtectedRoute pageKey="prescriptions"><Prescriptions /></ProtectedRoute>} />
              <Route path="payments" element={<ProtectedRoute pageKey="payments"><Payments /></ProtectedRoute>} />
              <Route path="ai-assistant" element={<ProtectedRoute pageKey="ai-assistant"><AIAssistant /></ProtectedRoute>} />

              {/* Project Management Workspace Routes (ADMIN ONLY) */}
              <Route path="project-dashboard" element={<ProtectedRoute pageKey="projects" requireAdmin><ProjectDashboard /></ProtectedRoute>} />
              <Route path="tasks" element={<ProtectedRoute pageKey="tasks" requireAdmin><Tasks /></ProtectedRoute>} />
              <Route path="milestones" element={<ProtectedRoute pageKey="milestones" requireAdmin><Milestones /></ProtectedRoute>} />
              <Route path="risks" element={<ProtectedRoute pageKey="risks" requireAdmin><Risks /></ProtectedRoute>} />
              <Route path="team" element={<ProtectedRoute pageKey="team" requireAdmin><Team /></ProtectedRoute>} />
              <Route path="documents" element={<ProtectedRoute pageKey="documents" requireAdmin><Documents /></ProtectedRoute>} />
              <Route path="settings" element={<ProtectedRoute pageKey="settings" requireAdmin><Settings /></ProtectedRoute>} />
              <Route path="audit-logs" element={<ProtectedRoute requireAdmin><AuditLogs /></ProtectedRoute>} />

              {/* Fallback Route */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </WorkspaceProvider>
    </AuthProvider>
  );
}
