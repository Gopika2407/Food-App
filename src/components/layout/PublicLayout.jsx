import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Mail, MapPin, Menu, Phone, X } from 'lucide-react';
import Logo from '../ui/Logo';
import SupabaseNotice from '../ui/SupabaseNotice';
import { useAuth } from '../../context/AuthContext';
import { getDashboardHomeByRole } from '../auth/ProtectedRoute';
import { EASE_OUT } from '../motion/MotionPrimitives';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/explore', label: 'Explore Food' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export default function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, role } = useAuth();
  const currentYear = 2026;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F6] text-[#182B22]">
      <SupabaseNotice />

      <header className="sticky top-0 z-40 border-b border-[#E4EAE5] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />

          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-[#105C40] bg-[#E8F5EC]'
                      : 'text-[#718078] hover:bg-[#F7F9F6] hover:text-[#182B22]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                to={getDashboardHomeByRole(role)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16865B] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#105C40] transition-colors"
              >
                Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#182B22] hover:bg-[#E8F5EC]/70 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-[#16865B] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#105C40] transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden rounded-xl p-2 text-[#182B22] hover:bg-[#E8F5EC] transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="md:hidden overflow-hidden border-t border-[#E4EAE5] bg-white"
            >
              <div className="px-4 py-4 space-y-1.5">
                {NAV_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `block rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-[#E8F5EC] text-[#105C40]'
                          : 'text-[#718078] hover:bg-[#F7F9F6]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <div className="pt-3 mt-2 border-t border-[#E4EAE5] flex flex-col gap-2">
                  {isAuthenticated ? (
                    <Link
                      to={getDashboardHomeByRole(role)}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-[#16865B] px-4 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Go to Dashboard
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl border border-[#E4EAE5] px-4 py-2.5 text-center text-sm font-semibold text-[#182B22]"
                      >
                        Login
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl bg-[#16865B] px-4 py-2.5 text-center text-sm font-semibold text-white"
                      >
                        Get Started
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#E4EAE5] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-2 space-y-3.5">
              <Logo />
              <p className="max-w-md text-sm text-[#718078] leading-relaxed">
                FoodLoop connects restaurants, hotels, hostels, event organizers, and individuals
                with verified NGOs, shelters, and community volunteers so surplus food nourishes
                people instead of landfills.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#E8F5EC] px-3 py-1 text-xs font-semibold text-[#105C40]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16865B]" />
                Zero Overbooking &bull; QR Verified Pickups
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#182B22]">
                Explore
              </h4>
              <ul className="mt-3.5 space-y-2.5 text-sm text-[#718078]">
                <li>
                  <Link to="/explore" className="hover:text-[#16865B] transition-colors">
                    Explore Food
                  </Link>
                </li>
                <li>
                  <Link to="/how-it-works" className="hover:text-[#16865B] transition-colors">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#16865B] transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#16865B] transition-colors">
                    Join as Donor or Volunteer
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#182B22]">
                Contact
              </h4>
              <ul className="mt-3.5 space-y-2.5 text-sm text-[#718078]">
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#16865B]" />
                  <span>support@foodloop.org</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#16865B]" />
                  <span>+1 (800) 555-FOOD</span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#16865B]" />
                  <span>Community Food Hub, Green Ave</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#E4EAE5] pt-6 text-xs text-[#718078]">
            <p>&copy; {currentYear} FoodLoop Platform. Built for sustainable communities.</p>
            <div className="flex gap-5">
              <Link to="/contact" className="hover:text-[#16865B]">
                Support &amp; Safety
              </Link>
              <Link to="/login" className="hover:text-[#16865B]">
                Portal Login
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
