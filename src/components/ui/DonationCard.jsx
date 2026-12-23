import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, MapPin, ShieldCheck, Utensils } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatTimeRemaining, getAvailableQuantity } from '../../lib/formatters';

const FALLBACK_FOOD_IMG =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80';

export default function DonationCard({
  donation,
  detailPath,
  distanceKm = null,
  actionSlot = null,
}) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const available = getAvailableQuantity(donation);
  const countdown = formatTimeRemaining(donation.safe_pickup_deadline);
  const donorName =
    donation.donor?.organization_name || donation.donor?.full_name || 'Verified Food Partner';

  const total = Math.max(1, Number(donation.quantity_total || 1));
  const pctAvailable = Math.min(100, Math.round((available / total) * 100));

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="foodloop-card foodloop-card-hover overflow-hidden flex flex-col group"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#E8F5EC]">
        {!imgLoaded && (
          <div className="absolute inset-0 animate-pulse bg-[#E4EAE5]" aria-hidden="true" />
        )}
        <img
          src={donation.image_url || FALLBACK_FOOD_IMG}
          alt={donation.food_name}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_FOOD_IMG;
            setImgLoaded(true);
          }}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#182B22]/45 to-transparent pointer-events-none" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusBadge status={countdown.isExpired ? 'Expired' : donation.status} />
          {donation.category?.category_name && (
            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-medium text-[#182B22] shadow-xs">
              {donation.category.category_name}
            </span>
          )}
        </div>

        {distanceKm !== null && (
          <span className="absolute right-3 top-3 rounded-full bg-[#182B22]/85 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
            {distanceKm} km
          </span>
        )}

        <span
          className={`absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xs ${
            countdown.isExpired
              ? 'bg-red-600 text-white'
              : countdown.isUrgent
              ? 'bg-[#F2A65A] text-[#182B22]'
              : 'bg-white/95 text-[#182B22]'
          }`}
        >
          <Clock className="h-3 w-3" />
          {countdown.text}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-bold text-[#182B22] line-clamp-1 group-hover:text-[#105C40] transition-colors">
          {donation.food_name}
        </h3>

        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#718078]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#16865B]" />
          <span className="truncate">{donorName}</span>
        </p>

        {donation.description && (
          <p className="mt-2.5 text-sm text-[#718078] line-clamp-2 leading-relaxed">
            {donation.description}
          </p>
        )}

        <div className="mt-4 space-y-2.5 border-t border-[#E4EAE5] pt-3.5 text-xs text-[#718078]">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Utensils className="h-3.5 w-3.5 text-[#16865B]" />
                Quantity Available
              </span>
              <span className="font-bold text-[#182B22]">
                {available} / {donation.quantity_total} {donation.unit}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8F5EC]">
              <div
                className="h-full rounded-full bg-[#16865B] transition-all duration-300"
                style={{ width: `${pctAvailable}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#16865B]" />
            <span className="truncate">{donation.pickup_address}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 pt-1">
          {detailPath && (
            <Link
              to={detailPath}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#16865B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#105C40]"
            >
              View Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          {actionSlot}
        </div>
      </div>
    </motion.article>
  );
}
