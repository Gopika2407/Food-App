import { NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Compass,
  FileWarning,
  History,
  LayoutDashboard,
  LogOut,
  Package,
  PlusCircle,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import Logo from '../ui/Logo';
import StatusBadge from '../ui/StatusBadge';
import { EASE_OUT } from '../motion/MotionPrimitives';

export const ROLE_MENUS = {
  donor: [
    { to: '/donor', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/donor/add', label: 'Add Donation', icon: PlusCircle },
    { to: '/donor/donations', label: 'My Donations', icon: Package },
    { to: '/donor/requests', label: 'Received Requests', icon: ClipboardList },
    { to: '/donor/history', label: 'Donation History', icon: History },
    { to: '/donor/profile', label: 'Profile', icon: User },
  ],
  receiver: [
    { to: '/receiver', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/receiver/explore', label: 'Explore Food', icon: Compass },
    { to: '/receiver/requests', label: 'My Requests', icon: ClipboardList },
    { to: '/receiver/tracking', label: 'Pickup Tracking', icon: Truck },
    { to: '/receiver/profile', label: 'Profile', icon: User },
  ],
  volunteer: [
    { to: '/volunteer', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/volunteer/tasks', label: 'Available Tasks', icon: Compass },
    { to: '/volunteer/assignments', label: 'My Assignments', icon: Truck },
    { to: '/volunteer/history', label: 'Volunteer History', icon: History },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'User Management', icon: Users },
    { to: '/admin/donations', label: 'Donation Management', icon: Package },
    { to: '/admin/requests', label: 'Request Management', icon: ClipboardList },
    { to: '/admin/volunteers', label: 'Volunteer Management', icon: Truck },
    { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
    { to: '/admin/complaints', label: 'Complaints', icon: FileWarning },
  ],
};

function SidebarLinks({ menuItems, collapsed, onNavigate }) {
  return (
    <div className="space-y-1">
      {menuItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                collapsed ? 'justify-center' : ''
              } ${
                isActive
                  ? 'text-[#105C40] bg-[#E8F5EC]'
                  : 'text-[#718078] hover:bg-[#F7F9F6] hover:text-[#182B22]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-indicator"
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#16865B]"
                  />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#16865B]' : ''
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </>
            )}
          </NavLink>
        );
      })}
    </div>
  );
}

export default function Sidebar({
  role,
  profile,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
}) {
  const menuItems = ROLE_MENUS[role] || [];

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 78 : 256 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        className="hidden lg:flex lg:flex-col lg:border-r lg:border-[#E4EAE5] lg:bg-white shrink-0 relative"
      >
        <div
          className={`flex h-16 items-center border-b border-[#E4EAE5] ${
            collapsed ? 'justify-center px-3' : 'justify-between px-5'
          }`}
        >
          <Logo to="/" size="sm" showWordmark={!collapsed} />
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 text-[#718078] hover:bg-[#E8F5EC] hover:text-[#105C40] cursor-pointer"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="mx-auto mt-3 rounded-lg p-1.5 text-[#718078] hover:bg-[#E8F5EC] hover:text-[#105C40] cursor-pointer"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        <div className="flex-1 overflow-y-auto px-3 py-4">
          {!collapsed && (
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-[#718078]">
              {role} Workspace
            </p>
          )}
          <SidebarLinks menuItems={menuItems} collapsed={collapsed} />
        </div>

        <div className="border-t border-[#E4EAE5] p-3 space-y-2.5">
          {!collapsed && (
            <div className="rounded-xl bg-[#F7F9F6] border border-[#E4EAE5] p-3">
              <p className="truncate text-xs font-bold text-[#182B22]">
                {profile?.organization_name || profile?.full_name || 'Account'}
              </p>
              <p className="truncate text-[11px] text-[#718078]">{profile?.email}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <StatusBadge status={profile?.verification_status || 'pending'} />
                <span className="text-[11px] font-semibold capitalize text-[#718078]">
                  {role}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className={`flex w-full items-center gap-2 rounded-xl border border-[#E4EAE5] px-3 py-2 text-xs font-semibold text-[#718078] hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer ${
              collapsed ? 'justify-center' : 'justify-center'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-[#182B22]/45 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: EASE_OUT }}
              className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl"
            >
              <div className="flex h-16 items-center justify-between px-5 border-b border-[#E4EAE5]">
                <Logo to="/" size="sm" />
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="rounded-lg p-1.5 text-[#718078] hover:bg-[#E8F5EC]"
                  aria-label="Close sidebar"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-4">
                <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-[#718078]">
                  {role} Workspace
                </p>
                <SidebarLinks
                  menuItems={menuItems}
                  collapsed={false}
                  onNavigate={onCloseMobile}
                />
              </div>
              <div className="border-t border-[#E4EAE5] p-4">
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E4EAE5] px-3 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
