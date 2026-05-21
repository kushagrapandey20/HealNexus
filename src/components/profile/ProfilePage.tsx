import React, { useState } from 'react';
import { User, Mail, Phone, BookOpen, FileText, Save, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

export default function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    first_name: profile?.first_name ?? '',
    last_name: profile?.last_name ?? '',
    phone: profile?.phone ?? '',
    bio: profile?.bio ?? '',
    specialization: profile?.specialization ?? '',
  });

  function update(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function startEdit() {
    setForm({
      first_name: profile?.first_name ?? '',
      last_name: profile?.last_name ?? '',
      phone: profile?.phone ?? '',
      bio: profile?.bio ?? '',
      specialization: profile?.specialization ?? '',
    });
    setEditing(true);
    setSaved(false);
    setError('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    const { error: err } = await supabase
      .from('profiles')
      .update({ ...form, updated_at: new Date().toISOString() })
      .eq('id', profile!.id);

    if (err) {
      setError(err.message);
    } else {
      await refreshProfile();
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
    setSaving(false);
  }

  const isDoctor = profile?.role === 'doctor';

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <p className="text-gray-500 mt-1">Manage your personal information</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Avatar Card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col items-center text-center">
          <div className={`w-24 h-24 rounded-full flex items-center justify-center text-white font-bold text-3xl mb-4 ${
            isDoctor ? 'bg-gradient-to-br from-teal-400 to-teal-600' : 'bg-gradient-to-br from-sky-400 to-sky-600'
          }`}>
            {profile?.first_name?.[0]?.toUpperCase() ?? '?'}{profile?.last_name?.[0]?.toUpperCase() ?? ''}
          </div>
          <h2 className="text-lg font-bold text-gray-900">
            {isDoctor ? 'Dr. ' : ''}{profile?.first_name} {profile?.last_name}
          </h2>
          <span className={`mt-2 px-3 py-1 rounded-full text-xs font-semibold ${
            isDoctor ? 'bg-teal-100 text-teal-700' : 'bg-sky-100 text-sky-700'
          }`}>
            {isDoctor ? 'Doctor' : 'Patient'}
          </span>
          {isDoctor && profile?.specialization && (
            <p className="text-sm text-gray-500 mt-2">{profile.specialization}</p>
          )}
          <p className="text-xs text-gray-400 mt-3">
            Member since {profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : ''}
          </p>
        </div>

        {/* Info Form */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-semibold text-gray-900">Personal Information</h2>
            {!editing && (
              <button
                onClick={startEdit}
                className="flex items-center gap-1.5 text-sm text-sky-600 hover:text-sky-700 font-medium"
              >
                <FileText className="w-4 h-4" /> Edit Profile
              </button>
            )}
            {saved && (
              <div className="flex items-center gap-1.5 text-sm text-emerald-600 font-medium">
                <CheckCircle className="w-4 h-4" /> Saved!
              </div>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          {editing ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      required
                      value={form.first_name}
                      onChange={e => update('first_name', e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    value={form.last_name}
                    onChange={e => update('last_name', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    disabled
                    value={profile?.email ?? ''}
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-100 bg-gray-50 text-sm text-gray-400 cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={e => update('phone', e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                  />
                </div>
              </div>

              {isDoctor && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
                  <div className="relative">
                    <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={form.specialization}
                      onChange={e => update('specialization', e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={e => update('bio', e.target.value)}
                  placeholder="Tell us about yourself..."
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400 resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <dl className="space-y-4">
              {[
                { label: 'Full Name', value: `${isDoctor ? 'Dr. ' : ''}${profile?.first_name} ${profile?.last_name}`, icon: <User className="w-4 h-4" /> },
                { label: 'Email', value: profile?.email, icon: <Mail className="w-4 h-4" /> },
                { label: 'Phone', value: profile?.phone || 'Not provided', icon: <Phone className="w-4 h-4" /> },
                ...(isDoctor ? [{ label: 'Specialization', value: profile?.specialization || 'Not specified', icon: <BookOpen className="w-4 h-4" /> }] : []),
              ].map(field => (
                <div key={field.label} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50">
                  <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-400 flex-shrink-0 mt-0.5">
                    {field.icon}
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-400 uppercase tracking-wide">{field.label}</dt>
                    <dd className="text-sm font-medium text-gray-900 mt-0.5">{field.value}</dd>
                  </div>
                </div>
              ))}
              {profile?.bio && (
                <div className="p-3 rounded-xl bg-gray-50">
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Bio</p>
                  <p className="text-sm text-gray-700">{profile.bio}</p>
                </div>
              )}
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}
