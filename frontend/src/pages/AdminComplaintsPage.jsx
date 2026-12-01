import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { adminApi } from '../services/api';

export default function AdminComplaintsPage() {
  const [searchParams] = useSearchParams();
  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [officers, setOfficers] = useState([]);

  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [priority, setPriority] = useState('ALL');
  const [status, setStatus] = useState(searchParams.get('status') || 'ALL');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [overdueNotice, setOverdueNotice] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const paramStatus = searchParams.get('status');
    if (paramStatus) {
      setStatus(paramStatus);
    } else {
      setStatus('ALL');
    }
  }, [searchParams]);

  const [assignModal, setAssignModal] = useState(null);
  const [officerId, setOfficerId] = useState('');
  const [assignRemark, setAssignRemark] = useState('');

  useEffect(() => {
    adminApi.getDepartments().then((res) => setDepartments(res.data || [])).catch(() => {});
    adminApi.getOfficers().then((res) => setOfficers(res.data || [])).catch(() => {});
  }, []);

  async function loadComplaints() {
    setLoading(true);
    try {
      const res = await adminApi.getComplaints({
        departmentId: departmentId || undefined,
        priority: priority === 'ALL' ? undefined : priority,
        status: status === 'ALL' ? undefined : status,
        search: search.trim() || undefined,
        overdueOnly: overdueOnly || undefined,
      });
      setComplaints(res.data || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departmentId, priority, status, search, overdueOnly]);

  async function handleCheckOverdue() {
    const res = await adminApi.checkOverdue();
    const count = (res.data || []).length;
    setOverdueNotice(
      count > 0
        ? `${count} overdue complaint(s) detected and admin alerts updated.`
        : 'No overdue complaints found right now.'
    );
  }

  async function handleAssign(e) {
    e.preventDefault();
    if (!assignModal || !officerId) return;
    await adminApi.assignComplaint(assignModal.id, {
      officerId: Number(officerId),
      remarks: assignRemark || undefined,
    });
    setAssignModal(null);
    setOfficerId('');
    setAssignRemark('');
    await loadComplaints();
  }

  return (
    <DashboardLayout title="All Complaints & Assignment" subtitle="Search, filter, and assign grievances to officers">
      <div className="space-y-5">
        <div className="portal-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Complaint ID or Title"
              className="input-field pl-10 py-2 text-sm"
            />
          </div>

          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="input-field py-2 text-sm"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="input-field py-2 text-sm"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input-field py-2 text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <div className="lg:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1F2937] cursor-pointer">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
              />
              <span>Show Overdue SLA Complaints Only</span>
            </label>
            <div className="flex items-center gap-3">
              {overdueNotice && <span className="text-xs text-[#1E3A8A] font-medium">{overdueNotice}</span>}
              <button type="button" onClick={handleCheckOverdue} className="btn-secondary text-xs py-1.5 px-3">
                Scan Overdue Complaints
              </button>
            </div>
          </div>
        </div>

        <div className="portal-card overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading complaints...</div>
          ) : complaints.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">No complaints match your filters.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F9FAFB] text-xs uppercase text-gray-500 border-b border-[#E5E7EB]">
                  <tr>
                    <th className="px-5 py-3">ID</th>
                    <th className="px-5 py-3">Title</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Assigned Officer</th>
                    <th className="px-5 py-3">Priority</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3.5 font-semibold text-[#1E3A8A]">
                        <div>{c.complaintCode}</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {c.overdue && (
                            <span className="px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 text-[10px]">
                              Overdue
                            </span>
                          )}
                          {c.escalated && (
                            <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[10px]">
                              Escalated L{c.escalationLevel}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-medium max-w-xs truncate">{c.title}</td>
                      <td className="px-5 py-3.5 text-gray-600">{c.departmentName}</td>
                      <td className="px-5 py-3.5 text-gray-600">{c.assignedOfficerName || 'Unassigned'}</td>
                      <td className="px-5 py-3.5"><PriorityBadge priority={c.priority} /></td>
                      <td className="px-5 py-3.5"><StatusBadge status={c.status} /></td>
                      <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setAssignModal(c)}
                          className="btn-secondary text-xs py-1.5 px-3"
                        >
                          Assign
                        </button>
                        <Link to={`/complaints/${c.id}`} className="btn-outline text-xs py-1.5 px-3">
                          Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {assignModal && (
        <div className="fixed inset-0 z-50 bg-gray-900/35 flex items-center justify-center p-4">
          <form onSubmit={handleAssign} className="portal-card w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold">Assign {assignModal.complaintCode}</h3>
            <p className="text-xs text-gray-600">{assignModal.title}</p>
            <div>
              <label className="block text-sm font-medium mb-1">Select Officer</label>
              <select
                required
                value={officerId}
                onChange={(e) => setOfficerId(e.target.value)}
                className="input-field text-sm"
              >
                <option value="">-- Choose Department Officer --</option>
                {officers
                  .filter((o) => o.active)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.fullName} ({o.departmentName})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Assignment Remark (Optional)</label>
              <input
                type="text"
                value={assignRemark}
                onChange={(e) => setAssignRemark(e.target.value)}
                placeholder="Instructions for officer..."
                className="input-field text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAssignModal(null)} className="btn-outline text-sm">
                Cancel
              </button>
              <button type="submit" className="btn-primary text-sm">
                Confirm Assignment
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
