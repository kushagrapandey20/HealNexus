import { useEffect, useState } from 'react';
import { FileText, Users, MessageSquare, Clock, TrendingUp, Activity } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { MedicalRecord, FollowRequest } from '../../types';

interface PatientDashboardProps {
  onNavigate: (page: string) => void;
}

const RECORD_TYPE_COLORS: Record<string, string> = {
  general: 'bg-gray-100 text-gray-700',
  lab_result: 'bg-blue-100 text-blue-700',
  prescription: 'bg-emerald-100 text-emerald-700',
  imaging: 'bg-amber-100 text-amber-700',
  vaccination: 'bg-sky-100 text-sky-700',
  surgery: 'bg-red-100 text-red-700',
  consultation: 'bg-teal-100 text-teal-700',
};

export default function PatientDashboard({ onNavigate }: PatientDashboardProps) {
  const { user, profile } = useAuth();
  const [recordCount, setRecordCount] = useState(0);
  const [connectionCount, setConnectionCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentRecords, setRecentRecords] = useState<MedicalRecord[]>([]);
  const [pendingFollows, setPendingFollows] = useState<FollowRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    async function load() {
      const [recordsRes, connectionsRes, unreadRes, recentRes, pendingRes] = await Promise.all([
        supabase.from('medical_records').select('id', { count: 'exact', head: true }).eq('patient_id', user!.id),
        supabase.from('follow_requests').select('id', { count: 'exact', head: true }).eq('patient_id', user!.id).eq('status', 'accepted'),
        supabase.from('messages').select('id', { count: 'exact', head: true }).eq('receiver_id', user!.id).eq('read', false),
        supabase.from('medical_records').select('*').eq('patient_id', user!.id).order('created_at', { ascending: false }).limit(5),
        supabase.from('follow_requests').select('*, doctor:doctor_id(*)').eq('patient_id', user!.id).eq('status', 'pending'),
      ]);
      setRecordCount(recordsRes.count ?? 0);
      setConnectionCount(connectionsRes.count ?? 0);
      setUnreadCount(unreadRes.count ?? 0);
      setRecentRecords(recentRes.data ?? []);
      setPendingFollows(pendingRes.data ?? []);
      setLoading(false);
    }
    load();
  }, [user]);

  const stats = [
    { label: 'Medical Records', value: recordCount, icon: <FileText className="w-5 h-5" />, color: 'from-sky-400 to-sky-600', page: 'records' },
    { label: 'Connected Doctors', value: connectionCount, icon: <Users className="w-5 h-5" />, color: 'from-teal-400 to-teal-600', page: 'follow' },
    { label: 'Unread Messages', value: unreadCount, icon: <MessageSquare className="w-5 h-5" />, color: 'from-emerald-400 to-emerald-600', page: 'messages' },
    { label: 'Pending Requests', value: pendingFollows.length, icon: <Clock className="w-5 h-5" />, color: 'from-amber-400 to-amber-600', page: 'follow' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-sky-300 border-t-sky-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {profile?.first_name}!
        </h1>
        <p className="text-gray-500 mt-1">Here's an overview of your health journey.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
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
        {/* Recent Records */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-sky-500" />
              <h2 className="font-semibold text-gray-900">Recent Records</h2>
            </div>
            <button
              onClick={() => onNavigate('records')}
              className="text-sm text-sky-600 hover:text-sky-700 font-medium"
            >
              View all
            </button>
          </div>
          {recentRecords.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No records yet</p>
              <button
                onClick={() => onNavigate('records')}
                className="mt-3 text-sm text-sky-600 font-medium hover:underline"
              >
                Upload your first record
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentRecords.map(rec => (
                <div key={rec.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{rec.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{new Date(rec.created_at).toLocaleDateString()}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${RECORD_TYPE_COLORS[rec.record_type] ?? 'bg-gray-100 text-gray-600'}`}>
                    {rec.record_type.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Health Tips / Quick Actions */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-teal-500" />
            <h2 className="font-semibold text-gray-900">Quick Actions</h2>
          </div>
          <div className="space-y-3">
            <button
              onClick={() => onNavigate('records')}
              className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-dashed border-sky-200 hover:border-sky-400 hover:bg-sky-50 transition-all text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-sky-100 flex items-center justify-center">
                <FileText className="w-4 h-4 text-sky-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Upload Medical Record</p>
                <p className="text-xs text-gray-500">Add lab results, prescriptions, etc.</p>
              </div>
            </button>
            <button
              onClick={() => onNavigate('follow')}
              className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-dashed border-teal-200 hover:border-teal-400 hover:bg-teal-50 transition-all text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center">
                <Users className="w-4 h-4 text-teal-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Find a Doctor</p>
                <p className="text-xs text-gray-500">Connect with healthcare professionals</p>
              </div>
            </button>
            <button
              onClick={() => onNavigate('messages')}
              className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-dashed border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50 transition-all text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Message Your Doctor</p>
                <p className="text-xs text-gray-500">Chat with connected providers</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
