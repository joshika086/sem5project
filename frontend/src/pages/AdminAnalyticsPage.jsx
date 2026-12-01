import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock, Download, Flame, Star } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { HorizontalBarChart, ResolvedVsPendingChart } from '../components/SimpleCharts';
import { adminApi } from '../services/api';

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .getAnalytics()
      .then((res) => setAnalytics(res.data))
      .finally(() => setLoading(false));
  }, []);

  async function handleExportCsv() {
    const res = await adminApi.exportCsv();
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'grievance-report.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }

  return (
    <DashboardLayout title="Reports and Analytics" subtitle="Department performance, officer workload, satisfaction ratings, and CSV export">
      <div className="space-y-6">
        <div className="flex justify-end">
          <button type="button" onClick={handleExportCsv} className="btn-primary text-sm">
            <Download className="w-4 h-4" />
            <span>Export Complaint Report (CSV)</span>
          </button>
        </div>

        {loading || !analytics ? (
          <div className="portal-card p-6 text-sm text-gray-500">Loading analytics...</div>
        ) : (
          <>
            {/* Advanced Analytics KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="portal-card p-5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-gray-500">Avg. Resolution Time</div>
                  <div className="text-2xl font-bold mt-1">{analytics.averageResolutionHours} hrs</div>
                </div>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-[#EFF6FF] text-[#1E3A8A]">
                  <Clock className="w-5 h-5" />
                </div>
              </div>

              <div className="portal-card p-5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-gray-500">High-Priority Complaints</div>
                  <div className="text-2xl font-bold mt-1">{analytics.highPriorityComplaints}</div>
                </div>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-red-50 text-red-700">
                  <Flame className="w-5 h-5" />
                </div>
              </div>

              <div className="portal-card p-5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-gray-500">Overdue / Escalated</div>
                  <div className="text-2xl font-bold mt-1">
                    {analytics.overdueComplaints} / {analytics.escalatedComplaints}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-orange-50 text-orange-700">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </div>

              <div className="portal-card p-5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-gray-500">Citizen Satisfaction</div>
                  <div className="text-2xl font-bold mt-1">
                    {analytics.feedbackStats?.averageRating || 0} / 5
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {analytics.feedbackStats?.totalFeedbacks || 0} ratings ({analytics.feedbackStats?.reopenedCount || 0} reopened)
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-green-50 text-green-700">
                  <Star className="w-5 h-5" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="portal-card p-6 space-y-4">
                <h2 className="text-base font-bold">Resolved vs Pending Complaints</h2>
                <ResolvedVsPendingChart
                  resolved={analytics.resolvedComplaints}
                  pending={analytics.pendingComplaints}
                  rejected={analytics.rejectedComplaints}
                />
              </div>

              <div className="portal-card p-6 space-y-4">
                <h2 className="text-base font-bold">Complaints by Priority</h2>
                <HorizontalBarChart
                  data={analytics.byPriority}
                  labelKey="priority"
                  valueKey="count"
                  color="#1E3A8A"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="portal-card p-6 space-y-4">
                <h2 className="text-base font-bold">Total Complaints by Department</h2>
                <HorizontalBarChart
                  data={analytics.byDepartment}
                  labelKey="departmentName"
                  valueKey="total"
                  color="#1E3A8A"
                />
              </div>

              <div className="portal-card p-6 space-y-4">
                <h2 className="text-base font-bold">Monthly Complaint Statistics</h2>
                <HorizontalBarChart
                  data={analytics.monthlyStats}
                  labelKey="month"
                  valueKey="total"
                  color="#2563EB"
                />
              </div>
            </div>

            {/* Officer-Wise Workload */}
            <div className="portal-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-bold">Officer-Wise Workload</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F9FAFB] text-xs uppercase text-gray-500 border-b border-[#E5E7EB]">
                    <tr>
                      <th className="px-5 py-3">Officer</th>
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3">Active Workload</th>
                      <th className="px-5 py-3">Resolved</th>
                      <th className="px-5 py-3">Total Assigned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {(analytics.officerWorkload || []).map((o) => (
                      <tr key={o.officerId} className="hover:bg-gray-50">
                        <td className="px-5 py-3.5 font-medium">{o.officerName}</td>
                        <td className="px-5 py-3.5 text-gray-600">{o.departmentName}</td>
                        <td className="px-5 py-3.5 text-orange-700 font-semibold">{o.activeComplaints}</td>
                        <td className="px-5 py-3.5 text-green-700 font-semibold">{o.resolvedComplaints}</td>
                        <td className="px-5 py-3.5 font-semibold text-[#1E3A8A]">{o.totalAssigned}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Department-Wise Performance */}
            <div className="portal-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-bold">Department-Wise Performance</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F9FAFB] text-xs uppercase text-gray-500 border-b border-[#E5E7EB]">
                    <tr>
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3">Total</th>
                      <th className="px-5 py-3">Resolved</th>
                      <th className="px-5 py-3">Pending</th>
                      <th className="px-5 py-3">Resolution Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {analytics.byDepartment.map((d) => (
                      <tr key={d.departmentId} className="hover:bg-gray-50">
                        <td className="px-5 py-3.5 font-medium">{d.departmentName}</td>
                        <td className="px-5 py-3.5">{d.total}</td>
                        <td className="px-5 py-3.5 text-green-700 font-semibold">{d.resolved}</td>
                        <td className="px-5 py-3.5 text-orange-700 font-semibold">{d.pending}</td>
                        <td className="px-5 py-3.5 font-semibold text-[#1E3A8A]">{d.resolutionRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
