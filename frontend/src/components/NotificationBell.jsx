import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { notificationApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function NotificationBell() {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const fetchCount = () => {
      notificationApi
        .getUnreadCount()
        .then((res) => {
          if (active) setUnread(res.data.unreadCount || 0);
        })
        .catch(() => {});
    };
    fetchCount();
    const timer = setInterval(fetchCount, 20000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user]);

  const targetPath =
    user?.role === 'ADMIN'
      ? '/admin/notifications'
      : user?.role === 'OFFICER'
      ? '/officer/notifications'
      : '/citizen/notifications';

  return (
    <Link
      to={targetPath}
      aria-label="Notifications"
      className="relative p-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#EFF6FF] text-[#1F2937] transition-colors"
    >
      <Bell className="w-5 h-5 text-[#1E3A8A]" />
      {unread > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-semibold flex items-center justify-center">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  );
}
