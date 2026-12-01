import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  FileUp,
  Lightbulb,
  MessageSquarePlus,
  Paperclip,
  ShieldAlert,
  Star,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import ProgressTracker from '../components/ProgressTracker';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { adminApi, complaintApi, officerApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [remarkText, setRemarkText] = useState('');
  const [remarkSaving, setRemarkSaving] = useState(false);

  // Officer/Admin action state
  const [newStatus, setNewStatus] = useState('');
  const [statusRemark, setStatusRemark] = useState('');
  const [resolutionDetails, setResolutionDetails] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [requestInfo, setRequestInfo] = useState(false);
  const [officers, setOfficers] = useState([]);
  const [assignOfficerId, setAssignOfficerId] = useState('');
  const [escalateTo, setEscalateTo] = useState('Department Head / Senior Nodal Officer');
  const [escalateReason, setEscalateReason] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  // Citizen Feedback state
  const [rating, setRating] = useState(5);
  const [issueResolved, setIssueResolved] = useState(true);
  const [reopenRequested, setReopenRequested] = useState(false);
  const [feedbackComments, setFeedbackComments] = useState('');
  const [feedbackSaving, setFeedbackSaving] = useState(false);

  async function loadDetail() {
    setLoading(true);
    setError('');
    try {
      const res = await complaintApi.getDetail(id);
      setDetail(res.data);
      setNewStatus(res.data.status);
      setResolutionDetails(res.data.resolutionDetails || '');
      if (res.data.assignedOfficerId) {
        setAssignOfficerId(String(res.data.assignedOfficerId));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load complaint details.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
    if (user?.role === 'ADMIN') {
      adminApi.getOfficers().then((res) => setOfficers(res.data || [])).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?.role]);

  async function handleDownload(att) {
    try {
      const res = await complaintApi.downloadAttachment(att.id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', att.originalFilename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download attachment.');
    }
  }

  async function handleAddRemark(e) {
    e.preventDefault();
    if (!remarkText.trim()) return;
    setRemarkSaving(true);
    try {
      const res = await complaintApi.addRemark(id, remarkText.trim());
      setDetail(res.data);
      setRemarkText('');
      setActionMsg('Remark added successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add remark.');
    } finally {
      setRemarkSaving(false);
    }
  }

  async function handleStatusUpdate(e) {
    e.preventDefault();
    setActionMsg('');
    setError('');
    try {
      let res;
      if (user.role === 'OFFICER') {
        const fd = new FormData();
        fd.append('status', newStatus);
        if (statusRemark) fd.append('remarks', statusRemark);
        if (resolutionDetails) fd.append('resolutionDetails', resolutionDetails);
        fd.append('requestAdditionalInfo', String(requestInfo));
        if (proofFile) fd.append('proofFile', proofFile);
        res = await officerApi.updateStatusWithProof(id, fd);
      } else {
        res = await adminApi.updateStatus(id, {
          status: newStatus,
          remarks: statusRemark,
          resolutionDetails,
          requestAdditionalInfo: requestInfo,
        });
      }
      setDetail(res.data);
      setStatusRemark('');
      setProofFile(null);
      setRequestInfo(false);
      setActionMsg('Complaint status updated and citizen notified.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  }

  async function handleAssignOfficer(e) {
    e.preventDefault();
    if (!assignOfficerId) return;
    setActionMsg('');
    setError('');
    try {
      const res = await adminApi.assignComplaint(id, {
        officerId: Number(assignOfficerId),
        remarks: statusRemark || undefined,
      });
      setDetail(res.data);
      setStatusRemark('');
      setActionMsg('Officer assignment updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign officer.');
    }
  }

  async function handleEscalate(e) {
    e.preventDefault();
    if (!escalateTo.trim() || !escalateReason.trim()) return;
    setActionMsg('');
    setError('');
    try {
      const res = await adminApi.escalateComplaint(id, {
        escalatedTo: escalateTo.trim(),
        reason: escalateReason.trim(),
      });
      setDetail(res.data);
      setEscalateReason('');
      setActionMsg('Complaint escalated to higher authority and notifications sent.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to escalate complaint.');
    }
  }

  async function handleFeedbackSubmit(e) {
    e.preventDefault();
    setFeedbackSaving(true);
    setActionMsg('');
    setError('');
    try {
      const res = await complaintApi.submitFeedback(id, {
        rating,
        issueResolved,
        reopenRequested: !issueResolved || reopenRequested,
        comments: feedbackComments.trim(),
      });
      setDetail(res.data);
      setFeedbackComments('');
      setActionMsg(
        !issueResolved || reopenRequested
          ? 'Thank you for your feedback. Your complaint has been reopened for further review.'
          : 'Thank you for your feedback and rating!'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit feedback.');
    } finally {
      setFeedbackSaving(false);
    }
  }

  return (
    <DashboardLayout
      title={detail ? `Complaint ${detail.complaintCode}` : 'Complaint Details'}
      subtitle="Full grievance record, timeline, and attachments"
    >
      <div className="space-y-6">
        <button type="button" onClick={() => navigate(-1)} className="btn-outline text-sm">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {error && (
          <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}
        {actionMsg && (
          <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">{actionMsg}</div>
        )}

        {loading ? (
          <div className="portal-card p-6 text-sm text-gray-500">Loading complaint details...</div>
        ) : detail ? (
          <>
            {/* Overdue / Escalation Alerts */}
            {(detail.overdue || detail.escalated) && (
              <div className="space-y-2">
                {detail.overdue && (
                  <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-800 text-sm flex items-center gap-2.5">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <span>
                      <strong>Overdue Notice:</strong> Expected resolution deadline ({detail.expectedResolutionDate}) has passed.
                    </span>
                  </div>
                )}
                {detail.escalated && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2.5">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <span>
                      <strong>Escalated (Level {detail.escalationLevel}):</strong> Directed to{' '}
                      {detail.escalatedTo} — {detail.escalationReason}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Summary Header */}
            <div className="portal-card p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                <div>
                  <div className="text-xs font-semibold text-[#1E3A8A] uppercase">{detail.complaintCode}</div>
                  <h2 className="text-xl font-bold text-[#1F2937] mt-1">{detail.title}</h2>
                  <div className="text-xs text-gray-500 mt-1">
                    Submitted on {new Date(detail.createdAt).toLocaleString()} • Location: {detail.location}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <PriorityBadge priority={detail.priority} />
                  <StatusBadge status={detail.status} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-blue-100">
                  <div className="text-xs text-gray-500">Department</div>
                  <div className="font-semibold mt-0.5">{detail.departmentName}</div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-blue-100">
                  <div className="text-xs text-gray-500">Assigned Officer</div>
                  <div className="font-semibold mt-0.5">
                    {detail.assignedOfficerName || 'Pending Assignment'}
                  </div>
                  {detail.assignmentType && (
                    <div className="text-[11px] text-[#1E3A8A] mt-0.5">
                      Mode: {detail.assignmentType.replace('_', ' ')}
                      {detail.assignedAt ? ` • ${new Date(detail.assignedAt).toLocaleDateString()}` : ''}
                    </div>
                  )}
                </div>
                <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-blue-100">
                  <div className="text-xs text-gray-500">Expected Resolution Deadline</div>
                  <div className="font-semibold mt-0.5">{detail.expectedResolutionDate || 'TBD'}</div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold mb-1.5">Description</h3>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{detail.description}</p>
              </div>

              {(detail.aiSummary || detail.aiReason || detail.aiKeywords) && (
                <div className="p-4 rounded-lg bg-gray-50 border border-[#E5E7EB] text-xs space-y-1.5">
                  <div className="font-semibold text-[#1E3A8A]">
                    AI Department Recommendation & Explanation ({detail.aiClassificationMode})
                  </div>
                  {detail.aiSummary && <div className="text-gray-700"><strong>Summary:</strong> {detail.aiSummary}</div>}
                  {detail.aiKeywords && <div className="text-gray-700"><strong>Detected Keywords:</strong> {detail.aiKeywords}</div>}
                  {detail.aiReason && <div className="text-gray-700"><strong>Selection Reason:</strong> {detail.aiReason}</div>}
                  {detail.aiConfidence !== null && detail.aiConfidence !== undefined && (
                    <div className="text-gray-700"><strong>Model Confidence:</strong> {detail.aiConfidence}%</div>
                  )}
                </div>
              )}

              {detail.resolutionDetails && (
                <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-sm">
                  <div className="font-semibold text-green-800">Resolution Details</div>
                  <p className="text-green-900 mt-1">{detail.resolutionDetails}</p>
                </div>
              )}

              {/* Citizen Info for Officer/Admin */}
              {user?.role !== 'CITIZEN' && (
                <div className="p-4 rounded-lg bg-gray-50 border border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-gray-500">Citizen Name:</span>{' '}
                    <span className="font-semibold">{detail.citizenName}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Email:</span>{' '}
                    <span className="font-semibold">{detail.citizenEmail}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Mobile:</span>{' '}
                    <span className="font-semibold">{detail.citizenMobile}</span>
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-bold mb-3">Progress Tracker</h3>
                <ProgressTracker currentStatus={detail.status} statusHistory={detail.statusHistory} />
              </div>
            </div>

            {/* Officer Resolution Recommendations */}
            {(user?.role === 'OFFICER' || user?.role === 'ADMIN') && detail.resolutionRecommendations?.length > 0 && (
              <div className="portal-card p-5 space-y-2.5 bg-[#EFF6FF] border-blue-200">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1E3A8A]">
                  <Lightbulb className="w-4 h-4" />
                  <span>Suggested Resolution Actions (Recommendations Only — Officer Review Required)</span>
                </div>
                <ul className="list-disc pl-5 text-xs text-[#1F2937] space-y-1">
                  {detail.resolutionRecommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Officer / Admin Action Panel */}
            {(user?.role === 'OFFICER' || user?.role === 'ADMIN') && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {user.role === 'ADMIN' && (
                  <div className="space-y-6">
                    <form onSubmit={handleAssignOfficer} className="portal-card p-5 space-y-4">
                      <h3 className="text-base font-bold">
                        {detail.assignedOfficerId ? 'Override / Reassign Officer' : 'Assign to Department Officer'}
                      </h3>
                      <select
                        value={assignOfficerId}
                        onChange={(e) => setAssignOfficerId(e.target.value)}
                        required
                        className="input-field text-sm"
                      >
                        <option value="">-- Select Department Officer --</option>
                        {officers
                          .filter((o) => o.active)
                          .map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.fullName} — {o.departmentName} ({o.employeeCode})
                            </option>
                          ))}
                      </select>
                      <button type="submit" className="btn-primary text-sm">
                        {detail.assignedOfficerId ? 'Override Assignment' : 'Assign Complaint'}
                      </button>
                    </form>

                    {detail.status !== 'RESOLVED' && detail.status !== 'REJECTED' && (
                      <form onSubmit={handleEscalate} className="portal-card p-5 space-y-3">
                        <h3 className="text-base font-bold text-red-700 flex items-center gap-2">
                          <ShieldAlert className="w-4 h-4" />
                          <span>Escalate to Higher Authority</span>
                        </h3>
                        <input
                          type="text"
                          required
                          value={escalateTo}
                          onChange={(e) => setEscalateTo(e.target.value)}
                          placeholder="Higher Authority Title / Office"
                          className="input-field text-sm"
                        />
                        <textarea
                          rows={2}
                          required
                          value={escalateReason}
                          onChange={(e) => setEscalateReason(e.target.value)}
                          placeholder="Reason for escalation (e.g., SLA deadline exceeded)..."
                          className="input-field text-sm"
                        />
                        <button type="submit" className="btn-outline border-red-300 text-red-700 hover:bg-red-50 text-sm">
                          Escalate Complaint
                        </button>
                      </form>
                    )}
                  </div>
                )}

                <form onSubmit={handleStatusUpdate} className="portal-card p-5 space-y-4">
                  <h3 className="text-base font-bold">Update Status & Resolution</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      className="input-field text-sm"
                    >
                      <option value="SUBMITTED">Submitted</option>
                      <option value="UNDER_REVIEW">Under Review</option>
                      <option value="ASSIGNED">Assigned</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                    <label className="flex items-center gap-2 text-xs text-gray-700">
                      <input
                        type="checkbox"
                        checked={requestInfo}
                        onChange={(e) => setRequestInfo(e.target.checked)}
                      />
                      <span>Notify citizen: Additional info required</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={statusRemark}
                    onChange={(e) => setStatusRemark(e.target.value)}
                    placeholder="Official progress remark..."
                    className="input-field text-sm"
                  />
                  {newStatus === 'RESOLVED' && (
                    <textarea
                      rows={2}
                      value={resolutionDetails}
                      onChange={(e) => setResolutionDetails(e.target.value)}
                      placeholder="Actual resolution details..."
                      className="input-field text-sm"
                    />
                  )}
                  {user.role === 'OFFICER' && (
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                        Upload Resolution Proof (Optional — JPG, PNG, PDF)
                      </label>
                      <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#E5E7EB] bg-[#F9FAFB] text-xs text-gray-600 cursor-pointer hover:border-[#1E3A8A]">
                        <FileUp className="w-4 h-4 text-[#1E3A8A]" />
                        <span className="truncate">{proofFile ? proofFile.name : 'Choose resolution proof file'}</span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                          onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>
                  )}
                  <button type="submit" className="btn-primary text-sm">
                    Save Status Update
                  </button>
                </form>
              </div>
            )}

            {/* Citizen Feedback & Reopen Section */}
            {user?.role === 'CITIZEN' && detail.status === 'RESOLVED' && (
              <form onSubmit={handleFeedbackSubmit} className="portal-card p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <h3 className="text-base font-bold">Citizen Feedback & Resolution Confirmation</h3>
                </div>
                <p className="text-xs text-gray-600">
                  Please rate the service and let us know whether your issue was actually resolved.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium mr-2">Service Rating:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 ${
                        rating >= star
                          ? 'bg-[#EFF6FF] border-[#1E3A8A] text-[#1E3A8A]'
                          : 'bg-white border-[#E5E7EB] text-gray-500'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${rating >= star ? 'fill-[#1E3A8A]' : ''}`} />
                      <span>{star}</span>
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-5 text-sm">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="issueResolved"
                      checked={issueResolved}
                      onChange={() => {
                        setIssueResolved(true);
                        setReopenRequested(false);
                      }}
                    />
                    <span>Yes, the issue was resolved</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="issueResolved"
                      checked={!issueResolved}
                      onChange={() => {
                        setIssueResolved(false);
                        setReopenRequested(true);
                      }}
                    />
                    <span className="text-red-700 font-medium">No, issue persists (Reopen complaint)</span>
                  </label>
                </div>

                <textarea
                  rows={2}
                  value={feedbackComments}
                  onChange={(e) => setFeedbackComments(e.target.value)}
                  placeholder="Share written feedback about the resolution..."
                  className="input-field text-sm"
                />

                <button type="submit" disabled={feedbackSaving} className="btn-primary text-sm">
                  {feedbackSaving ? 'Submitting...' : !issueResolved ? 'Submit Feedback & Reopen Complaint' : 'Submit Feedback'}
                </button>
              </form>
            )}

            {/* Submitted Feedback Display */}
            {detail.feedbacks?.length > 0 && (
              <div className="portal-card p-5 space-y-3">
                <h3 className="text-base font-bold">Citizen Feedback History</h3>
                <div className="space-y-2">
                  {detail.feedbacks.map((fb) => (
                    <div key={fb.id} className="p-3 rounded-lg bg-[#EFF6FF] border border-blue-100 text-xs space-y-1">
                      <div className="flex justify-between font-semibold text-[#1E3A8A]">
                        <span>Rating: {fb.rating} / 5 Stars • Resolved Confirmed: {fb.issueResolved ? 'Yes' : 'No (Reopen Requested)'}</span>
                        <span className="text-gray-500 font-normal">{new Date(fb.createdAt).toLocaleString()}</span>
                      </div>
                      {fb.comments && <p className="text-sm text-[#1F2937]">{fb.comments}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Escalation History */}
            {detail.escalations?.length > 0 && (
              <div className="portal-card p-5 space-y-3">
                <h3 className="text-base font-bold text-red-700">Escalation History</h3>
                <div className="space-y-2">
                  {detail.escalations.map((esc) => (
                    <div key={esc.id} className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs space-y-1">
                      <div className="flex justify-between font-semibold text-red-800">
                        <span>Level {esc.escalationLevel} → {esc.escalatedTo}</span>
                        <span>{new Date(esc.escalatedAt).toLocaleString()}</span>
                      </div>
                      <div className="text-red-900">Reason: {esc.reason} (By {esc.escalatedByName})</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Attachments & Remarks */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="portal-card p-5 space-y-3">
                <h3 className="text-base font-bold flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-[#1E3A8A]" />
                  <span>Attachments & Resolution Proof</span>
                </h3>
                {detail.attachments.length === 0 ? (
                  <p className="text-sm text-gray-500">No documents or images attached.</p>
                ) : (
                  <div className="space-y-2">
                    {detail.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-[#E5E7EB] text-sm"
                      >
                        <div className="truncate pr-3">
                          <div className="font-medium truncate">{att.originalFilename}</div>
                          <div className="text-xs text-gray-500">
                            {att.attachmentType === 'RESOLUTION_PROOF' ? 'Officer Resolution Proof' : 'Citizen Evidence'} •{' '}
                            {(att.fileSize / 1024).toFixed(1)} KB
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownload(att)}
                          className="btn-outline text-xs py-1.5 px-3 shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="portal-card p-5 space-y-4">
                <h3 className="text-base font-bold flex items-center gap-2">
                  <MessageSquarePlus className="w-4 h-4 text-[#1E3A8A]" />
                  <span>Remarks & Communication</span>
                </h3>

                <div className="space-y-2.5 max-h-60 overflow-y-auto">
                  {detail.remarks.length === 0 ? (
                    <p className="text-sm text-gray-500">No remarks recorded yet.</p>
                  ) : (
                    detail.remarks.map((r) => (
                      <div key={r.id} className="p-3 rounded-lg bg-[#EFF6FF] border border-blue-100 text-xs">
                        <div className="flex justify-between font-semibold text-[#1E3A8A]">
                          <span>{r.authorName} ({r.authorRole})</span>
                          <span className="text-gray-500 font-normal">
                            {new Date(r.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[#1F2937] mt-1 text-sm">{r.remarkText}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddRemark} className="flex gap-2">
                  <input
                    type="text"
                    value={remarkText}
                    onChange={(e) => setRemarkText(e.target.value)}
                    placeholder="Add a comment or reply..."
                    className="input-field text-sm py-2"
                  />
                  <button type="submit" disabled={remarkSaving || !remarkText.trim()} className="btn-primary text-sm shrink-0">
                    Post
                  </button>
                </form>
              </div>
            </div>

            {/* Complete Complaint Audit History */}
            <div className="portal-card p-5 space-y-3">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#1E3A8A]" />
                <span>Complete Complaint Audit History</span>
              </h3>
              {detail.auditLogs?.length === 0 ? (
                <p className="text-sm text-gray-500">No audit entries recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#E5E7EB]">
                  {detail.auditLogs.map((log) => (
                    <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1E3A8A] font-semibold mr-2">
                          {log.eventType.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[#1F2937]">{log.details}</span>
                      </div>
                      <div className="text-gray-500 shrink-0">
                        {log.actorName} ({log.actorRole}) • {new Date(log.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
