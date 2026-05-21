import { useEffect, useState } from 'react';
import { Check, X, Users, Inbox, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { FollowRequest, Profile, MedicalRecord } from '../../types';

const TYPE_COLORS: Record<string, string> = {
  general: 'bg-gray-100 text-gray-700',
  lab_result: 'bg-blue-100 text-blue-700',
  prescription: 'bg-emerald-100 text-emerald-700',
  imaging: 'bg-amber-100 text-amber-700',
  vaccination: 'bg-sky-100 text-sky-700',
  surgery: 'bg-red-100 text-red-700',
  consultation: 'bg-teal-100 text-teal-700',
};

interface PatientRecordsProps {
  patientId: string;
}

function PatientRecords({ patientId }: PatientRecordsProps) {
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('medical_records').select('*').eq('patient_id', patientId)
      .order('created_at', { ascending: false })
      .then(({ data }) => { setRecords(data ?? []); setLoading(false); });
  }, [patientId]);

  if (loading) return <div className="text-sm text-gray-400 py-2 pl-2">Loading records...</div>;

  if (records.length === 0) {
    return (
      <div className="text-sm text-gray-400 py-3 pl-2 flex items-center gap-2">
        <FileText className="w-4 h-4" /> No medical records uploaded yet.
      </div>
    );
  }

  return (
    <div className="space-y-2 mt-2">
      {records.map(rec => (
        <div key={rec.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
          <FileText className="w-4 h-4 text-sky-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{rec.title}</p>
            {rec.description && <p className="text-xs text-gray-500 truncate">{rec.description}</p>}
            <p className="text-xs text-gray-400 mt-0.5">{new Date(rec.created_at).toLocaleDateString()}</p>
          </div>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${TYPE_COLORS[rec.record_type] ?? 'bg-gray-100 text-gray-600'}`}>
            {rec.record_type.replace('_', ' ')}
          </span>
          {rec.file_url && (
            <a
              href={rec.file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-sky-600 hover:underline flex-shrink-0"
            >
              View
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

export default function RequestsPage() {
  const { user } = useAuth();
  const [pendingReqs, setPendingReqs] = useState<(FollowRequest & { patient: Profile })[]>([]);
  const [connectedPatients, setConnectedPatients] = useState<(FollowRequest & { patient: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [expandedPatient, setExpandedPatient] = useState<string | null>(null);

  async function loadData() {
    if (!user) return;
    const { data } = await supabase
      .from('follow_requests')
      .select('*, patient:patient_id(*)')
      .eq('doctor_id', user.id)
      .order('created_at', { ascending: false });

    const all = (data ?? []) as (FollowRequest & { patient: Profile })[];
    setPendingReqs(all.filter(r => r.status === 'pending'));
    setConnectedPatients(all.filter(r => r.status === 'accepted'));
    setLoading(false);
  }

  useEffect(() => { loadData(); }, [user]);

  async function updateStatus(requestId: string, status: 'accepted' | 'rejected') {
    setActionId(requestId);
    await supabase.from('follow_requests').update({ status, updated_at: new Date().toISOString() }).eq('id', requestId);
    await loadData();
    setActionId(null);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-teal-300 border-t-teal-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Patient Management</h1>
        <p className="text-gray-500 mt-1">Manage follow requests and access patient records</p>
      </div>

      {/* Pending Requests */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Inbox className="w-5 h-5 text-amber-500" />
          <h2 className="font-semibold text-gray-900">Follow Requests</h2>
          {pendingReqs.length > 0 && (
            <span className="ml-auto text-xs font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
              {pendingReqs.length} pending
            </span>
          )}
        </div>

        {pendingReqs.length === 0 ? (
          <div className="text-center py-8">
            <Inbox className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-400">No pending follow requests</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingReqs.map(req => (
              <div key={req.id} className="flex items-center gap-4 p-4 rounded-xl border border-amber-100 bg-amber-50">
                <div className="w-10 h-10 rounded-full bg-sky-100 flex items-center justify-center text-sky-600 font-semibold flex-shrink-0">
                  {req.patient?.first_name?.[0]?.toUpperCase()}{req.patient?.last_name?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">{req.patient?.first_name} {req.patient?.last_name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{req.patient?.email} &bull; Requested {new Date(req.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => updateStatus(req.id, 'accepted')}
                    disabled={actionId === req.id}
                    className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg transition-all disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    Accept
                  </button>
                  <button
                    onClick={() => updateStatus(req.id, 'rejected')}
                    disabled={actionId === req.id}
                    className="flex items-center gap-1.5 text-sm font-medium text-red-500 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition-all disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Connected Patients + Their Records */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-teal-500" />
          <h2 className="font-semibold text-gray-900">Connected Patients</h2>
          <span className="ml-auto text-xs font-semibold bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full">
            {connectedPatients.length} connected
          </span>
        </div>

        {connectedPatients.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-400">No connected patients yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {connectedPatients.map(req => (
              <div key={req.id} className="border border-gray-100 rounded-xl overflow-hidden">
                <div
                  className="flex items-center gap-4 p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => setExpandedPatient(expandedPatient === req.patient?.id ? null : req.patient?.id)}
                >
                  <div className="w-10 h-10 rounded-full bg-sky-100 flex items-center justify-center text-sky-600 font-semibold flex-shrink-0">
                    {req.patient?.first_name?.[0]?.toUpperCase()}{req.patient?.last_name?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">{req.patient?.first_name} {req.patient?.last_name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {req.patient?.email}
                      {req.patient?.phone && ` \u00b7 ${req.patient.phone}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <FileText className="w-4 h-4" />
                    View Records
                    {expandedPatient === req.patient?.id
                      ? <ChevronUp className="w-4 h-4" />
                      : <ChevronDown className="w-4 h-4" />
                    }
                  </div>
                </div>

                {expandedPatient === req.patient?.id && req.patient && (
                  <div className="px-4 pb-4 border-t border-gray-50 pt-3">
                    <PatientRecords patientId={req.patient.id} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
