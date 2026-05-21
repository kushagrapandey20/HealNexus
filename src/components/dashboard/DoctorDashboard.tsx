import { useEffect, useState } from 'react';
import { Users, MessageSquare, Inbox, FileText, Stethoscope, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { FollowRequest, Profile } from '../../types';

interface DoctorDashboardProps {
  onNavigate: (page: string) => void;
}

export default function DoctorDashboard({ onNavigate }: DoctorDashboardProps) {
  const { user, profile } = useAuth();
  const [patientCount, setPatientCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connectedPatients, setConnectedPatients] = useState<(FollowRequest & { patient: Profile })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    async function load() {
      const [patientsRes, pendingRes, unreadRes, patientsListRes] = await Promise.all([
        supabase.from('follow_requests').select('id', { count: 'exact', head: true }).eq('doctor_id', user!.id).eq('status', 'accepted'),
        supabase.from('follow_requests').select('id', { count: 'exact', head: true }).eq('doctor_id', user!.id).eq('status', 'pending'),
        supabase.from('messages').select('id', { count: 'exact', head: true }).eq('receiver_id', user!.id).eq('read', false),
        supabase.from('follow_requests').select('*, patient:patient_id(*)').eq('doctor_id', user!.id).eq('status', 'accepted').limit(5),
      ]);
      setPatientCount(patientsRes.count ?? 0);
      setPendingCount(pendingRes.count ?? 0);
      setUnreadCount(unreadRes.count ?? 0);
      setConnectedPatients(patientsListRes.data ?? []);
      setLoading(false);
    }
    load();
  }, [user]);

  const stats = [
    { label: 'Active Patients', value: patientCount, icon: <Users className="w-5 h-5" />, color: 'from-teal-400 to-teal-600', page: 'requests' },
    { label: 'Pending Requests', value: pendingCount, icon: <Inbox className="w-5 h-5" />, color: 'from-amber-400 to-amber-600', page: 'requests' },
    { label: 'Unread Messages', value: unreadCount, icon: <MessageSquare className="w-5 h-5" />, color: 'from-sky-400 to-sky-600', page: 'messages' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-teal-300 border-t-teal-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <Stethoscope className="w-6 h-6 text-teal-500" />
          <h1 className="text-2xl font-bold text-gray-900">
            Dr. {profile?.first_name} {profile?.last_name}
          </h1>
        </div>
        <p className="text-gray-500 ml-9">
          {profile?.specialization ? profile.specialization : 'Medical Professional'} &bull; Doctor Dashboard
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.map(stat => (
          <button
            key={stat.label}
            onClick={() => onNavigate(stat.page)}
            className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow text-left group"
          >
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center text-white mb-3 group-hover:scale-110 transition-transform`}>
              {stat.icon}
            </div>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-sm text-gray-500 mt-0.5">{stat.label}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Connected Patients */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-teal-500" />
              <h2 className="font-semibold text-gray-900">Connected Patients</h2>
            </div>
            <button
              onClick={() => onNavigate('requests')}
              className="text-sm text-teal-600 hover:text-teal-700 font-medium"
            >
              Manage
            </button>
          </div>
          {connectedPatients.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No connected patients yet</p>
              <p className="text-xs text-gray-400 mt-1">Accept follow requests to connect</p>
            </div>
          ) : (
            <div className="space-y-3">
              {connectedPatients.map(req => (
                <div key={req.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-sky-100 flex items-center justify-center text-sky-600 font-semibold text-sm flex-shrink-0">
                    {req.patient?.first_name?.[0]?.toUpperCase() ?? '?'}{req.patient?.last_name?.[0]?.toUpperCase() ?? ''}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {req.patient?.first_name} {req.patient?.last_name}
                    </p>
                    <p className="text-xs text-gray-400">Connected since {new Date(req.updated_at).toLocaleDateString()}</p>
                  </div>
                  <button
                    onClick={() => onNavigate('messages')}
                    className="text-gray-400 hover:text-teal-500 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Stethoscope className="w-5 h-5 text-teal-500" />
            <h2 className="font-semibold text-gray-900">Quick Actions</h2>
          </div>
          <div className="space-y-3">
            <button
              onClick={() => onNavigate('requests')}
              className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-dashed border-amber-200 hover:border-amber-400 hover:bg-amber-50 transition-all text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                <Inbox className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Review Follow Requests</p>
                <p className="text-xs text-gray-500">{pendingCount} pending request{pendingCount !== 1 ? 's' : ''}</p>
              </div>
            </button>
            <button
              onClick={() => onNavigate('messages')}
              className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-dashed border-sky-200 hover:border-sky-400 hover:bg-sky-50 transition-all text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-sky-100 flex items-center justify-center">
                <MessageSquare className="w-4 h-4 text-sky-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Message Patients</p>
                <p className="text-xs text-gray-500">{unreadCount} unread message{unreadCount !== 1 ? 's' : ''}</p>
              </div>
            </button>
            <button
              onClick={() => onNavigate('requests')}
              className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-dashed border-teal-200 hover:border-teal-400 hover:bg-teal-50 transition-all text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center">
                <FileText className="w-4 h-4 text-teal-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">View Patient Records</p>
                <p className="text-xs text-gray-500">Access connected patients' histories</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
