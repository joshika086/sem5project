import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  FolderClock,
  Inbox,
  Star,
  XCircle,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { adminApi } from '../services/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalComplaints: 0,
    submittedComplaints: 0,
    pendingComplaints: 0,
    inProgressComplaints: 0,
    resolvedComplaints: 0,
    rejectedComplaints: 0,
  });
  const [analytics, setAnalytics] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminApi.getStats(), adminApi.getComplaints({}), adminApi.getAnalytics()])
      .then(([sRes, cRes, aRes]) => {
        setStats(sRes.data);
        setRecent((cRes.data || []).slice(0, 8));
        setAnalytics(aRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Total Complaints', value: stats.totalComplaints, icon: FileText, tone: 'bg-[#EFF6FF] text-[#1E3A8A]' },
    { label: 'New Complaints', value: stats.submittedComplaints, icon: Inbox, tone: 'bg-blue-50 text-blue-700' },
    { label: 'Pending Complaints', value: stats.pendingComplaints, icon: FolderClock, tone: 'bg-orange-50 text-orange-700' },
    { label: 'In Progress', value: stats.inProgressComplaints, icon: Clock, tone: 'bg-orange-50 text-orange-700' },
    { label: 'Resolved Complaints', value: stats.resolvedComplaints, icon: CheckCircle2, tone: 'bg-green-50 text-green-700' },
    { label: 'Rejected Complaints', value: stats.rejectedComplaints, icon: XCircle, tone: 'bg-red-50 text-red-700' },
  ];

  return (
    <DashboardLayout title="Administrator Dashboard" subtitle="Central grievance monitoring and management">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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

        {/* SLA & Feedback Overview Strip (using exact existing card pattern) */}
        {analytics && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="portal-card p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Overdue SLA Complaints</div>
                <div className="text-xl font-bold text-orange-700 mt-0.5">{analytics.overdueComplaints}</div>
              </div>
              <AlertTriangle className="w-5 h-5 text-orange-600" />
            </div>
            <div className="portal-card p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Avg. Resolution Time</div>
                <div className="text-xl font-bold text-[#1E3A8A] mt-0.5">{analytics.averageResolutionHours} hrs</div>
              </div>
              <Clock className="w-5 h-5 text-[#1E3A8A]" />
            </div>
            <div className="portal-card p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Citizen Satisfaction</div>
                <div className="text-xl font-bold text-green-700 mt-0.5">
                  {analytics.feedbackStats?.averageRating || 0} / 5 ({analytics.feedbackStats?.totalFeedbacks || 0})
                </div>
              </div>
              <Star className="w-5 h-5 text-green-600" />
            </div>
          </div>
        )}

        <div className="portal-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-base font-bold">Latest Citizen Grievances</h2>
            <Link to="/admin/complaints" className="text-sm font-medium text-[#1E3A8A] hover:underline">
              Manage All Complaints
            </Link>
          </div>
          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading complaints...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F9FAFB] text-xs uppercase text-gray-500 border-b border-[#E5E7EB]">
                  <tr>
                    <th className="px-5 py-3">Complaint ID</th>
                    <th className="px-5 py-3">Title</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Officer</th>
                    <th className="px-5 py-3">Priority</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {recent.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3.5 font-semibold text-[#1E3A8A]">
                        {c.complaintCode}
                        {c.overdue && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 text-[10px]">
                            Overdue
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-medium max-w-xs truncate">{c.title}</td>
                      <td className="px-5 py-3.5 text-gray-600">{c.departmentName}</td>
                      <td className="px-5 py-3.5 text-gray-600">{c.assignedOfficerName || 'Unassigned'}</td>
                      <td className="px-5 py-3.5"><PriorityBadge priority={c.priority} /></td>
                      <td className="px-5 py-3.5"><StatusBadge status={c.status} /></td>
                      <td className="px-5 py-3.5 text-right">
                        <Link to={`/complaints/${c.id}`} className="btn-outline text-xs py-1.5 px-3">
                          Manage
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
