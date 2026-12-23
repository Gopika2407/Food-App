import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  HeartHandshake,
  Leaf,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react';
import DonationCard from '../../components/ui/DonationCard';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import {
  EASE_OUT,
  FadeInSection,
  PageTransition,
  StaggerGrid,
  StaggerItem,
} from '../../components/motion/MotionPrimitives';
import { fetchAvailableDonations, fetchPlatformAnalytics } from '../../services/foodService';
import { estimateEnvironmentalImpact } from '../../lib/formatters';
import { useAuth } from '../../context/AuthContext';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1200&q=85';
const EDITORIAL_SAFETY_IMAGE =
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=80';
const EDITORIAL_COMMUNITY_IMAGE =
  'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1000&q=80';

const TESTIMONIALS = [
  {
    name: 'Elena Rostova',
    role: 'Operations Lead, GreenBite Bistro',
    quote:
      'Instead of discarding trays of untouched catering meals after conferences, we publish a listing in two minutes and nearby shelters reserve them right away.',
  },
  {
    name: 'Marcus Vance',
    role: 'Director, HopeHarbor Kitchen',
    quote:
      'FoodLoop gives our coordinators live visibility into pickup deadlines, allergen disclosures, and QR-verified handoffs without endless phone tag.',
  },
  {
    name: 'Priya Nair',
    role: 'Volunteer Fleet Coordinator',
    quote:
      'Volunteers pick up nearby routes on the map, see exact storage notes, and confirm every collection in seconds using the built-in QR verification.',
  },
];

const FAQS = [
  {
    q: 'Who can donate surplus food on FoodLoop?',
    a: 'Restaurants, hotels, university hostels, catering teams, bakeries, grocery stores, and verified individuals with fresh, hygienically stored surplus food can register as donors.',
  },
  {
    q: 'How does FoodLoop ensure food safety and prevent expired pickups?',
    a: 'Every donation requires preparation time, storage condition, allergen notes, and a strict safe pickup deadline. Our database automatically expires overdue listings and blocks requests past the deadline.',
  },
  {
    q: 'Can multiple NGOs accidentally reserve the same meals?',
    a: 'No. Reservations are processed through atomic PostgreSQL row locks so approved quantities are deducted safely and listings never overbook.',
  },
  {
    q: 'How does QR pickup verification work?',
    a: 'Once a donor approves a request, FoodLoop issues a single-use cryptographic QR token. When the volunteer or receiver collects the food, scanning or verifying the token records collection and prevents token reuse.',
  },
];

export default function LandingPage() {
  const { isAuthenticated, role } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [donations, stats] = await Promise.all([
          fetchAvailableDonations(),
          fetchPlatformAnalytics(),
        ]);
        if (!active) return;
        setFeatured((donations || []).slice(0, 3));
        setAnalytics(stats);
      } catch {
        // Keep clean initial state when Supabase is not configured yet
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const impact = estimateEnvironmentalImpact(analytics?.collected_quantity || 0);
  const donatePath =
    isAuthenticated && role === 'donor' ? '/donor/add' : '/register?role=donor';

  return (
    <PageTransition>
      {/* 1. Editorial Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E4EAE5] bg-white">
        {/* Subtle decorative organic shapes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#E8F5EC]/75 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-[#F2A65A]/15 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#16865B]/20 bg-[#E8F5EC] px-3.5 py-1.5 text-xs font-semibold text-[#105C40]">
                <Leaf className="h-3.5 w-3.5 text-[#16865B]" />
                Sustainable Food Rescue Platform
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-[#182B22] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                Good Food Deserves a Second Chance.
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-[#718078] leading-relaxed">
                Connect surplus food with people who need it. Share more, waste less, and build a
                better community.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to={donatePath}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#16865B] px-6 py-3.5 text-sm font-semibold text-white shadow-xs hover:bg-[#105C40] transition-colors"
                >
                  Donate Food
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E4EAE5] bg-white px-6 py-3.5 text-sm font-semibold text-[#182B22] hover:bg-[#E8F5EC]/60 hover:border-[#16865B]/30 transition-colors"
                >
                  Explore Donations
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-[#718078]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16865B]" />
                  Safe pickup deadlines
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16865B]" />
                  Atomic quantity reservations
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16865B]" />
                  QR handoff verification
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.08, ease: EASE_OUT }}
              className="lg:col-span-6 relative"
            >
              <div className="overflow-hidden rounded-3xl border border-[#E4EAE5] bg-[#E8F5EC] shadow-xl">
                <img
                  src={HERO_IMAGE}
                  alt="Volunteers preparing fresh surplus meals for community distribution"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>

              {/* Floating Live Donation Stat Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.24, ease: EASE_OUT }}
                className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:-left-5 foodloop-card p-4 flex items-center gap-3.5 max-w-xs"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#16865B]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#182B22]">
                    {Number(analytics?.collected_quantity ?? 0).toLocaleString()} Units Rescued
                  </p>
                  <p className="text-[11px] text-[#718078]">
                    {analytics?.completed_pickups ?? 0} QR-verified pickups completed
                  </p>
                </div>
              </motion.div>

              {/* Floating Accent Pill */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.3, ease: EASE_OUT }}
                className="hidden sm:flex absolute -top-4 right-5 items-center gap-2 rounded-full border border-[#E4EAE5] bg-white px-4 py-2 shadow-md"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[#F2A65A]" />
                <span className="text-xs font-semibold text-[#182B22]">
                  {analytics?.active_volunteers ?? 0} Active Volunteers
                </span>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Impact Strip */}
      <FadeInSection className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="foodloop-card p-6 sm:p-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4EAE5]">
          <div className="pt-2 sm:pt-0 sm:pr-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#718078]">
              Meals Shared
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#182B22]">
              {Number(analytics?.collected_quantity ?? 0).toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#718078]">Measured units collected via QR</p>
          </div>
          <div className="pt-4 sm:pt-0 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#718078]">
              Food Donors
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#16865B]">
              {analytics?.total_donors ?? 0}
            </p>
            <p className="mt-1 text-xs text-[#718078]">
              {analytics?.total_donations ?? 0} total donations posted
            </p>
          </div>
          <div className="pt-4 sm:pt-0 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#718078]">
              Active Volunteers
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#182B22]">
              {analytics?.active_volunteers ?? 0}
            </p>
            <p className="mt-1 text-xs text-[#718078]">
              {analytics?.completed_pickups ?? 0} deliveries fulfilled
            </p>
          </div>
          <div className="pt-4 sm:pt-0 sm:pl-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#105C40]">
              Food Waste Reduced
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#105C40]">
              {impact.estimatedKgRescued} kg
            </p>
            <p className="mt-1 text-xs text-[#718078]">
              Est. ~{impact.estimatedCo2SavedKg} kg CO₂e prevented
            </p>
          </div>
        </div>
      </FadeInSection>

      {/* 3. How FoodLoop Works */}
      <FadeInSection className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">
              Workflow
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
              How FoodLoop Works
            </h2>
            <p className="mt-2 text-sm text-[#718078]">
              Four structured steps from surplus listing to verified neighborhood delivery.
            </p>
          </div>
          <Link
            to="/how-it-works"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#16865B] hover:text-[#105C40]"
          >
            Read full workflow
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <StaggerGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Sparkles,
              step: '01',
              title: 'List Surplus Food',
              desc: 'Donors upload a photo, quantity, storage notes, allergens, and safe pickup deadline.',
            },
            {
              icon: MapPin,
              step: '02',
              title: 'Discover Nearby',
              desc: 'Receivers and NGOs search by category, neighborhood, and live OpenStreetMap radius.',
            },
            {
              icon: Truck,
              step: '03',
              title: 'Reserve & Dispatch',
              desc: 'Donors approve exact quantities atomically and volunteers claim open delivery tasks.',
            },
            {
              icon: QrCode,
              step: '04',
              title: 'QR Verified Handoff',
              desc: 'Single-use QR codes verify pickup collection and mark delivery complete in real time.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.step}>
                <div className="foodloop-card p-6 h-full">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#16865B]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-extrabold text-[#16865B]">{item.step}</span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#182B22]">{item.title}</h3>
                  <p className="mt-2 text-sm text-[#718078] leading-relaxed">{item.desc}</p>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </FadeInSection>

      {/* 4. Featured Food Donations */}
      <FadeInSection className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">
              Live Marketplace
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
              Featured Food Donations
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#16865B] hover:text-[#105C40]"
          >
            Explore all food
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <SkeletonLoader variant="cards" count={3} />
        ) : featured.length === 0 ? (
          <div className="foodloop-card p-8 text-center">
            <p className="text-sm font-semibold text-[#182B22]">
              No active surplus food listings right now.
            </p>
            <p className="mt-1 text-xs text-[#718078]">
              Donors can publish fresh food listings in seconds, and they appear here in real time.
            </p>
            <Link
              to={donatePath}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#16865B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#105C40]"
            >
              Publish First Donation
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {featured.map((donation) => (
              <DonationCard
                key={donation.id}
                donation={donation}
                detailPath={
                  isAuthenticated && role === 'receiver'
                    ? `/receiver/food/${donation.id}`
                    : `/explore`
                }
              />
            ))}
          </div>
        )}
      </FadeInSection>

      {/* 5. Editorial Section: Why Choose FoodLoop */}
      <FadeInSection className="border-y border-[#E4EAE5] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="overflow-hidden rounded-3xl border border-[#E4EAE5] bg-[#E8F5EC]">
              <img
                src={EDITORIAL_SAFETY_IMAGE}
                alt="Fresh produce organized carefully for donation"
                className="aspect-[16/11] w-full object-cover"
              />
            </div>

            <div className="space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">
                Why Choose FoodLoop
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#182B22]">
                Designed for Food Safety, Accountability, and Speed
              </h2>
              <p className="text-sm sm:text-base text-[#718078] leading-relaxed">
                Food rescue fails when spreadsheets, group chats, and unverified drop-offs slow down
                perishable meals. FoodLoop replaces guesswork with real-time coordination.
              </p>

              <ul className="space-y-4">
                {[
                  {
                    icon: Clock,
                    title: 'Strict Safe Pickup Deadlines',
                    desc: 'Automated backend expiry checks ensure expired items cannot be requested.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Verified Kitchens & NGOs',
                    desc: 'Admins review organizations and enforce strict role-based row-level security.',
                  },
                  {
                    icon: QrCode,
                    title: 'Zero-Overlap Reservations & QR Handoffs',
                    desc: 'Atomic quantity locks plus single-use QR codes keep every pickup auditable.',
                  },
                ].map((pt) => {
                  const Icon = pt.icon;
                  return (
                    <li key={pt.title} className="flex items-start gap-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#16865B]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#182B22]">{pt.title}</p>
                        <p className="text-xs text-[#718078] mt-0.5 leading-relaxed">{pt.desc}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </FadeInSection>

      {/* 6. Editorial Section: Our Community Impact */}
      <FadeInSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="space-y-6 order-2 lg:order-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">
              Our Community Impact
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#182B22]">
              Turning Everyday Surplus Into Shared Nourishment
            </h2>
            <p className="text-sm sm:text-base text-[#718078] leading-relaxed">
              Whether it is 30 hot meals after a university event or daily unsold artisan bread from
              a neighborhood bakery, FoodLoop turns short pickup windows into reliable community
              support.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="rounded-2xl border border-[#E4EAE5] bg-white p-4">
                <p className="text-2xl font-extrabold text-[#16865B]">
                  {analytics?.completed_donations ?? 0}
                </p>
                <p className="text-xs text-[#718078] mt-1">Completed food listings</p>
              </div>
              <div className="rounded-2xl border border-[#E4EAE5] bg-white p-4">
                <p className="text-2xl font-extrabold text-[#182B22]">
                  {analytics?.total_receivers ?? 0}
                </p>
                <p className="text-xs text-[#718078] mt-1">Registered community receivers</p>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-[#E4EAE5] bg-[#E8F5EC] order-1 lg:order-2">
            <img
              src={EDITORIAL_COMMUNITY_IMAGE}
              alt="Community food sharing and neighborhood support"
              className="aspect-[16/11] w-full object-cover"
            />
          </div>
        </div>
      </FadeInSection>

      {/* 7. Join as Donor or Volunteer */}
      <FadeInSection className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#105C40] px-6 py-12 text-white sm:px-12 grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#E8F5EC]">
              <HeartHandshake className="h-3.5 w-3.5 text-[#F2A65A]" />
              Be Part of the Loop
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              Join as a Donor, Receiver, or Volunteer Today
            </h2>
            <p className="text-sm text-[#E8F5EC]/85 max-w-xl leading-relaxed">
              Every extra dish saved and every short delivery completed helps build a resilient,
              zero-waste local food network.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
            <Link
              to="/register?role=donor"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#105C40] hover:bg-[#E8F5EC] transition-colors"
            >
              Join as Donor
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/register?role=volunteer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <Users className="h-4 w-4" />
              Become a Volunteer
            </Link>
          </div>
        </div>
      </FadeInSection>

      {/* 8. Testimonials */}
      <FadeInSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">
            Testimonials
          </span>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
            Trusted by Kitchens, Shelters &amp; Volunteers
          </h2>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="foodloop-card p-6 flex flex-col justify-between">
              <p className="text-sm text-[#182B22]/90 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-6 flex items-center gap-3 border-t border-[#E4EAE5] pt-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F5EC] text-xs font-bold text-[#105C40]">
                  {t.name.slice(0, 1)}
                </div>
                <div>
                  <p className="text-sm font-bold text-[#182B22]">{t.name}</p>
                  <p className="text-xs text-[#718078]">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </FadeInSection>

      {/* 9. FAQ Accordion */}
      <FadeInSection className="border-t border-[#E4EAE5] bg-white">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">FAQ</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[#E4EAE5] bg-[#F7F9F6]/60 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                  >
                    <span className="text-sm font-bold text-[#182B22]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#718078] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#16865B]' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: EASE_OUT }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-4 text-sm text-[#718078] leading-relaxed">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </FadeInSection>
    </PageTransition>
  );
}
