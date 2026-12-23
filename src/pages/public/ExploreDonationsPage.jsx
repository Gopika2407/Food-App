import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DonationCard from '../../components/ui/DonationCard';
import DonationMap from '../../components/maps/DonationMap';
import EmptyState from '../../components/ui/EmptyState';
import FilterPanel from '../../components/ui/FilterPanel';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import { PageTransition, StaggerGrid, StaggerItem } from '../../components/motion/MotionPrimitives';
import { fetchAvailableDonations, fetchCategories, triggerExpiryCheck } from '../../services/foodService';
import { calculateDistanceKm, getAvailableQuantity } from '../../lib/formatters';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function ExploreDonationsPage({ receiverMode = false }) {
  const { isAuthenticated, role } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [donations, setDonations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('list');
  const [userLocation, setUserLocation] = useState(null);
  const [radiusKm, setRadiusKm] = useState(0);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        await triggerExpiryCheck();
        const [cats, list] = await Promise.all([
          fetchCategories(),
          fetchAvailableDonations(),
        ]);
        if (!mounted) return;
        setCategories(cats);
        setDonations(list);
      } catch (err) {
        toast.error(err.message || 'Unable to load donations');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [toast]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        if (radiusKm === 0) setRadiusKm(25);
        setSortBy('distance');
        toast.success('GPS active — sorted by nearest food');
      },
      () => toast.error('Location permission denied. You can still filter by neighborhood.')
    );
  };

  const filtered = useMemo(() => {
    const items = donations
      .map((d) => {
        const distanceKm = userLocation
          ? calculateDistanceKm(userLocation.lat, userLocation.lng, d.latitude, d.longitude)
          : null;
        return { ...d, distanceKm };
      })
      .filter((d) => {
        if (categoryId && d.category_id !== categoryId) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          const matchName = d.food_name?.toLowerCase().includes(q);
          const matchDesc = d.description?.toLowerCase().includes(q);
          const matchDonor = (d.donor?.organization_name || d.donor?.full_name || '')
            .toLowerCase()
            .includes(q);
          if (!matchName && !matchDesc && !matchDonor) return false;
        }
        if (locationFilter.trim()) {
          const loc = locationFilter.trim().toLowerCase();
          if (!d.pickup_address?.toLowerCase().includes(loc)) return false;
        }
        if (userLocation && radiusKm > 0) {
          if (d.distanceKm === null || d.distanceKm > radiusKm) return false;
        }
        return true;
      });

    items.sort((a, b) => {
      if (sortBy === 'distance' && a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (sortBy === 'deadline') {
        return new Date(a.safe_pickup_deadline) - new Date(b.safe_pickup_deadline);
      }
      if (sortBy === 'quantity') {
        return getAvailableQuantity(b) - getAvailableQuantity(a);
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });

    return items;
  }, [donations, categoryId, search, locationFilter, userLocation, radiusKm, sortBy]);

  const getDetailPath = (id) => {
    if (receiverMode || (isAuthenticated && role === 'receiver')) {
      return `/receiver/food/${id}`;
    }
    if (isAuthenticated && role === 'donor') {
      return `/donor/donations/${id}`;
    }
    return '/login';
  };

  return (
    <PageTransition>
      <div
        className={
          receiverMode
            ? 'space-y-6'
            : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6'
        }
      >
        <div>
          <span className="inline-block rounded-full bg-[#E8F5EC] px-3 py-1 text-xs font-semibold text-[#105C40]">
            Food Discovery Marketplace
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
            {receiverMode ? 'Explore Available Food' : 'Explore Surplus Food Donations'}
          </h1>
          <p className="mt-1 text-sm text-[#718078]">
            Discover fresh surplus food near you, inspect safety deadlines, and reserve exact
            quantities.
          </p>
        </div>

        <FilterPanel
          search={search}
          onSearchChange={setSearch}
          categories={categories}
          categoryId={categoryId}
          onCategoryChange={setCategoryId}
          locationFilter={locationFilter}
          onLocationFilterChange={setLocationFilter}
          radiusKm={radiusKm}
          onRadiusChange={setRadiusKm}
          sortBy={sortBy}
          onSortChange={setSortBy}
          userLocation={userLocation}
          onUseLocation={handleUseLocation}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          resultCount={filtered.length}
        />

        {loading ? (
          <SkeletonLoader variant="cards" count={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching food donations found"
            description="Try clearing your search, widening your distance radius, or checking back shortly for fresh listings."
          />
        ) : viewMode === 'map' ? (
          <div className="space-y-3">
            <DonationMap
              donations={filtered}
              userLocation={userLocation}
              radiusKm={radiusKm}
              heightClass="h-[520px]"
              onSelectDonation={(d) => navigate(getDetailPath(d.id))}
            />
            <p className="text-xs text-[#718078]">
              Showing {filtered.length} active donation{filtered.length === 1 ? '' : 's'}. Click
              any map pin to view full food details and submit a request.
            </p>
          </div>
        ) : (
          <StaggerGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((donation) => (
              <StaggerItem key={donation.id}>
                <DonationCard
                  donation={donation}
                  distanceKm={donation.distanceKm}
                  detailPath={getDetailPath(donation.id)}
                />
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}
      </div>
    </PageTransition>
  );
}
