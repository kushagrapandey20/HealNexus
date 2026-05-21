import { useEffect, useState } from 'react';
import { Search, UserPlus, UserCheck, Clock, UserX, Stethoscope } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Profile, FollowRequest } from '../../types';

export default function FollowPage() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState<Profile[]>([]);
  const [myRequests, setMyRequests] = useState<FollowRequest[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  async function loadData() {
    if (!user) return;
    const [doctorsRes, requestsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('role', 'doctor'),
      supabase.from('follow_requests').select('*').eq('patient_id', user.id),
    ]);
    setDoctors(doctorsRes.data ?? []);
    setMyRequests(requestsRes.data ?? []);
    setLoading(false);
  }

  useEffect(() => { loadData(); }, [user]);

  function getRequestStatus(doctorId: string): FollowRequest | undefined {
    return myRequests.find(r => r.doctor_id === doctorId);
  }

  async function sendRequest(doctorId: string) {
    setActionId(doctorId);
    await supabase.from('follow_requests').insert({
      patient_id: user!.id,
      doctor_id: doctorId,
    });
    await loadData();
    setActionId(null);
  }

  async function cancelRequest(requestId: string) {
    setActionId(requestId);
    await supabase.from('follow_requests').delete().eq('id', requestId);
    await loadData();
    setActionId(null);
  }

  const filtered = doctors.filter(d => {
    const name = `${d.first_name} ${d.last_name} ${d.specialization}`.toLowerCase();
    return name.includes(search.toLowerCase());
  });

  const connected = filtered.filter(d => getRequestStatus(d.id)?.status === 'accepted');
  const pending = filtered.filter(d => getRequestStatus(d.id)?.status === 'pending');
  const available = filtered.filter(d => !getRequestStatus(d.id));
  const rejected = filtered.filter(d => getRequestStatus(d.id)?.status === 'rejected');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-sky-300 border-t-sky-600 rounded-full animate-spin" />
      </div>
    );
  }

  function DoctorCard({ doctor }: { doctor: Profile }) {
    const req = getRequestStatus(doctor.id);
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center text-white font-bold flex-shrink-0">
            {doctor.first_name?.[0]?.toUpperCase()}{doctor.last_name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900">Dr. {doctor.first_name} {doctor.last_name}</h3>
            {doctor.specialization && (
              <p className="text-sm text-teal-600 mt-0.5">{doctor.specialization}</p>
            )}
            {doctor.bio && (
              <p className="text-xs text-gray-400 mt-1 line-clamp-1">{doctor.bio}</p>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div>
            {req?.status === 'accepted' && (
              <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                <UserCheck className="w-3.5 h-3.5" /> Connected
              </span>
            )}
            {req?.status === 'pending' && (
              <span className="flex items-center gap-1.5 text-xs font-medium text-amber-600">
                <Clock className="w-3.5 h-3.5" /> Pending approval
              </span>
            )}
            {req?.status === 'rejected' && (
              <span className="flex items-center gap-1.5 text-xs font-medium text-red-500">
                <UserX className="w-3.5 h-3.5" /> Request declined
              </span>
            )}
          </div>
          <div>
            {!req && (
              <button
                onClick={() => sendRequest(doctor.id)}
                disabled={actionId === doctor.id}
                className="flex items-center gap-1.5 text-sm font-medium text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 rounded-lg transition-all disabled:opacity-50"
              >
                <UserPlus className="w-4 h-4" />
                {actionId === doctor.id ? 'Sending...' : 'Follow'}
              </button>
            )}
            {req?.status === 'pending' && (
              <button
                onClick={() => cancelRequest(req.id)}
                disabled={actionId === req.id}
                className="flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-red-600 bg-gray-50 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all disabled:opacity-50"
              >
                <UserX className="w-4 h-4" />
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Find Doctors</h1>
        <p className="text-gray-500 mt-1">Connect with healthcare professionals to share your records</p>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by name or specialization..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
        />
      </div>

      {doctors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
          <Stethoscope className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="font-semibold text-gray-700">No doctors available</p>
          <p className="text-sm text-gray-400 mt-1">Doctors will appear here once they register.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {connected.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-500" /> Connected ({connected.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {connected.map(d => <DoctorCard key={d.id} doctor={d} />)}
              </div>
            </section>
          )}
          {pending.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" /> Pending ({pending.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pending.map(d => <DoctorCard key={d.id} doctor={d} />)}
              </div>
            </section>
          )}
          {available.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-sky-500" /> Available Doctors ({available.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {available.map(d => <DoctorCard key={d.id} doctor={d} />)}
              </div>
            </section>
          )}
          {rejected.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
                <UserX className="w-4 h-4 text-red-400" /> Declined ({rejected.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rejected.map(d => <DoctorCard key={d.id} doctor={d} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
