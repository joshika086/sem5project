import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { notificationApi } from '../services/api';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadNotifications() {
    setLoading(true);
    try {
      const res = await notificationApi.getAll();
      setNotifications(res.data || []);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  async function handleMarkRead(id) {
    await notificationApi.markAsRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  async function handleMarkAllRead() {
    await notificationApi.markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  return (
    <DashboardLayout title="Notifications" subtitle="Status updates, assignments, and official alerts">
      <div className="portal-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-[#1F2937]">
            <Bell className="w-4 h-4 text-[#1E3A8A]" />
            <span>Your Notifications</span>
          </div>
          {notifications.some((n) => !n.read) && (
            <button type="button" onClick={handleMarkAllRead} className="btn-secondary text-xs py-1.5 px-3">
              <CheckCheck className="w-4 h-4" />
              <span>Mark All as Read</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-6 text-sm text-gray-500">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">You have no notifications yet.</div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  n.read ? 'bg-white' : 'bg-[#EFF6FF]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[#1F2937]">{n.title}</span>
                    {!n.read && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#1E3A8A] text-white">
                        Unread
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{n.description}</p>
                  <div className="text-xs text-gray-500">{new Date(n.createdAt).toLocaleString()}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {n.complaintId && (
                    <Link to={`/complaints/${n.complaintId}`} className="btn-outline text-xs py-1.5 px-3">
                      View Complaint
                    </Link>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n.id)}
                      className="btn-secondary text-xs py-1.5 px-3"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
