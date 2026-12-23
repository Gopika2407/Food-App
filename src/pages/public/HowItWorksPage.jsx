import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, ClipboardCheck, MapPin, QrCode, Truck, Upload } from 'lucide-react';
import { PageTransition, StaggerGrid, StaggerItem } from '../../components/motion/MotionPrimitives';

const STEPS = [
  {
    icon: Upload,
    role: 'Donor',
    title: '1. Publish Surplus Food',
    detail:
      'Restaurants, hostels, caterers, or individuals enter food details, quantity, allergens, storage conditions, location pin, and safe pickup deadline. Optional AI image recognition suggests the food name and category.',
  },
  {
    icon: MapPin,
    role: 'Receiver',
    title: '2. Discover & Request Quantity',
    detail:
      'Verified NGOs and receivers browse live listings by category, location, or map radius, then submit a request for the exact quantity needed before the pickup deadline.',
  },
  {
    icon: Bell,
    role: 'Donor',
    title: '3. Approve & Reserve Atomically',
    detail:
      'Donors receive real-time notifications and approve or reject requests. PostgreSQL row-level locking reserves the approved quantity safely so overbooking is impossible.',
  },
  {
    icon: Truck,
    role: 'Volunteer',
    title: '4. Claim & Coordinate Pickup',
    detail:
      'Receivers set a pickup time and available volunteers accept delivery tasks, gaining authorized access to donor and receiver pickup addresses.',
  },
  {
    icon: QrCode,
    role: 'Verification',
    title: '5. Scan QR on Collection',
    detail:
      'Every approved pickup generates a cryptographic single-use QR token. Scanning or verifying the token records exact collection time and updates inventory.',
  },
  {
    icon: CheckCircle2,
    role: 'Complete',
    title: '6. Confirm Delivery & Track Impact',
    detail:
      'Once delivered, the pickup, request, and donation statuses complete automatically and feed real-time analytics across the platform.',
  },
];

export default function HowItWorksPage() {
  return (
    <PageTransition>
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#16865B]/20 bg-[#E8F5EC] px-3.5 py-1 text-xs font-semibold text-[#105C40]">
            <ClipboardCheck className="h-3.5 w-3.5 text-[#16865B]" />
            Step-by-Step Guide
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#182B22]">
            How FoodLoop Coordinates Every Rescue
          </h1>
          <p className="text-sm sm:text-base text-[#718078]">
            From kitchen surplus to verified community delivery in six structured steps.
          </p>
        </div>

        <StaggerGrid className="grid gap-6 md:grid-cols-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <StaggerItem key={s.title}>
                <div className="foodloop-card foodloop-card-hover p-6 h-full">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#16865B]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-[#F7F9F6] px-3 py-1 text-xs font-semibold text-[#718078] border border-[#E4EAE5]">
                      {s.role}
                    </span>
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[#182B22]">{s.title}</h2>
                  <p className="mt-2 text-sm text-[#718078] leading-relaxed">{s.detail}</p>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>

        <div className="text-center pt-4">
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-xl bg-[#16865B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#105C40] transition-colors"
          >
            Explore Live Donations
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}
