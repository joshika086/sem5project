import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import { publicApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

const FAQS = [
  {
    q: 'How do I register a grievance?',
    a: 'Click "Register" to create a free citizen account, then open "Lodge a Complaint". Type your issue, review the suggested department, attach any supporting photo or document, and submit.',
  },
  {
    q: 'What if I do not know which government department handles my issue?',
    a: 'Our AI-Powered Complaint Assistant reads your description and automatically recommends the right department, category, and priority level. You can accept or change it before submitting.',
  },
  {
    q: 'Can I track my complaint without logging in?',
    a: 'Yes. Use the "Track Complaint" page and enter your unique Complaint ID (for example, GRV20260001) to view the 5-step progress tracker and latest official remarks.',
  },
  {
    q: 'Is my personal information visible on public tracking?',
    a: 'No. Public tracking only displays the complaint status, department, assigned officer, expected resolution date, and official remarks. Personal details and attachments remain private.',
  },
  {
    q: 'How will I know when an officer starts working on my complaint?',
    a: 'You receive instant in-app notifications whenever your complaint is submitted, assigned to an officer, moved to In Progress, requires additional information, or is resolved.',
  },
];

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    publicApi
      .getDepartments()
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

  const lodgePath = isAuthenticated && user?.role === 'CITIZEN' ? '/citizen/lodge' : '/login';

  return (
    <div className="min-h-screen bg-white text-[#1F2937] flex flex-col">
      <PublicNavbar />

      {/* Hero Section */}
      <section id="home" className="bg-[#EFF6FF] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-blue-200 text-[#1E3A8A] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Citizen-First Digital Public Service</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-[#1E3A8A] leading-tight">
              Your Voice Matters. We Are Here to Help.
            </h1>

            <p className="text-base sm:text-lg text-[#1F2937] leading-relaxed max-w-2xl">
              An intelligent platform that makes registering complaints, connecting with the right departments and tracking resolutions easier than ever.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link to={lodgePath} className="btn-primary text-base px-6 py-3">
                <span>Lodge a Complaint</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/track" className="btn-outline text-base px-6 py-3 bg-white">
                <Search className="w-4 h-4 text-[#1E3A8A]" />
                <span>Track Complaint</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="portal-card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#1E3A8A]">Quick 3-Step Citizen Promise</h2>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-[#EFF6FF]">
                  <FileText className="w-5 h-5 text-[#1E3A8A] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold">Simple Filing in Minutes</div>
                    <p className="text-xs text-gray-600">Describe your issue in plain language—our assistant suggests the department and category.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-[#EFF6FF]">
                  <Clock className="w-5 h-5 text-[#1E3A8A] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold">Real-Time 5-Step Tracking</div>
                    <p className="text-xs text-gray-600">Track progress from submission to resolution using your unique Complaint ID.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-[#EFF6FF]">
                  <Bell className="w-5 h-5 text-[#1E3A8A] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold">Transparent Updates</div>
                    <p className="text-xs text-gray-600">Receive timestamped officer remarks and instant status notifications.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Us & Project Information */}
      <section id="about" className="py-16 border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div className="space-y-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#1E3A8A]">About Us & Project Overview</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Built for Every Citizen, Simple for Everyone
              </h2>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                The Citizen Grievance Portal connects residents directly with municipal and civic departments through a single, unified system. Citizens no longer need to guess which office handles water, electricity, sanitation, roads, health, or education complaints.
              </p>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Every grievance receives a unique tracking ID, a priority-based resolution deadline, automatic workload-balanced officer assignment, and a complete timestamped audit trail from submission to feedback.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="portal-card p-5">
                <div className="text-2xl font-bold text-[#1E3A8A]">9+</div>
                <div className="text-sm font-medium mt-1">Government Departments</div>
                <p className="text-xs text-gray-500 mt-1">Integrated under one portal</p>
              </div>
              <div className="portal-card p-5">
                <div className="text-2xl font-bold text-[#1E3A8A]">24/7</div>
                <div className="text-sm font-medium mt-1">Online Lodging</div>
                <p className="text-xs text-gray-500 mt-1">Register and track anytime</p>
              </div>
              <div className="portal-card p-5">
                <div className="text-2xl font-bold text-[#1E3A8A]">AI-Guided</div>
                <div className="text-sm font-medium mt-1">Explainable Routing</div>
                <p className="text-xs text-gray-500 mt-1">Detected keywords & clear selection reason</p>
              </div>
              <div className="portal-card p-5">
                <div className="text-2xl font-bold text-[#1E3A8A]">100%</div>
                <div className="text-sm font-medium mt-1">Privacy Protected</div>
                <p className="text-xs text-gray-500 mt-1">Role-based access control</p>
              </div>
            </div>
          </div>

          {/* Project Information & Help Guide */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="portal-card p-5 space-y-2">
              <h3 className="text-sm font-bold text-[#1E3A8A]">Problem Statement</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Ordinary citizens often struggle to identify which government department handles a specific civic problem, leading to misrouted applications, slow manual paper queues, and lack of visibility into complaint status.
              </p>
            </div>
            <div className="portal-card p-5 space-y-2">
              <h3 className="text-sm font-bold text-[#1E3A8A]">Project Objectives</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Provide a single white-based accessible portal to lodge complaints in plain language, automatically identify the right department with clear explanations, balance officer workloads, enforce SLA deadlines, and capture citizen feedback.
              </p>
            </div>
            <div className="portal-card p-5 space-y-2">
              <h3 className="text-sm font-bold text-[#1E3A8A]">Existing vs Proposed System</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Existing systems rely on separate department desks, manual forwarding, and no duplicate checks. Our proposed system unifies 9 departments with AI-assisted routing, duplicate alerts, auto-assignment, escalation, and live tracking.
              </p>
            </div>
            <div className="portal-card p-5 space-y-2">
              <h3 className="text-sm font-bold text-[#1E3A8A]">How the AI Component Works</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                The assistant analyzes complaint text to predict the department, category, urgency, title, and summary, showing detected keywords and reasoning. When no external LLM key is configured, it runs in transparent Rule-Based Fallback Mode.
              </p>
            </div>
            <div className="portal-card p-5 space-y-2">
              <h3 className="text-sm font-bold text-[#1E3A8A]">System Workflow & Roles</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                <strong>Citizens</strong> lodge, track, and rate resolutions. <strong>Department Officers</strong> receive auto-assigned complaints, review suggested actions, upload proof, and resolve issues. <strong>Administrators</strong> monitor analytics, override assignments, and escalate overdue cases.
              </p>
            </div>
            <div className="portal-card p-5 space-y-2">
              <h3 className="text-sm font-bold text-[#1E3A8A]">Key Application Benefits</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Reduces wrong-department delays, prevents duplicate reports, provides full timestamped audit trails, detects SLA breaches early, and empowers citizens to reopen unresolved grievances.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 bg-[#F9FAFB] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1E3A8A]">How It Works</span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">From Complaint to Resolution in 4 Clear Steps</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Describe Your Issue', desc: 'Sign in and enter your complaint in everyday language with location and optional evidence.' },
              { step: '02', title: 'AI Department Match', desc: 'Our assistant recommends the right department, category, and priority for your confirmation.' },
              { step: '03', title: 'Officer Assignment', desc: 'The grievance receives a unique ID (e.g., GRV20260001) and is routed to a department officer.' },
              { step: '04', title: 'Track Until Resolved', desc: 'Follow live status milestones, read official remarks, and receive instant notifications.' },
            ].map((item) => (
              <div key={item.step} className="portal-card p-6">
                <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#1E3A8A] font-bold flex items-center justify-center mb-4">
                  {item.step}
                </div>
                <h3 className="text-base font-bold mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Available Departments */}
      <section id="departments" className="py-16 border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1E3A8A]">Departments</span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">Available Government Departments</h2>
            <p className="text-sm text-gray-600 mt-2">
              Submit grievances directly to the concerned department or let our AI assistant route it for you.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {departments.map((dept) => (
              <div key={dept.id} className="portal-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#1E3A8A] flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <h3 className="text-base font-bold text-[#1F2937]">{dept.name}</h3>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">{dept.description}</p>
                </div>
                <div className="pt-3 border-t border-[#E5E7EB] text-xs text-gray-500 flex flex-wrap justify-between gap-2">
                  <span>Helpline: {dept.contactPhone || '1800-110-100'}</span>
                  <span className="text-[#1E3A8A] font-medium">Target SLA: {dept.slaDays} days</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 bg-[#EFF6FF] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1E3A8A]">Why Use This Portal</span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">Key Benefits for Citizens & Departments</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: 'Zero Technical Complexity',
                desc: 'Clean forms, plain-language labels, and step-by-step guidance designed for everyday citizens.',
              },
              {
                title: 'Duplicate Complaint Alerts',
                desc: 'Automatically warns if a similar grievance already exists in your area before you submit.',
              },
              {
                title: 'End-to-End Accountability',
                desc: 'Timestamped audit trail for every status change, officer assignment, and resolution remark.',
              },
            ].map((b) => (
              <div key={b.title} className="portal-card p-6 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-bold mb-1">{b.title}</h3>
                  <p className="text-sm text-gray-600">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 border-b border-[#E5E7EB]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1E3A8A]">FAQ</span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="portal-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-gray-600 border-t border-[#E5E7EB] pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact Information */}
      <section className="py-14 bg-[#F9FAFB] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold">Contact Information</h2>
            <p className="text-sm text-gray-600 mt-1">Need assistance with the portal? Reach our citizen help desk.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="portal-card p-5 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#1E3A8A] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-gray-500">Toll-Free Helpline</div>
                <div className="text-sm font-semibold">1800-110-9999</div>
              </div>
            </div>
            <div className="portal-card p-5 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#1E3A8A] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-gray-500">Support Email</div>
                <div className="text-sm font-semibold">helpdesk@grievance.gov.in</div>
              </div>
            </div>
            <div className="portal-card p-5 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#1E3A8A] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-gray-500">Central Secretariat</div>
                <div className="text-sm font-semibold">Civic Service Center, Block A</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-600">
          <div className="flex items-center gap-2 font-semibold text-[#1E3A8A]">
            <ShieldCheck className="w-4 h-4" />
            <span>Citizen Grievance Portal</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/track" className="hover:text-[#1E3A8A]">Track Complaint</Link>
            <Link to="/login" className="hover:text-[#1E3A8A]">Citizen Login</Link>
            <Link to="/login?portal=OFFICER" className="hover:text-[#1E3A8A]">Officer Portal</Link>
            <Link to="/login?portal=ADMIN" className="hover:text-[#1E3A8A]">Admin Portal</Link>
          </div>
          <div className="text-xs text-gray-500">© {new Date().getFullYear()} Citizen Grievance Redressal Portal</div>
        </div>
      </footer>
    </div>
  );
}
