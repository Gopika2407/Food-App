import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import SupabaseNotice from '../ui/SupabaseNotice';
import { useAuth } from '../../context/AuthContext';

export default function DashboardLayout() {
  const { profile, role, isSuspended, signOut } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F7F9F6] text-[#182B22] flex flex-col">
      <SupabaseNotice />

      <div className="flex flex-1 min-w-0">
        <Sidebar
          role={role}
          profile={profile}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={handleLogout}
        />

        <div className="flex flex-1 flex-col min-w-0">
          <Navbar
            profile={profile}
            role={role}
            onOpenMobile={() => setMobileOpen(true)}
            onLogout={handleLogout}
          />

          {isSuspended && (
            <div className="border-b border-red-200 bg-red-50 px-4 py-3 text-red-900">
              <div className="mx-auto flex max-w-6xl items-center gap-2.5 text-sm">
                <ShieldAlert className="h-5 w-5 shrink-0 text-red-600" />
                <span>
                  Your account is currently suspended. Creating donations, requesting food, and
                  accepting pickups are disabled. Please contact support.
                </span>
              </div>
            </div>
          )}

          {!isSuspended && profile?.verification_status === 'pending' && role !== 'volunteer' && (
            <div className="border-b border-[#F2A65A]/40 bg-amber-50/90 px-4 py-2.5 text-amber-950">
              <div className="mx-auto flex max-w-6xl items-center gap-2 text-xs sm:text-sm">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#F2A65A]" />
                <span>
                  Account verification is <strong>Pending</strong>. An administrator will verify your
                  organization badge shortly.
                </span>
              </div>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-6xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
