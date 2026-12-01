import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  FilePlus2,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserCircle,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const MENU_BY_ROLE = {
  CITIZEN: [
    { label: 'Dashboard', to: '/citizen/dashboard', icon: LayoutDashboard },
    { label: 'Lodge a Complaint', to: '/citizen/lodge', icon: FilePlus2 },
    { label: 'My Complaints', to: '/citizen/complaints', icon: ClipboardList },
    { label: 'Track Complaint', to: '/track', icon: Search },
    { label: 'Notifications', to: '/citizen/notifications', icon: Bell },
    { label: 'Profile', to: '/citizen/profile', icon: UserCircle },
  ],
  OFFICER: [
    { label: 'Dashboard', to: '/officer/dashboard', icon: LayoutDashboard },
    { label: 'Assigned Complaints', to: '/officer/complaints', icon: FolderKanban },
    { label: 'Notifications', to: '/officer/notifications', icon: Bell },
    { label: 'Profile', to: '/officer/profile', icon: UserCircle },
  ],
  ADMIN: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'All Complaints', to: '/admin/complaints', icon: ClipboardList },
    { label: 'Assign Complaints', to: '/admin/complaints?status=SUBMITTED', icon: FolderKanban },
    { label: 'Departments', to: '/admin/departments', icon: Building2 },
    { label: 'Manage Officers', to: '/admin/officers', icon: UserCog },
    { label: 'User Management', to: '/admin/users', icon: Users },
    { label: 'Reports and Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Notifications', to: '/admin/notifications', icon: Bell },
  ],
};

export default function DashboardLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = MENU_BY_ROLE[user?.role] || MENU_BY_ROLE.CITIZEN;

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-gray-900/20 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#E5E7EB] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1E3A8A] text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#1E3A8A] leading-none">Grievance Portal</div>
              <div className="text-[11px] text-gray-500 mt-0.5">{user?.role} PORTAL</div>
            </div>
          </Link>
          <button
            type="button"
            className="lg:hidden p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.to === '/admin/complaints'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EFF6FF] text-[#1E3A8A] border border-blue-200'
                      : 'text-[#1F2937] hover:bg-gray-50'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E5E7EB] space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3.5 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            <Home className="w-4 h-4" />
            <span>Public Home</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#E5E7EB] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E5E7EB] text-[#1F2937]"
              aria-label="Open Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#1F2937] truncate">{title}</h1>
              {subtitle && <p className="text-xs text-gray-500 truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <NotificationBell />
            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-[#E5E7EB]">
              <div className="text-right">
                <div className="text-sm font-semibold text-[#1F2937] leading-tight">{user?.fullName}</div>
                <div className="text-[11px] text-[#1E3A8A] font-medium">
                  {user?.departmentName ? `${user.role} • ${user.departmentName}` : user?.role}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
