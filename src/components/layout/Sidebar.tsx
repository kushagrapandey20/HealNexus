import {
  Heart,
  LayoutDashboard,
  User,
  FileText,
  Users,
  Inbox,
  MessageSquare,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Page } from '../../types';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

export default function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  const { profile, signOut } = useAuth();
  const isDoctor = profile?.role === 'doctor';

  const patientNav: { page: Page; label: string; icon: React.ReactNode }[] = [
    { page: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { page: 'profile', label: 'My Profile', icon: <User className="w-5 h-5" /> },
    { page: 'records', label: 'Medical Records', icon: <FileText className="w-5 h-5" /> },
    { page: 'follow', label: 'Find Doctors', icon: <Users className="w-5 h-5" /> },
    { page: 'messages', label: 'Messages', icon: <MessageSquare className="w-5 h-5" /> },
  ];

  const doctorNav: { page: Page; label: string; icon: React.ReactNode }[] = [
    { page: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { page: 'profile', label: 'My Profile', icon: <User className="w-5 h-5" /> },
    { page: 'requests', label: 'Follow Requests', icon: <Inbox className="w-5 h-5" /> },
    { page: 'messages', label: 'Messages', icon: <MessageSquare className="w-5 h-5" /> },
  ];

  const navItems = isDoctor ? doctorNav : patientNav;

  return (
    <aside className="w-64 flex-shrink-0 bg-white border-r border-gray-100 flex flex-col min-h-screen">
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-teal-500 flex items-center justify-center">
          <Heart className="w-5 h-5 text-white" fill="white" />
        </div>
        <div>
          <span className="font-bold text-gray-900 text-lg leading-none">HealNexus</span>
          <p className="text-xs text-gray-400 mt-0.5 capitalize">{profile?.role ?? ''} Portal</p>
        </div>
      </div>

      {/* User badge */}
      <div className="px-4 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2.5">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm ${
            isDoctor ? 'bg-teal-500' : 'bg-sky-500'
          }`}>
            {profile?.first_name?.[0]?.toUpperCase() ?? '?'}{profile?.last_name?.[0]?.toUpperCase() ?? ''}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">
              {isDoctor ? 'Dr. ' : ''}{profile?.first_name} {profile?.last_name}
            </p>
            <p className="text-xs text-gray-400 truncate capitalize">{profile?.role}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ page, label, icon }) => {
          const active = currentPage === page;
          return (
            <button
              key={page}
              onClick={() => onNavigate(page)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-sky-500 to-teal-500 text-white shadow-md shadow-sky-200'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              {icon}
              {label}
            </button>
          );
        })}
      </nav>

      {/* Sign out */}
      <div className="px-3 pb-6">
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-all"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
