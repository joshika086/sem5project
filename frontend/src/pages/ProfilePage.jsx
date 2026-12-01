import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Save, ShieldCheck } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';

export default function ProfilePage() {
  const { user, updateStoredUser, logout } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  async function handleProfileSave(e) {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      const res = await authApi.updateProfile({
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.trim(),
      });
      updateStoredUser(res.data);
      setProfileMsg('Profile information updated successfully.');
    } catch (err) {
      setProfileErr(err.response?.data?.message || 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwErr('New password and confirm password do not match.');
      return;
    }
    setSavingPw(true);
    try {
      const res = await authApi.changePassword(pwForm);
      setPwMsg(res.data.message);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwErr(err.response?.data?.message || 'Unable to update password.');
    } finally {
      setSavingPw(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <DashboardLayout title="My Profile" subtitle="Manage your account details and password">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleProfileSave} className="portal-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
            <h2 className="text-base font-bold">Profile Information</h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#1E3A8A]">
              <ShieldCheck className="w-3.5 h-3.5" />
              {user?.role}
            </span>
          </div>

          {profileMsg && <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">{profileMsg}</div>}
          {profileErr && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{profileErr}</div>}

          <div>
            <label className="block text-sm font-medium mb-1">Email Address</label>
            <input type="email" value={user?.email || ''} disabled className="input-field bg-gray-100 text-gray-500" />
          </div>

          {user?.departmentName && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Department</label>
                <input type="text" value={user.departmentName} disabled className="input-field bg-gray-100 text-gray-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Employee Code</label>
                <input type="text" value={user.employeeCode || ''} disabled className="input-field bg-gray-100 text-gray-500" />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Mobile Number</label>
            <input
              type="tel"
              required
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="pt-2 flex flex-wrap justify-between gap-3">
            <button type="button" onClick={handleLogout} className="btn-outline text-red-700 border-red-200 hover:bg-red-50 text-sm">
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
            <button type="submit" disabled={savingProfile} className="btn-primary text-sm">
              <Save className="w-4 h-4" />
              <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>

        <form onSubmit={handlePasswordChange} className="portal-card p-6 space-y-4">
          <div className="border-b border-[#E5E7EB] pb-3">
            <h2 className="text-base font-bold">Change Password</h2>
          </div>

          {pwMsg && <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">{pwMsg}</div>}
          {pwErr && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{pwErr}</div>}

          <div>
            <label className="block text-sm font-medium mb-1">Current Password</label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              className="input-field"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" disabled={savingPw} className="btn-primary text-sm">
              {savingPw ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
