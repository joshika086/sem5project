import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, FolderKanban, Inbox } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { officerApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function OfficerDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalComplaints: 0,
    submittedComplaints: 0,
    inProgressComplaints: 0,
    resolvedComplaints: 0,
  });
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([officerApi.getStats(), officerApi.getComplaints({})])
      .then(([sRes, cRes]) => {
        setStats(sRes.data);
        setComplaints((cRes.data || []).slice(0, 8));
      })
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Total Assigned Complaints', value: stats.totalComplaints, icon: FolderKanban, tone: 'bg-[#EFF6FF] text-[#1E3A8A]' },
    { label: 'New Complaints', value: stats.submittedComplaints, icon: Inbox, tone: 'bg-blue-50 text-blue-700' },
    { label: 'In Progress', value: stats.inProgressComplaints, icon: Clock, tone: 'bg-orange-50 text-orange-700' },
    { label: 'Resolved Complaints', value: stats.resolvedComplaints, icon: CheckCircle2, tone: 'bg-green-50 text-green-700' },
  ];

  return (
    <DashboardLayout
      title="Department Officer Dashboard"
      subtitle={`${user?.departmentName || 'Department'} • ${user?.designation || 'Officer'}`}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className="portal-card p-5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-gray-500">{c.label}</div>
                  <div className="text-2xl font-bold mt-1">{loading ? '—' : c.value}</div>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${c.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        <div className="portal-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-base font-bold">Assigned & Department Complaints</h2>
            <Link to="/officer/complaints" className="text-sm font-medium text-[#1E3A8A] hover:underline">
              Manage All
            </Link>
          </div>
          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading assigned complaints...</div>
          ) : complaints.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">No complaints currently assigned to your department.</div>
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
                    <th className="px-5 py-3 text-right">Action</th>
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
                      <td className="px-5 py-3.5 text-right">
                        <Link to={`/complaints/${c.id}`} className="btn-primary text-xs py-1.5 px-3">
                          Open & Update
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
