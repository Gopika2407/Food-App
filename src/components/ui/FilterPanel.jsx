import { List, Map as MapIcon, MapPin, Navigation, SlidersHorizontal } from 'lucide-react';
import SearchBar from './SearchBar';

export default function FilterPanel({
  search,
  onSearchChange,
  categories = [],
  categoryId,
  onCategoryChange,
  locationFilter = '',
  onLocationFilterChange = null,
  radiusKm,
  onRadiusChange,
  sortBy = 'newest',
  onSortChange = null,
  userLocation,
  onUseLocation,
  viewMode,
  onViewModeChange,
  resultCount = 0,
}) {
  return (
    <div className="foodloop-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <SearchBar
          value={search}
          onChange={onSearchChange}
          placeholder="Search food name, meal type, or kitchen..."
          className="flex-1"
        />

        {onLocationFilterChange && (
          <div className="relative lg:w-52">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#718078]" />
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => onLocationFilterChange(e.target.value)}
              placeholder="Neighborhood or city..."
              className="foodloop-input py-2.5 pl-10 pr-3 text-sm"
            />
          </div>
        )}

        <div className="relative lg:w-48">
          <SlidersHorizontal className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#718078]" />
          <select
            value={categoryId}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Filter by food category"
            className="foodloop-input py-2.5 pl-10 pr-3 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.category_name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={radiusKm}
            onChange={(e) => onRadiusChange(Number(e.target.value))}
            disabled={!userLocation}
            aria-label="Filter by distance"
            className="foodloop-input py-2.5 px-3 text-sm disabled:bg-[#F7F9F6] disabled:text-[#718078]"
          >
            <option value={0}>Any distance</option>
            <option value={5}>Within 5 km</option>
            <option value={10}>Within 10 km</option>
            <option value={25}>Within 25 km</option>
            <option value={50}>Within 50 km</option>
          </select>

          <button
            type="button"
            onClick={onUseLocation}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#16865B]/25 bg-[#E8F5EC] px-3.5 py-2.5 text-xs font-semibold text-[#105C40] hover:bg-[#d8eee0] transition-colors cursor-pointer"
          >
            <Navigation className="h-3.5 w-3.5" />
            {userLocation ? 'GPS On' : 'Near Me'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4EAE5] pt-3">
        <div className="flex items-center gap-2 text-xs text-[#718078]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5EC] px-2.5 py-1 font-semibold text-[#105C40]">
            {resultCount} available
          </span>
          <span>verified surplus listing{resultCount === 1 ? '' : 's'}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onSortChange && (
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              aria-label="Sort listings"
              className="rounded-xl border border-[#E4EAE5] bg-white px-3 py-1.5 text-xs font-medium text-[#182B22] focus:border-[#16865B] focus:outline-none"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="deadline">Sort: Expiring Soonest</option>
              <option value="quantity">Sort: Highest Quantity</option>
              {userLocation && <option value="distance">Sort: Nearest Distance</option>}
            </select>
          )}

          <div className="inline-flex rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] p-0.5">
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-[#105C40] shadow-xs'
                  : 'text-[#718078] hover:text-[#182B22]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-white text-[#105C40] shadow-xs'
                  : 'text-[#718078] hover:text-[#182B22]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
