import { Link } from 'react-router-dom';
import { Award, Globe, HeartHandshake, ShieldCheck } from 'lucide-react';
import { PageTransition } from '../../components/motion/MotionPrimitives';

export default function AboutPage() {
  return (
    <PageTransition>
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
        <div className="space-y-4 text-center max-w-3xl mx-auto">
          <span className="inline-block rounded-full border border-[#16865B]/20 bg-[#E8F5EC] px-3.5 py-1 text-xs font-semibold text-[#105C40]">
            About FoodLoop
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#182B22]">
            Closing the Loop Between Surplus Food and Community Need
          </h1>
          <p className="text-base text-[#718078] leading-relaxed">
            Every day, safe and nutritious surplus food from restaurants, hotels, hostels, and
            catered events is discarded simply because there is no fast, trustworthy logistics link
            to nearby charities and people in need. FoodLoop bridges that gap in real time.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {[
            {
              icon: ShieldCheck,
              title: 'Food Safety First',
              text: 'Every listing requires explicit preparation time, storage condition, allergen declarations, and a strict safe pickup deadline enforced by PostgreSQL.',
            },
            {
              icon: HeartHandshake,
              title: 'Verified Community Network',
              text: 'Platform administrators verify donor kitchens and NGOs, track volunteer pickups, and respond rapidly to safety reports.',
            },
            {
              icon: Globe,
              title: 'Location-Aware Matching',
              text: 'Using interactive OpenStreetMap discovery and radius filtering, receivers and volunteers find the closest available food immediately.',
            },
            {
              icon: Award,
              title: 'Accountable Logistics',
              text: 'Atomic PostgreSQL reservations prevent overbooking, while single-use QR pickup verification records every handoff cleanly.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="foodloop-card foodloop-card-hover p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#16865B]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-[#182B22]">{card.title}</h2>
                <p className="mt-2 text-sm text-[#718078] leading-relaxed">{card.text}</p>
              </div>
            );
          })}
        </div>

        <div className="foodloop-card p-8 flex flex-col sm:flex-row items-center justify-between gap-6 bg-[#E8F5EC]/55">
          <div>
            <h3 className="text-xl font-bold text-[#182B22]">Want to partner with FoodLoop?</h3>
            <p className="mt-1 text-sm text-[#718078]">
              Create a Donor, Receiver, or Volunteer account in under a minute.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              to="/register"
              className="rounded-xl bg-[#16865B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#105C40] transition-colors"
            >
              Get Started
            </Link>
            <Link
              to="/contact"
              className="rounded-xl border border-[#E4EAE5] bg-white px-5 py-2.5 text-sm font-semibold text-[#182B22] hover:bg-[#F7F9F6] transition-colors"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
