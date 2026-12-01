import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { officerApi } from '../services/api';

export default function OfficerComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState('IN_PROGRESS');
  const [remarks, setRemarks] = useState('');
  const [resolutionDetails, setResolutionDetails] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await officerApi.getComplaints({
        status: status === 'ALL' ? undefined : status,
        search: search.trim() || undefined,
      });
      setComplaints(res.data || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, search]);

  async function handleQuickUpdate(e) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await officerApi.updateStatus(selected.id, {
        status: newStatus,
        remarks,
        resolutionDetails,
      });
      setSelected(null);
      setRemarks('');
      setResolutionDetails('');
      await load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout title="Assigned Complaints" subtitle="Review details, update progress, and resolve grievances">
      <div className="space-y-5">
        <div className="portal-card p-4 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Complaint ID or Title..."
              className="input-field pl-10 py-2 text-sm"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input-field py-2 text-sm w-full sm:w-52"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        <div className="portal-card overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading...</div>
          ) : complaints.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">No complaints found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F9FAFB] text-xs uppercase text-gray-500 border-b border-[#E5E7EB]">
                  <tr>
                    <th className="px-5 py-3">Complaint ID</th>
                    <th className="px-5 py-3">Title</th>
                    <th className="px-5 py-3">Location</th>
                    <th className="px-5 py-3">Priority</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3.5 font-semibold text-[#1E3A8A]">{c.complaintCode}</td>
                      <td className="px-5 py-3.5 font-medium max-w-xs truncate">{c.title}</td>
                      <td className="px-5 py-3.5 text-gray-600">{c.location}</td>
                      <td className="px-5 py-3.5"><PriorityBadge priority={c.priority} /></td>
                      <td className="px-5 py-3.5"><StatusBadge status={c.status} /></td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <Link to={`/complaints/${c.id}`} className="btn-outline text-xs py-1.5 px-3">
                          Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(c);
                            setNewStatus(c.status === 'ASSIGNED' ? 'IN_PROGRESS' : c.status);
                          }}
                          className="btn-primary text-xs py-1.5 px-3"
                        >
                          Update Status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-gray-900/35 flex items-center justify-center p-4">
          <form onSubmit={handleQuickUpdate} className="portal-card w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold">Update {selected.complaintCode}</h3>
            <div>
              <label className="block text-sm font-medium mb-1">New Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="input-field text-sm"
              >
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Progress Remark</label>
              <textarea
                rows={3}
                required
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter action taken or progress note..."
                className="input-field text-sm"
              />
            </div>
            {newStatus === 'RESOLVED' && (
              <div>
                <label className="block text-sm font-medium mb-1">Resolution Details</label>
                <textarea
                  rows={2}
                  value={resolutionDetails}
                  onChange={(e) => setResolutionDetails(e.target.value)}
                  placeholder="Summary of final resolution..."
                  className="input-field text-sm"
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelected(null)} className="btn-outline text-sm">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary text-sm">
                {saving ? 'Saving...' : 'Update Status'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
