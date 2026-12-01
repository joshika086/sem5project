import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, FilePlus2, FileText, FolderClock, Search } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import { complaintApi } from '../services/api';

export default function CitizenDashboard() {
  const [stats, setStats] = useState({
    totalComplaints: 0,
    submittedComplaints: 0,
    inProgressComplaints: 0,
    resolvedComplaints: 0,
  });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([complaintApi.getStats(), complaintApi.getMyComplaints({})])
      .then(([statsRes, listRes]) => {
        setStats(statsRes.data);
        setRecent((listRes.data || []).slice(0, 6));
      })
      .catch(() => setError('Unable to load dashboard data from the server.'))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Total Complaints', value: stats.totalComplaints, icon: FileText, tone: 'bg-[#EFF6FF] text-[#1E3A8A]' },
    { label: 'Submitted Complaints', value: stats.submittedComplaints, icon: FolderClock, tone: 'bg-blue-50 text-blue-700' },
    { label: 'In Progress', value: stats.inProgressComplaints, icon: Clock, tone: 'bg-orange-50 text-orange-700' },
    { label: 'Resolved Complaints', value: stats.resolvedComplaints, icon: CheckCircle2, tone: 'bg-green-50 text-green-700' },
  ];

  return (
    <DashboardLayout title="Citizen Dashboard" subtitle="Overview of your registered grievances">
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="portal-card p-6 bg-[#EFF6FF] border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1E3A8A]">
              Welcome Back! How Can We Help You Today?
            </h2>
            <p className="text-sm text-[#1F2937] mt-1">
              Submit a new grievance with AI-assisted routing or track progress on your existing complaints.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link to="/citizen/lodge" className="btn-primary text-sm">
              <FilePlus2 className="w-4 h-4" />
              <span>Lodge a Complaint</span>
            </Link>
            <Link to="/track" className="btn-outline bg-white text-sm">
              <Search className="w-4 h-4 text-[#1E3A8A]" />
              <span>Track Complaint</span>
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className="portal-card p-5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-gray-500">{c.label}</div>
                  <div className="text-2xl font-bold text-[#1F2937] mt-1">
                    {loading ? '—' : c.value}
                  </div>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${c.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Complaints */}
        <div className="portal-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1F2937]">Recent Complaints</h3>
            <Link to="/citizen/complaints" className="text-sm font-medium text-[#1E3A8A] hover:underline">
              View All
            </Link>
          </div>

          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading your complaints...</div>
          ) : recent.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-gray-500 mb-3">You have not lodged any complaints yet.</p>
              <Link to="/citizen/lodge" className="btn-primary text-sm">
                Lodge Your First Complaint
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F9FAFB] text-xs uppercase text-gray-500 border-b border-[#E5E7EB]">
                  <tr>
                    <th className="px-5 py-3">Complaint ID</th>
                    <th className="px-5 py-3">Complaint Title</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Submission Date</th>
                    <th className="px-5 py-3">Current Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {recent.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3.5 font-semibold text-[#1E3A8A]">{item.complaintCode}</td>
                      <td className="px-5 py-3.5 font-medium text-[#1F2937] max-w-xs truncate">{item.title}</td>
                      <td className="px-5 py-3.5 text-gray-600">{item.departmentName}</td>
                      <td className="px-5 py-3.5 text-gray-600">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/complaints/${item.id}`}
                          className="btn-outline text-xs py-1.5 px-3"
                        >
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
