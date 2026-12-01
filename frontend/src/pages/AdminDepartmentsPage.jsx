import React, { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { adminApi } from '../services/api';

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    contactEmail: '',
    contactPhone: '',
    slaDays: 7,
    active: true,
  });
  const [error, setError] = useState('');

  async function load() {
    const res = await adminApi.getDepartments();
    setDepartments(res.data || []);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  function openCreate() {
    setEditing(null);
    setForm({ name: '', code: '', description: '', contactEmail: '', contactPhone: '', slaDays: 7, active: true });
    setError('');
    setModalOpen(true);
  }

  function openEdit(d) {
    setEditing(d);
    setForm({
      name: d.name,
      code: d.code,
      description: d.description || '',
      contactEmail: d.contactEmail || '',
      contactPhone: d.contactPhone || '',
      slaDays: d.slaDays || 7,
      active: d.active,
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    try {
      const payload = { ...form, slaDays: Number(form.slaDays) };
      if (editing) {
        await adminApi.updateDepartment(editing.id, payload);
      } else {
        await adminApi.createDepartment(payload);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save department.');
    }
  }

  return (
    <DashboardLayout title="Departments" subtitle="Manage government departments and SLA targets">
      <div className="space-y-5">
        <div className="flex justify-end">
          <button type="button" onClick={openCreate} className="btn-primary text-sm">
            <Plus className="w-4 h-4" />
            <span>Add Department</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((d) => (
            <div key={d.id} className="portal-card p-5 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#1E3A8A]" />
                    <h3 className="font-bold text-sm">{d.name}</h3>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      d.active ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                  >
                    {d.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-2">{d.description}</p>
              </div>

              <div className="pt-3 border-t border-[#E5E7EB] text-xs text-gray-600 space-y-1">
                <div>Code: <span className="font-semibold">{d.code}</span> • SLA: <span className="font-semibold">{d.slaDays} days</span></div>
                <div>Complaints: <span className="font-semibold">{d.totalComplaints}</span> (Resolved: {d.resolvedComplaints})</div>
                <div className="pt-2">
                  <button type="button" onClick={() => openEdit(d)} className="btn-outline text-xs py-1 px-3">
                    Edit Department
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/35 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="portal-card w-full max-w-md p-6 space-y-3.5">
            <h3 className="text-lg font-bold">{editing ? 'Edit Department' : 'Create Department'}</h3>
            {error && <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}
            <input
              type="text"
              required
              placeholder="Department Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Code (e.g. WATER)"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="input-field text-sm"
              />
              <input
                type="number"
                min={1}
                required
                placeholder="SLA Days"
                value={form.slaDays}
                onChange={(e) => setForm({ ...form, slaDays: e.target.value })}
                className="input-field text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="email"
                placeholder="Contact Email"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="input-field text-sm"
              />
              <input
                type="text"
                placeholder="Contact Phone"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className="input-field text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              <span>Active Department</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-outline text-sm">Cancel</button>
              <button type="submit" className="btn-primary text-sm">Save</button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
