import { useState } from 'react';
import { useAuth } from './context/AuthContext';
import AuthPage from './components/auth/AuthPage';
import Layout from './components/layout/Layout';
import PatientDashboard from './components/dashboard/PatientDashboard';
import DoctorDashboard from './components/dashboard/DoctorDashboard';
import ProfilePage from './components/profile/ProfilePage';
import RecordsPage from './components/records/RecordsPage';
import FollowPage from './components/follow/FollowPage';
import RequestsPage from './components/follow/RequestsPage';
import MessagesPage from './components/messages/MessagesPage';
import { Page } from './types';

function AppContent() {
  const { session, profile, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-50 to-teal-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-sky-300 border-t-sky-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm font-medium">Loading HealNexus...</p>
        </div>
      </div>
    );
  }

  if (!session || !profile) {
    return <AuthPage />;
  }

  const isDoctor = profile.role === 'doctor';

  function renderPage() {
    switch (currentPage) {
      case 'dashboard':
        return isDoctor
          ? <DoctorDashboard onNavigate={p => setCurrentPage(p as Page)} />
          : <PatientDashboard onNavigate={p => setCurrentPage(p as Page)} />;
      case 'profile':
        return <ProfilePage />;
      case 'records':
        return <RecordsPage />;
      case 'follow':
        return isDoctor ? <RequestsPage /> : <FollowPage />;
      case 'requests':
        return <RequestsPage />;
      case 'messages':
        return <MessagesPage />;
      default:
        return <PatientDashboard onNavigate={p => setCurrentPage(p as Page)} />;
    }
  }

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </Layout>
  );
}

export default function App() {
  return <AppContent />;
}
