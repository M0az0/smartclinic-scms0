import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { paymentService } from '../services/paymentService';
import { patientService } from '../services/patientService';
import {
  CreditCard,
  Plus,
  Search,
  DollarSign,
  CheckCircle2,
  Clock,
  RefreshCw,
  X,
  FileText
} from 'lucide-react';

export default function Payments() {
  const { role, user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [currentPatient, setCurrentPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    patient_id: '',
    amount: 100.00,
    payment_method: 'Credit Card',
    payment_status: 'Paid'
  });

  useEffect(() => {
    loadData();
  }, [role, user]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      let patientRec = null;
      if (role === 'Patient' && user) {
        patientRec = await patientService.getPatientByUserId(user.id);
        setCurrentPatient(patientRec);
      }

      const patientIdParam = (role === 'Patient') ? (patientRec?.id || '00000000-0000-0000-0000-000000000000') : null;

      const [pays, pats] = await Promise.all([
        paymentService.getPayments(patientIdParam),
        role === 'Patient' ? Promise.resolve([]) : patientService.getPatients()
      ]);
      setPayments(pays ?? []);
      setPatients(pats ?? []);
    } catch (err) {
      console.error('Error loading payments:', err);
      setError('Failed to fetch payment records from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePayment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await paymentService.createPayment(formData);
      setIsAddModalOpen(false);
      await loadData();
    } catch (err) {
      alert(`Error creating payment invoice: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (id, newStatus) => {
    try {
      await paymentService.updateStatus(id, newStatus);
      setPayments(prev => prev.map(p => (p.id === id ? { ...p, payment_status: newStatus } : p)));
    } catch (err) {
      alert(`Error updating payment: ${err.message}`);
    }
  };

  const filteredPayments = (payments ?? []).filter(pay => {
    if (role === 'Patient') {
      if (!currentPatient) return false;
      const isMatch = pay.patient_id === currentPatient.id || pay.patients?.user_id === user?.id;
      if (!isMatch) return false;
    }

    const matchesSearch =
      (pay.invoice_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (pay.patients?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || pay.payment_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calculate totals
  const totalRevenue = filteredPayments
    .filter(p => p.payment_status === 'Paid')
    .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

  const pendingRevenue = filteredPayments
    .filter(p => p.payment_status === 'Pending')
    .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {role === 'Patient' ? 'My Invoices & Billing History' : 'Billing & Invoicing'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">Manage patient billing invoices, payment statuses, and revenue statistics</p>
        </div>

        {role !== 'Patient' && (
          <button
            onClick={() => {
              setFormData({
                patient_id: patients[0]?.id || '',
                amount: 100.00,
                payment_method: 'Credit Card',
                payment_status: 'Paid'
              });
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Record New Invoice</span>
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold">{role === 'Patient' ? 'Total Paid Amount' : 'Total Revenue Collected'}</span>
            <div className="text-2xl font-bold text-slate-900 mt-1">${totalRevenue.toFixed(2)}</div>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-200">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-semibold">Pending Outstanding Billing</span>
            <div className="text-2xl font-bold text-amber-700 mt-1">${pendingRevenue.toFixed(2)}</div>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl border border-amber-200">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search invoice number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-hidden"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 focus:outline-hidden"
        >
          <option value="All">All Payment Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Refunded">Refunded</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          Loading Billing Records...
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs">{error}</div>
      ) : filteredPayments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <CreditCard className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-slate-600">No Billing Records Found</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-4">Invoice #</th>
                  <th className="p-4">Patient Name</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Method</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Status</th>
                  {role !== 'Patient' && <th className="p-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 font-mono font-bold text-slate-800">{pay.invoice_number}</td>
                    <td className="p-4 font-semibold text-slate-900">{pay.patients?.full_name}</td>
                    <td className="p-4 font-bold text-slate-900">${Number(pay.amount).toFixed(2)}</td>
                    <td className="p-4 text-slate-600">{pay.payment_method}</td>
                    <td className="p-4 font-mono text-slate-500">{pay.payment_date}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full font-semibold text-[10px] ${
                        pay.payment_status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        pay.payment_status === 'Pending' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                        'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {pay.payment_status}
                      </span>
                    </td>
                    {role !== 'Patient' && (
                      <td className="p-4 text-right">
                        <select
                          value={pay.payment_status}
                          onChange={(e) => handleStatusUpdate(pay.id, e.target.value)}
                          className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          <option value="Paid">Paid</option>
                          <option value="Pending">Pending</option>
                          <option value="Refunded">Refunded</option>
                        </select>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Invoice Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900 text-lg">Record Payment Invoice</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePayment} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Patient *</label>
                <select
                  required
                  value={formData.patient_id}
                  onChange={(e) => setFormData({ ...formData, patient_id: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                >
                  <option value="">-- Choose Patient --</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.full_name} ({p.medical_record_number})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Invoice Amount ($) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Method *</label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                >
                  <option value="Credit Card">Credit Card</option>
                  <option value="Cash">Cash</option>
                  <option value="Insurance">Insurance</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Initial Status *</label>
                <select
                  value={formData.payment_status}
                  onChange={(e) => setFormData({ ...formData, payment_status: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                </select>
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
                  {submitting ? 'Generating Invoice...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
