import React, { useEffect, useState } from 'react';
import { projectService } from '../services/projectService';
import {
  AlertTriangle,
  Plus,
  Search,
  ShieldAlert,
  CheckCircle2,
  X,
  Activity
} from 'lucide-react';

export default function Risks() {
  const [risks, setRisks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Modal
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    severity: 'Medium',
    probability: 'Medium',
    impact: 'High',
    owner: 'Backend Lead',
    mitigation_plan: '',
    status: 'Open'
  });

  useEffect(() => {
    loadRisks();
  }, []);

  const loadRisks = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectService.getRisks();
      setRisks(data ?? []);
    } catch (err) {
      console.error('Error loading risks:', err);
      setError('Failed to fetch risk register from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRisk = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await projectService.createRisk(formData);
      setIsAddModalOpen(false);
      await loadRisks();
    } catch (err) {
      alert(`Error creating risk entry: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Calculate Risk Score numerical weight
  const calculateScore = (severity, probability) => {
    const sevWeight = { Low: 1, Medium: 2, High: 3, Critical: 4 }[severity] || 2;
    const probWeight = { Low: 1, Medium: 2, High: 3 }[probability] || 2;
    return sevWeight * probWeight;
  };

  const filteredRisks = (risks ?? []).filter(r => {
    const matchesSearch =
      (r.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.risk_code || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSev = severityFilter === 'All' || r.severity === severityFilter;
    return matchesSearch && matchesSev;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Risk & Issue Register</h1>
          <p className="text-xs text-slate-500 mt-1">Project threat identification, risk score calculation, and mitigation strategies</p>
        </div>

        <button
          onClick={() => {
            setFormData({
              title: '',
              description: '',
              severity: 'Medium',
              probability: 'Medium',
              impact: 'High',
              owner: 'Backend Lead',
              mitigation_plan: '',
              status: 'Open'
            });
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-md transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Record New Risk</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search risk code or title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-hidden"
          />
        </div>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 focus:outline-hidden"
        >
          <option value="All">All Severities</option>
          <option value="Low">Low Severity</option>
          <option value="Medium">Medium Severity</option>
          <option value="High">High Severity</option>
          <option value="Critical">Critical Severity</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Risk Register...
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs">{error}</div>
      ) : filteredRisks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <AlertTriangle className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Risks Recorded</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-4">Risk ID</th>
                  <th className="p-4">Title & Description</th>
                  <th className="p-4">Severity</th>
                  <th className="p-4">Probability x Impact</th>
                  <th className="p-4">Risk Score</th>
                  <th className="p-4">Owner</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRisks.map((r) => {
                  const score = calculateScore(r.severity, r.probability);

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 font-mono font-bold text-teal-700">{r.risk_code}</td>
                      <td className="p-4 max-w-sm">
                        <div className="font-semibold text-slate-900">{r.title}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">{r.description}</div>
                        {r.mitigation_plan && (
                          <div className="text-[10px] text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-100 mt-1">
                            Mitigation: {r.mitigation_plan}
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                          r.severity === 'Critical' ? 'bg-rose-100 text-rose-800' :
                          r.severity === 'High' ? 'bg-amber-100 text-amber-800' :
                          r.severity === 'Medium' ? 'bg-cyan-100 text-cyan-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {r.severity}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-slate-600">
                        Prob: {r.probability} • Impact: {r.impact}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs ${
                          score >= 9 ? 'bg-rose-500 text-white' :
                          score >= 6 ? 'bg-amber-500 text-white' :
                          'bg-teal-600 text-white'
                        }`}>
                          Score: {score}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-slate-700">{r.owner}</td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-700 border border-slate-200">
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Risk Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900 text-lg">Record Project Risk</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRisk} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Risk Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Database connection latency"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Risk Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Details of potential threat..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Severity</label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Probability</label>
                  <select
                    value={formData.probability}
                    onChange={(e) => setFormData({ ...formData, probability: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Impact</label>
                  <select
                    value={formData.impact}
                    onChange={(e) => setFormData({ ...formData, impact: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Risk Owner *</label>
                <input
                  type="text"
                  required
                  value={formData.owner}
                  onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                  placeholder="e.g. Backend Lead"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mitigation Plan</label>
                <textarea
                  rows={2}
                  value={formData.mitigation_plan}
                  onChange={(e) => setFormData({ ...formData, mitigation_plan: e.target.value })}
                  placeholder="Action steps to minimize impact..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-xl shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Saving Risk...' : 'Save Risk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
