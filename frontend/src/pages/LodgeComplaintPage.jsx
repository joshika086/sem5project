import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Info,
  Sparkles,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { aiApi, complaintApi, publicApi } from '../services/api';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx'];

export default function LodgeComplaintPage() {
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    departmentId: '',
    category: '',
    location: '',
    priority: 'MEDIUM',
  });
  const [file, setFile] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [duplicateCheck, setDuplicateCheck] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdComplaint, setCreatedComplaint] = useState(null);

  useEffect(() => {
    publicApi
      .getDepartments()
      .then((res) => {
        const list = res.data || [];
        setDepartments(list);
        if (list.length > 0) {
          setForm((prev) => ({ ...prev, departmentId: String(list[0].id) }));
        }
      })
      .catch(() => setError('Unable to load government departments.'));
  }, []);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleFileChange(e) {
    const selected = e.target.files?.[0];
    if (!selected) {
      setFile(null);
      return;
    }
    const ext = selected.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTS.includes(ext)) {
      setError('Unsupported file format. Please upload JPG, PNG, PDF, DOC, or DOCX.');
      e.target.value = '';
      return;
    }
    if (selected.size > MAX_FILE_BYTES) {
      setError('File size exceeds 5 MB limit.');
      e.target.value = '';
      return;
    }
    setError('');
    setFile(selected);
  }

  async function runAiAssistant() {
    if (form.description.trim().length < 10) {
      setError('Please enter at least 10 characters in the complaint description before running the assistant.');
      return;
    }
    setError('');
    setAiLoading(true);
    try {
      const res = await aiApi.classify(form.description.trim(), form.location.trim());
      setAiResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to classify complaint right now.');
    } finally {
      setAiLoading(false);
    }
  }

  function acceptAiSuggestions() {
    if (!aiResult) return;
    setForm((prev) => ({
      ...prev,
      title: prev.title.trim() ? prev.title : aiResult.suggestedTitle,
      departmentId: String(aiResult.departmentId),
      category: aiResult.category,
      priority: aiResult.priority,
    }));
  }

  async function handlePreSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || form.description.trim().length < 10 || !form.location.trim() || !form.departmentId) {
      setError('Please complete Complaint Title, Description (min 10 chars), Department, and Location.');
      return;
    }

    setSubmitting(true);
    try {
      const dupRes = await aiApi.checkDuplicates({
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        departmentId: Number(form.departmentId),
      });
      setDuplicateCheck(dupRes.data);
      setConfirmOpen(true);
    } catch {
      setDuplicateCheck({ duplicateFound: false, matches: [] });
      setConfirmOpen(true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmedSubmit() {
    setSubmitting(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('description', form.description.trim());
      fd.append('departmentId', form.departmentId);
      fd.append('category', form.category.trim() || 'General Public Grievance');
      fd.append('location', form.location.trim());
      fd.append('priority', form.priority);
      if (aiResult) {
        fd.append('aiSuggestedDepartment', aiResult.departmentName);
        fd.append('aiSummary', aiResult.summary);
        if (aiResult.detectedKeywords?.length) {
          fd.append('aiKeywords', aiResult.detectedKeywords.join(', '));
        }
        if (aiResult.selectionReason) {
          fd.append('aiReason', aiResult.selectionReason);
        }
        if (aiResult.confidenceScore !== null && aiResult.confidenceScore !== undefined) {
          fd.append('aiConfidence', String(aiResult.confidenceScore));
        }
        fd.append('aiClassificationMode', aiResult.mode);
      }
      if (file) {
        fd.append('file', file);
      }
      const res = await complaintApi.submit(fd);
      setCreatedComplaint(res.data);
      setConfirmOpen(false);
    } catch (err) {
      setConfirmOpen(false);
      setError(err.response?.data?.message || 'Failed to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  }

  const selectedDeptName =
    departments.find((d) => String(d.id) === String(form.departmentId))?.name || 'Selected Department';

  if (createdComplaint) {
    return (
      <DashboardLayout title="Complaint Submitted" subtitle="Your grievance has been officially registered">
        <div className="max-w-2xl mx-auto portal-card p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-green-50 border border-green-200 text-green-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-[#1F2937]">Complaint Registered Successfully</h2>
            <p className="text-sm text-gray-600 mt-1">
              Save your unique Complaint ID below to track progress anytime.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#EFF6FF] border border-blue-200">
            <div className="text-xs uppercase text-[#1E3A8A] font-semibold">Your Unique Complaint ID</div>
            <div className="text-3xl font-bold text-[#1E3A8A] mt-1 tracking-wide">
              {createdComplaint.complaintCode}
            </div>
          </div>
          <div className="text-sm text-gray-600 space-y-1">
            <div>Department: <span className="font-semibold text-[#1F2937]">{createdComplaint.departmentName}</span></div>
            <div>Expected Resolution Date: <span className="font-semibold text-[#1F2937]">{createdComplaint.expectedResolutionDate}</span></div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to={`/complaints/${createdComplaint.id}`} className="btn-primary text-sm">
              View Complaint Details
            </Link>
            <Link to={`/track?id=${createdComplaint.complaintCode}`} className="btn-secondary text-sm">
              Open Public Tracker
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Lodge a Complaint"
      subtitle="Describe your issue and let our assistant recommend the right department"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Complaint Form */}
        <form onSubmit={handlePreSubmit} className="lg:col-span-8 portal-card p-6 space-y-5">
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-semibold">Complaint Description *</label>
              <button
                type="button"
                onClick={runAiAssistant}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#EFF6FF] text-[#1E3A8A] border border-blue-200 hover:bg-blue-100"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{aiLoading ? 'Analyzing...' : 'Analyze with AI Assistant'}</span>
              </button>
            </div>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Example: There is no drinking water supply in our street for the last three days."
              className="input-field"
            />
            <p className="text-xs text-gray-500 mt-1">
              Tip: Write your problem in simple words, then click "Analyze with AI Assistant" to auto-fill suggestions.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">Complaint Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="Short summary title for your complaint"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5">Department *</label>
              <select
                required
                value={form.departmentId}
                onChange={(e) => updateField('departmentId', e.target.value)}
                className="input-field"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5">Complaint Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                placeholder="e.g., Water Supply Issue, Road Damage"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5">Location *</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="Street, area, ward, or landmark"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5">Urgency / Priority</label>
              <select
                value={form.priority}
                onChange={(e) => updateField('priority', e.target.value)}
                className="input-field"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">
              Upload Image or Document (Optional, max 5 MB)
            </label>
            <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-dashed border-[#E5E7EB] bg-[#F9FAFB] cursor-pointer hover:border-[#1E3A8A]">
              <div className="flex items-center gap-2.5 text-sm text-gray-600 truncate">
                <FileUp className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                <span className="truncate">
                  {file ? `${file.name} (${(file.size / 1024).toFixed(1)} KB)` : 'Choose JPG, PNG, PDF, DOC, or DOCX'}
                </span>
              </div>
              <input type="file" onChange={handleFileChange} className="hidden" accept=".jpg,.jpeg,.png,.pdf,.doc,.docx" />
            </label>
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" disabled={submitting} className="btn-primary px-6">
              {submitting ? 'Checking Details...' : 'Review & Submit Complaint'}
            </button>
          </div>
        </form>

        {/* AI Assistant Suggestions Panel */}
        <div className="lg:col-span-4 space-y-4">
          <div className="portal-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#1E3A8A]" />
              <h3 className="text-base font-bold text-[#1F2937]">AI Complaint Assistant</h3>
            </div>

            {!aiResult ? (
              <div className="p-4 rounded-lg bg-[#EFF6FF] border border-blue-100 text-xs text-[#1F2937] space-y-2">
                <p>
                  Enter your complaint description and click <strong>"Analyze with AI Assistant"</strong>.
                </p>
                <p className="text-gray-600">
                  We will suggest the appropriate department, category, urgency level, title, and short summary. You can accept or modify any field before submitting.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="p-2.5 rounded-lg bg-[#EFF6FF] border border-blue-200 text-xs text-[#1E3A8A] flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiResult.modeLabel}</span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-lg bg-gray-50 border border-[#E5E7EB]">
                    <div className="text-gray-500">Recommended Department</div>
                    <div className="font-bold text-[#1E3A8A] text-sm mt-0.5">{aiResult.departmentName}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-3 rounded-lg bg-gray-50 border border-[#E5E7EB]">
                      <div className="text-gray-500">Category</div>
                      <div className="font-semibold mt-0.5">{aiResult.category}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-gray-50 border border-[#E5E7EB]">
                      <div className="text-gray-500">Urgency</div>
                      <div className="font-semibold mt-0.5">{aiResult.priority}</div>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 border border-[#E5E7EB]">
                    <div className="text-gray-500">Suggested Title</div>
                    <div className="font-semibold mt-0.5">{aiResult.suggestedTitle}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 border border-[#E5E7EB]">
                    <div className="text-gray-500">Summary</div>
                    <div className="text-gray-700 mt-0.5">{aiResult.summary}</div>
                  </div>
                  {aiResult.detectedKeywords && aiResult.detectedKeywords.length > 0 && (
                    <div className="p-3 rounded-lg bg-gray-50 border border-[#E5E7EB]">
                      <div className="text-gray-500 mb-1.5">Keywords Detected</div>
                      <div className="flex flex-wrap gap-1.5">
                        {aiResult.detectedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1E3A8A] border border-blue-200 font-medium"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {aiResult.selectionReason && (
                    <div className="p-3 rounded-lg bg-gray-50 border border-[#E5E7EB]">
                      <div className="text-gray-500">Reason for Department Selection</div>
                      <div className="text-gray-700 mt-0.5">{aiResult.selectionReason}</div>
                    </div>
                  )}
                  {aiResult.confidenceScore !== null && aiResult.confidenceScore !== undefined && (
                    <div className="p-3 rounded-lg bg-gray-50 border border-[#E5E7EB]">
                      <div className="text-gray-500">Model Confidence Score</div>
                      <div className="font-semibold text-[#1E3A8A] mt-0.5">{aiResult.confidenceScore}%</div>
                    </div>
                  )}
                </div>

                <button type="button" onClick={acceptAiSuggestions} className="btn-primary w-full text-sm">
                  Accept & Apply Suggestions
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation + Duplicate Check Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/35 flex items-center justify-center p-4">
          <div className="portal-card w-full max-w-lg p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F2937]">Confirm Complaint Submission</h2>

            {duplicateCheck?.duplicateFound && (
              <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 space-y-2">
                <div className="flex items-center gap-2 text-orange-800 font-semibold text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Possible Duplicate Complaint Detected</span>
                </div>
                <p className="text-xs text-orange-800">{duplicateCheck.message}</p>
                <div className="space-y-1.5">
                  {duplicateCheck.matches.map((m, i) => (
                    <div key={i} className="p-2.5 rounded-lg bg-white border border-orange-200 text-xs">
                      <div className="font-semibold text-[#1F2937]">
                        {m.complaintCode ? `${m.complaintCode} — ` : ''}
                        {m.title}
                      </div>
                      <div className="text-gray-600 mt-0.5">
                        {m.departmentName} • {m.location} • Status: {m.status}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs font-medium text-orange-900">
                  Do you still want to continue submitting this complaint?
                </p>
              </div>
            )}

            <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] text-sm space-y-1.5">
              <div><span className="text-gray-500">Title:</span> <span className="font-semibold">{form.title}</span></div>
              <div><span className="text-gray-500">Department:</span> <span className="font-semibold">{selectedDeptName}</span></div>
              <div><span className="text-gray-500">Category:</span> <span>{form.category || 'General Public Grievance'}</span></div>
              <div><span className="text-gray-500">Priority:</span> <span className="font-semibold">{form.priority}</span></div>
              <div><span className="text-gray-500">Location:</span> <span>{form.location}</span></div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={submitting}
                className="btn-outline text-sm"
              >
                Go Back & Edit
              </button>
              <button
                type="button"
                onClick={handleConfirmedSubmit}
                disabled={submitting}
                className="btn-primary text-sm"
              >
                {submitting ? 'Submitting...' : duplicateCheck?.duplicateFound ? 'Continue & Submit Anyway' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
