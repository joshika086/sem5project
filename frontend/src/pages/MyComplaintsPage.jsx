import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { complaintApi } from '../services/api';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'All Complaints' },
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'RESOLVED', label: 'Resolved' },
  { key: 'REJECTED', label: 'Rejected' },
];

export default function MyComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    complaintApi
      .getMyComplaints({
        status: status === 'ALL' ? undefined : status,
        search: search.trim() || undefined,
      })
      .then((res) => setComplaints(res.data || []))
      .catch(() => setComplaints([]))
      .finally(() => setLoading(false));
  }, [status, search]);

  return (
    <DashboardLayout title="My Complaints" subtitle="View, filter, and track all complaints you submitted">
      <div className="space-y-5">
        <div className="portal-card p-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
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
            <Link to="/citizen/lodge" className="btn-primary text-sm">
              Lodge New Complaint
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setStatus(f.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  status === f.key
                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                    : 'bg-white text-[#1F2937] border-[#E5E7EB] hover:bg-[#EFF6FF]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="portal-card overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading complaints...</div>
          ) : complaints.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              No complaints matched your current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F9FAFB] text-xs uppercase text-gray-500 border-b border-[#E5E7EB]">
                  <tr>
                    <th className="px-5 py-3">Complaint ID</th>
                    <th className="px-5 py-3">Title</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Date Submitted</th>
                    <th className="px-5 py-3">Priority</th>
                    <th className="px-5 py-3">Current Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3.5 font-semibold text-[#1E3A8A]">{c.complaintCode}</td>
                      <td className="px-5 py-3.5 font-medium max-w-xs truncate">{c.title}</td>
                      <td className="px-5 py-3.5 text-gray-600">{c.departmentName}</td>
                      <td className="px-5 py-3.5 text-gray-600">{new Date(c.createdAt).toLocaleDateString()}</td>
                      <td className="px-5 py-3.5"><PriorityBadge priority={c.priority} /></td>
                      <td className="px-5 py-3.5"><StatusBadge status={c.status} /></td>
                      <td className="px-5 py-3.5 text-right">
                        <Link to={`/complaints/${c.id}`} className="btn-outline text-xs py-1.5 px-3">
                          View Details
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
    </DashboardLayout>
  );
}
