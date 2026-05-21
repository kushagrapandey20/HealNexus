import React, { useEffect, useState } from 'react';
import {
  FileText, Upload, Trash2, Download, Search, Filter,
  AlertCircle, X, Plus
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { MedicalRecord, RecordType } from '../../types';

const RECORD_TYPES: RecordType[] = ['general', 'lab_result', 'prescription', 'imaging', 'vaccination', 'surgery', 'consultation'];

const TYPE_COLORS: Record<string, string> = {
  general: 'bg-gray-100 text-gray-700 border-gray-200',
  lab_result: 'bg-blue-100 text-blue-700 border-blue-200',
  prescription: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  imaging: 'bg-amber-100 text-amber-700 border-amber-200',
  vaccination: 'bg-sky-100 text-sky-700 border-sky-200',
  surgery: 'bg-red-100 text-red-700 border-red-200',
  consultation: 'bg-teal-100 text-teal-700 border-teal-200',
};

function formatBytes(bytes: number) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface UploadForm {
  title: string;
  description: string;
  record_type: RecordType;
  file: File | null;
}

export default function RecordsPage() {
  const { user, profile } = useAuth();
  const isDoctor = profile?.role === 'doctor';

  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [form, setForm] = useState<UploadForm>({
    title: '',
    description: '',
    record_type: 'general',
    file: null,
  });

  async function fetchRecords() {
    if (!user) return;
    const { data } = await supabase
      .from('medical_records')
      .select('*')
      .order('created_at', { ascending: false });
    setRecords(data ?? []);
    setLoading(false);
  }

  useEffect(() => { fetchRecords(); }, [user]);

  const filtered = records.filter(r => {
    const matchSearch = r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.description?.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'all' || r.record_type === filterType;
    return matchSearch && matchType;
  });

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title) { setUploadError('Title is required.'); return; }
    setUploading(true);
    setUploadError('');

    let file_url = '';
    let file_name = '';
    let file_size = 0;

    if (form.file) {
      const ext = form.file.name.split('.').pop();
      const path = `${user!.id}/${Date.now()}.${ext}`;
      const { error: storageError } = await supabase.storage
        .from('medical-records')
        .upload(path, form.file);

      if (storageError) {
        setUploadError(storageError.message);
        setUploading(false);
        return;
      }

      const { data: urlData } = supabase.storage.from('medical-records').getPublicUrl(path);
      file_url = urlData.publicUrl;
      file_name = form.file.name;
      file_size = form.file.size;
    }

    const { error } = await supabase.from('medical_records').insert({
      patient_id: user!.id,
      title: form.title,
      description: form.description,
      record_type: form.record_type,
      file_url,
      file_name,
      file_size,
    });

    if (error) {
      setUploadError(error.message);
    } else {
      setShowModal(false);
      setForm({ title: '', description: '', record_type: 'general', file: null });
      await fetchRecords();
    }
    setUploading(false);
  }

  async function handleDelete(rec: MedicalRecord) {
    setDeleteId(rec.id);
    if (rec.file_name) {
      const path = `${user!.id}/${rec.file_name}`;
      await supabase.storage.from('medical-records').remove([path]);
    }
    await supabase.from('medical_records').delete().eq('id', rec.id);
    setDeleteId(null);
    await fetchRecords();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-sky-300 border-t-sky-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Medical Records</h1>
          <p className="text-gray-500 mt-1">
            {isDoctor ? "Your connected patients' medical history" : 'Your personal health records'}
          </p>
        </div>
        {!isDoctor && (
          <button
            onClick={() => { setShowModal(true); setUploadError(''); }}
            className="flex items-center gap-2 bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all"
          >
            <Plus className="w-4 h-4" />
            Upload Record
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search records..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="pl-9 pr-8 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 appearance-none bg-white"
          >
            <option value="all">All Types</option>
            {RECORD_TYPES.map(t => (
              <option key={t} value={t}>{t.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Records Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-700 mb-1">No records found</h3>
          <p className="text-sm text-gray-400">
            {records.length === 0
              ? isDoctor
                ? 'Connected patients have not uploaded any records yet.'
                : 'Upload your first medical record to get started.'
              : 'Try adjusting your search or filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(rec => (
            <div key={rec.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-sky-500" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{rec.title}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">{new Date(rec.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                  </div>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium border flex-shrink-0 ${TYPE_COLORS[rec.record_type]}`}>
                  {rec.record_type.replace('_', ' ')}
                </span>
              </div>

              {rec.description && (
                <p className="text-sm text-gray-600 mt-3 line-clamp-2">{rec.description}</p>
              )}

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50">
                <div className="text-xs text-gray-400">
                  {rec.file_name ? (
                    <span className="flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" />
                      {rec.file_name.length > 20 ? rec.file_name.slice(0, 20) + '...' : rec.file_name}
                      {rec.file_size ? ` (${formatBytes(rec.file_size)})` : ''}
                    </span>
                  ) : (
                    <span>No attachment</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {rec.file_url && (
                    <a
                      href={rec.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg text-sky-500 hover:bg-sky-50 transition-colors"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                  {!isDoctor && (
                    <button
                      onClick={() => handleDelete(rec)}
                      disabled={deleteId === rec.id}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors disabled:opacity-50"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-sky-500" />
                <h2 className="font-semibold text-gray-900">Upload Medical Record</h2>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleUpload} className="p-6 space-y-4">
              {uploadError && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {uploadError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
                  placeholder="e.g. Blood Test Results - Jan 2024"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Record Type *</label>
                <select
                  value={form.record_type}
                  onChange={e => setForm(p => ({ ...p, record_type: e.target.value as RecordType }))}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
                >
                  {RECORD_TYPES.map(t => (
                    <option key={t} value={t}>{t.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 resize-none"
                  placeholder="Optional notes about this record..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Attachment</label>
                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-sky-400 hover:bg-sky-50 transition-all">
                  <Upload className="w-5 h-5 text-gray-400 mb-1" />
                  <span className="text-sm text-gray-500">
                    {form.file ? form.file.name : 'Click to upload (PDF, JPG, PNG)'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    className="hidden"
                    onChange={e => setForm(p => ({ ...p, file: e.target.files?.[0] ?? null }))}
                  />
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex-1 bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-60"
                >
                  {uploading ? 'Uploading...' : 'Upload Record'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
