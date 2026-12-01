import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Building2, Calendar, Search, Shield, UserCheck } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import ProgressTracker from '../components/ProgressTracker';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { publicApi } from '../services/api';

export default function TrackComplaintPage() {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';

  const [complaintId, setComplaintId] = useState(initialId);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function lookup(codeToFind) {
    const code = (codeToFind ?? complaintId).trim();
    if (!code) {
      setError('Please enter a Complaint ID (for example, GRV20260001).');
      setResult(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await publicApi.trackComplaint(code);
      setResult(res.data);
    } catch (err) {
      setResult(null);
      setError(
        err.response?.data?.message ||
          `No complaint found with ID "${code}". Please check the ID and try again.`
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialId) {
      lookup(initialId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialId]);

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
      <PublicNavbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="portal-card p-6 sm:p-8 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E3A8A]">Track Your Complaint</h1>
          <p className="text-sm text-gray-600 mt-2">
            Enter your unique Complaint ID to check real-time progress and official status updates.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookup();
            }}
            className="mt-6 max-w-xl mx-auto flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={complaintId}
                onChange={(e) => setComplaintId(e.target.value)}
                placeholder="Enter Your Complaint ID (e.g., GRV20260001)"
                className="input-field pl-10"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary px-6">
              {loading ? 'Searching...' : 'Track Status'}
            </button>
          </form>

          <div className="mt-3 text-xs text-gray-500 inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[#1E3A8A]" />
            <span>For your privacy, personal information and attachments are hidden on public tracking.</span>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="portal-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E5E7EB]">
              <div>
                <div className="text-xs font-semibold text-[#1E3A8A] uppercase tracking-wider">
                  Complaint ID: {result.complaintCode}
                </div>
                <h2 className="text-xl font-bold text-[#1F2937] mt-1">{result.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={result.priority} />
                <StatusBadge status={result.status} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-blue-100">
                <div className="text-xs text-gray-500 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  <span>Department</span>
                </div>
                <div className="font-semibold mt-1">{result.departmentName}</div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-blue-100">
                <div className="text-xs text-gray-500 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  <span>Assigned Officer</span>
                </div>
                <div className="font-semibold mt-1">{result.assignedOfficerName}</div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-blue-100">
                <div className="text-xs text-gray-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  <span>Submission Date</span>
                </div>
                <div className="font-semibold mt-1">
                  {new Date(result.submittedAt).toLocaleDateString()}
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-blue-100">
                <div className="text-xs text-gray-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  <span>Expected Resolution</span>
                </div>
                <div className="font-semibold mt-1">
                  {result.expectedResolutionDate
                    ? new Date(result.expectedResolutionDate).toLocaleDateString()
                    : 'To be confirmed'}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#1F2937] mb-3">Visual Progress Tracker</h3>
              <ProgressTracker currentStatus={result.status} statusHistory={result.statusHistory} />
            </div>

            <div className="p-4 rounded-xl bg-gray-50 border border-[#E5E7EB]">
              <div className="text-xs font-semibold text-gray-500 uppercase">Latest Remarks</div>
              <p className="text-sm text-[#1F2937] mt-1">
                {result.latestRemark || 'No official remarks posted yet.'}
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
