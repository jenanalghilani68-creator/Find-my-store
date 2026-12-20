import { ArrowUpRight, Search, X } from 'lucide-react';
import { useMemo } from 'react';
import { SHOP_CATEGORIES, floorLabel } from '../data/mallData';
import type { FloorId, Shop } from '../types/mall';
import { searchShops } from '../utils/pathfinding';

interface DirectorySectionProps {
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  floorFilter: FloorId | 'ALL';
  onFloorFilterChange: (floor: FloorId | 'ALL') => void;
  selectedShopId: string | null;
  onLocateShop: (shop: Shop) => void;
  onOpenAssistant: (prompt?: string) => void;
}

export function DirectorySection({
  searchQuery,
  onSearchQueryChange,
  selectedCategory,
  onCategoryChange,
  floorFilter,
  onFloorFilterChange,
  selectedShopId,
  onLocateShop,
  onOpenAssistant,
}: DirectorySectionProps) {
  const filteredShops = useMemo(
    () =>
      searchShops(searchQuery, {
        category: selectedCategory,
        floor: floorFilter,
      }),
    [searchQuery, selectedCategory, floorFilter]
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedCategory !== 'All' || floorFilter !== 'ALL';

  const handleClearAll = () => {
    onSearchQueryChange('');
    onCategoryChange('All');
    onFloorFilterChange('ALL');
  };

  return (
    <section
      id="directory"
      className="border-t border-hairline bg-canvas py-14 lg:py-20"
      aria-labelledby="directory-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-accent">Shop Directory</p>
            <h2
              id="directory-heading"
              className="mt-1.5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
            >
              Browse Oman Mall sample stores
            </h2>
            <p className="mt-2 text-sm text-muted">
              Search by shop name, category, floor, or item — click any store to highlight it on the map.
            </p>
          </div>

          <p className="font-mono text-xs text-muted tabular-nums">
            Showing {filteredShops.length} {filteredShops.length === 1 ? 'store' : 'stores'}
          </p>
        </div>

        {/* Filter Controls */}
        <div className="mt-7 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <label htmlFor="directory-search" className="sr-only">
              Filter directory by shop name or keyword
            </label>
            <input
              id="directory-search"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search shops, food, perfume, unit..."
              className="h-11 w-full rounded-lg border border-hairline bg-surface pl-10 pr-9 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear directory search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-muted hover:bg-stone hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Floor Segmented Filter */}
          <div
            className="inline-flex self-start items-center gap-1 rounded-lg bg-stone p-1 lg:self-auto"
            role="group"
            aria-label="Filter directory by floor"
          >
            {(
              [
                { value: 'ALL', label: 'All Floors' },
                { value: 'G', label: 'Ground Floor' },
                { value: 'L1', label: 'Level 1' },
              ] as { value: FloorId | 'ALL'; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onFloorFilterChange(opt.value)}
                className={`h-9 rounded-md px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  floorFilter === opt.value
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="mt-4 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter directory by category"
        >
          {['All', ...SHOP_CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`h-9 rounded-lg border px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'border-ink bg-ink text-white'
                    : 'border-hairline bg-surface text-muted hover:border-ink/40 hover:text-ink'
                }`}
              >
                {cat}
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearAll}
              className="ml-1 h-9 px-2 text-xs font-medium text-accent underline underline-offset-4 hover:text-accent-hover cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Shop Grid or Empty "No results found" State */}
        {filteredShops.length > 0 ? (
          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredShops.map((shop) => {
              const isSelected = shop.id === selectedShopId;
              return (
                <button
                  key={shop.id}
                  type="button"
                  onClick={() => onLocateShop(shop)}
                  className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isSelected
                      ? 'border-accent bg-accent-soft/45'
                      : 'border-hairline bg-surface hover:border-ink/30 hover:shadow-xs'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs text-muted">{shop.category}</p>
                      <span className="font-mono text-xs text-muted shrink-0 tabular-nums">
                        {shop.unit}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-ink group-hover:text-accent transition-colors">
                      {shop.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
                      {shop.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-hairline pt-3.5 text-xs">
                    <span className="truncate text-muted">
                      {floorLabel(shop.floor)} · {shop.wing}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-accent whitespace-nowrap shrink-0">
                      <span>Show route</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-hairline bg-surface px-6 py-14 text-center">
            <Search className="mx-auto h-8 w-8 text-muted" aria-hidden="true" />
            <h3 className="mt-3 font-display text-xl font-semibold text-ink">
              No results found
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              {searchQuery.trim()
                ? `We couldn’t find any shop matching “${searchQuery.trim()}” with the current filters.`
                : 'No shops match the selected floor and category filters.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-ink px-5 text-sm font-medium text-white hover:bg-ink/90 transition-colors cursor-pointer"
              >
                Clear search &amp; view all
              </button>
              <button
                type="button"
                onClick={() => onOpenAssistant(searchQuery.trim() || undefined)}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-hairline bg-surface px-5 text-sm font-medium text-ink hover:bg-stone transition-colors cursor-pointer"
              >
                Ask Store Assistant
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
