import React, { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { adminApi } from '../services/api';

export default function AdminOfficersPage() {
  const [officers, setOfficers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    password: '',
    departmentId: '',
    designation: 'Department Grievance Officer',
    employeeCode: '',
  });
  const [error, setError] = useState('');

  async function load() {
    const [oRes, dRes] = await Promise.all([adminApi.getOfficers(), adminApi.getDepartments()]);
    setOfficers(oRes.data || []);
    const depts = dRes.data || [];
    setDepartments(depts);
    if (depts.length > 0 && !form.departmentId) {
      setForm((p) => ({ ...p, departmentId: String(depts[0].id) }));
    }
  }

  useEffect(() => {
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await adminApi.createOfficer({
        ...form,
        departmentId: Number(form.departmentId),
      });
      setModalOpen(false);
      setForm({
        fullName: '',
        email: '',
        mobileNumber: '',
        password: '',
        departmentId: departments[0] ? String(departments[0].id) : '',
        designation: 'Department Grievance Officer',
        employeeCode: '',
      });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create officer account.');
    }
  }

  async function handleToggleActive(o) {
    await adminApi.updateOfficer(o.id, {
      departmentId: o.departmentId,
      designation: o.designation,
      active: !o.active,
    });
    await load();
  }

  return (
    <DashboardLayout title="Manage Officers" subtitle="Create and manage department officer accounts">
      <div className="space-y-5">
        <div className="flex justify-end">
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary text-sm">
            <UserPlus className="w-4 h-4" />
            <span>Add Department Officer</span>
          </button>
        </div>

        <div className="portal-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F9FAFB] text-xs uppercase text-gray-500 border-b border-[#E5E7EB]">
                <tr>
                  <th className="px-5 py-3">Employee Code</th>
                  <th className="px-5 py-3">Officer Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Designation</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {officers.map((o) => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5 font-semibold text-[#1E3A8A]">{o.employeeCode}</td>
                    <td className="px-5 py-3.5 font-medium">{o.fullName}</td>
                    <td className="px-5 py-3.5 text-gray-600">{o.email}</td>
                    <td className="px-5 py-3.5">{o.departmentName}</td>
                    <td className="px-5 py-3.5 text-gray-600">{o.designation}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          o.active ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {o.active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(o)}
                        className="btn-outline text-xs py-1 px-3"
                      >
                        {o.active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/35 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="portal-card w-full max-w-md p-6 space-y-3.5">
            <h3 className="text-lg font-bold">Create Department Officer</h3>
            {error && <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}
            <input
              type="text"
              required
              placeholder="Full Name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="input-field text-sm"
            />
            <input
              type="email"
              required
              placeholder="Official Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="tel"
                required
                placeholder="Mobile Number"
                value={form.mobileNumber}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                className="input-field text-sm"
              />
              <input
                type="text"
                required
                placeholder="Employee Code"
                value={form.employeeCode}
                onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
                className="input-field text-sm"
              />
            </div>
            <select
              required
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
              className="input-field text-sm"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Designation"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              className="input-field text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Initial Password (min 6 chars)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="input-field text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-outline text-sm">Cancel</button>
              <button type="submit" className="btn-primary text-sm">Create Officer</button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
