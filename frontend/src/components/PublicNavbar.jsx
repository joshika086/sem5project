import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

export default function PublicNavbar() {
  const { isAuthenticated, user, getDashboardPath } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E5E7EB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#1E3A8A] text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm sm:text-base font-bold text-[#1E3A8A] leading-tight">
              Citizen Grievance Portal
            </div>
            <div className="text-[11px] text-gray-500 hidden sm:block">
              AI-Based Multi-Department Redressal
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#1F2937]">
          <a href="/#home" className="hover:text-[#1E3A8A]">Home</a>
          <a href="/#about" className="hover:text-[#1E3A8A]">About Us</a>
          <a href="/#how-it-works" className="hover:text-[#1E3A8A]">How It Works</a>
          <a href="/#departments" className="hover:text-[#1E3A8A]">Departments</a>
          <Link to="/track" className="hover:text-[#1E3A8A]">Track Complaint</Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <NotificationBell />
              <Link to={getDashboardPath(user?.role)} className="btn-primary text-sm py-2 px-4">
                Go to Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-outline text-sm py-2 px-4">
                Login
              </Link>
              <Link to="/register" className="btn-primary text-sm py-2 px-4">
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 rounded-lg border border-[#E5E7EB] text-[#1F2937]"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5E7EB] bg-white px-4 py-4 space-y-3">
          <a href="/#home" onClick={() => setMobileOpen(false)} className="block text-sm font-medium py-1">Home</a>
          <a href="/#about" onClick={() => setMobileOpen(false)} className="block text-sm font-medium py-1">About Us</a>
          <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="block text-sm font-medium py-1">How It Works</a>
          <a href="/#departments" onClick={() => setMobileOpen(false)} className="block text-sm font-medium py-1">Departments</a>
          <Link to="/track" onClick={() => setMobileOpen(false)} className="block text-sm font-medium py-1">Track Complaint</Link>
          <div className="pt-2 border-t border-[#E5E7EB] flex gap-2">
            {isAuthenticated ? (
              <Link to={getDashboardPath(user?.role)} className="btn-primary text-sm w-full">
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-outline text-sm flex-1">Login</Link>
                <Link to="/register" className="btn-primary text-sm flex-1">Register</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
