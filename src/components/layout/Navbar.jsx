import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  Search,
  User,
} from 'lucide-react';
import NotificationPanel from '../ui/NotificationPanel';
import StatusBadge from '../ui/StatusBadge';
import { EASE_OUT } from '../motion/MotionPrimitives';

const SEGMENT_LABELS = {
  donor: 'Donor',
  receiver: 'Receiver',
  volunteer: 'Volunteer',
  admin: 'Admin',
  add: 'Add Donation',
  edit: 'Edit Donation',
  donations: 'Donations',
  requests: 'Requests',
  history: 'History',
  profile: 'Profile',
  explore: 'Explore Food',
  food: 'Food Details',
  tracking: 'Pickup Tracking',
  tasks: 'Available Tasks',
  assignments: 'My Assignments',
  pickups: 'Pickup Details',
  users: 'Users',
  volunteers: 'Volunteers',
  reports: 'Reports & Analytics',
  complaints: 'Complaints',
};

export default function Navbar({ profile, role, onOpenMobile, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const segments = location.pathname.split('/').filter(Boolean);
  const breadcrumbs = segments.map((seg, idx) => {
    const label =
      SEGMENT_LABELS[seg] || (seg.length > 16 ? `${seg.slice(0, 8)}...` : seg);
    const to = `/${segments.slice(0, idx + 1).join('/')}`;
    return { label, to, isLast: idx === segments.length - 1 };
  });

  const handleQuickSearch = (e) => {
    e.preventDefault();
    if (!quickQuery.trim()) return;
    if (role === 'receiver') {
      navigate('/receiver/explore');
    } else if (role === 'donor') {
      navigate('/donor/donations');
    } else if (role === 'volunteer') {
      navigate('/volunteer/tasks');
    } else if (role === 'admin') {
      navigate('/admin/donations');
    }
    setQuickQuery('');
  };

  const profilePath =
    role === 'donor'
      ? '/donor/profile'
      : role === 'receiver'
      ? '/receiver/profile'
      : null;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E4EAE5] bg-white/95 px-4 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden rounded-xl p-2 text-[#182B22] hover:bg-[#E8F5EC]"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs min-w-0">
          <Link to="/" className="font-medium text-[#718078] hover:text-[#16865B]">
            FoodLoop
          </Link>
          {breadcrumbs.map((bc) => (
            <span key={bc.to} className="flex items-center gap-1.5 min-w-0">
              <ChevronRight className="h-3.5 w-3.5 text-[#718078]/60 shrink-0" />
              {bc.isLast ? (
                <span className="truncate font-semibold text-[#182B22]">{bc.label}</span>
              ) : (
                <Link
                  to={bc.to}
                  className="truncate font-medium text-[#718078] hover:text-[#16865B]"
                >
                  {bc.label}
                </Link>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Compact Quick Jump Search */}
        <form onSubmit={handleQuickSearch} className="hidden md:block relative w-52">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#718078]" />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Quick jump..."
            className="w-full rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] py-1.5 pl-8 pr-3 text-xs text-[#182B22] focus:border-[#16865B] focus:bg-white focus:outline-none"
          />
        </form>

        <NotificationPanel />

        {/* Profile Dropdown */}
        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((p) => !p)}
            className="flex items-center gap-2.5 rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] px-2.5 py-1.5 hover:bg-[#E8F5EC]/55 transition-colors cursor-pointer"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#16865B] text-xs font-bold text-white">
              {(profile?.full_name || 'U').slice(0, 1).toUpperCase()}
            </div>
            <div className="hidden sm:block text-left">
              <p className="max-w-[120px] truncate text-xs font-bold text-[#182B22] leading-tight">
                {profile?.full_name || 'User'}
              </p>
              <p className="text-[10px] font-medium capitalize text-[#718078] leading-tight">
                {role}
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-[#718078]" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
                className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#E4EAE5] bg-white shadow-xl z-50 overflow-hidden"
              >
                <div className="border-b border-[#E4EAE5] bg-[#F7F9F6] px-4 py-3 space-y-1.5">
                  <p className="truncate text-xs font-bold text-[#182B22]">
                    {profile?.organization_name || profile?.full_name}
                  </p>
                  <p className="truncate text-[11px] text-[#718078]">{profile?.email}</p>
                  <StatusBadge status={profile?.verification_status || 'pending'} />
                </div>

                <div className="p-1.5 space-y-0.5">
                  {profilePath && (
                    <Link
                      to={profilePath}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#182B22] hover:bg-[#E8F5EC]/60"
                    >
                      <User className="h-3.5 w-3.5 text-[#16865B]" />
                      Profile Settings
                    </Link>
                  )}
                  <Link
                    to="/explore"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#182B22] hover:bg-[#E8F5EC]/60"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[#16865B]" />
                    Public Marketplace
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
