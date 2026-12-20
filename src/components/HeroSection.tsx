import { ArrowRight, MapPin, Search, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { SHOPS, ZONE_IMAGES, floorLabel } from '../data/mallData';
import type { Shop } from '../types/mall';
import { searchShops } from '../utils/pathfinding';

interface HeroSectionProps {
  onSelectShopFromHero: (shop: Shop) => void;
  onJumpToSearch: (query: string) => void;
  onOpenMap: () => void;
  onQuickCategory: (category: string) => void;
  onOpenAssistant: (prompt?: string) => void;
}

const POPULAR_LOOKUPS = ['Zara', 'Amouage', 'Starbucks', 'iStyle', 'VOX Cinemas'];

export function HeroSection({
  onSelectShopFromHero,
  onJumpToSearch,
  onOpenMap,
  onQuickCategory,
  onOpenAssistant,
}: HeroSectionProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const blurTimeout = useRef<number | null>(null);

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    return searchShops(query);
  }, [query]);

  const showDropdown = focused && query.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      onOpenMap();
      return;
    }
    if (matches.length === 1) {
      setFocused(false);
      onSelectShopFromHero(matches[0]);
    } else {
      setFocused(false);
      onJumpToSearch(query.trim());
    }
  };

  return (
    <section
      id="home"
      className="border-b border-hairline bg-surface"
      aria-label="Welcome to Find My Store for Oman Mall"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10">
          {/* Left column: Editorial headline + instant search */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-accent">Oman Mall · Muscat</p>
            <h1 className="mt-3 text-[clamp(2.25rem,4vw,3.5rem)] font-semibold leading-[1.08] tracking-tight text-ink">
              Find any shop and walk the clearest path.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
              Search boutiques, cafés, fragrances, and services across Ground Floor and Level 1, then preview an illustrative walking route from any entrance.
            </p>

            {/* Primary Search Form */}
            <form onSubmit={handleSubmit} className="relative mt-7 max-w-xl" role="search">
              <label htmlFor="hero-shop-search" className="sr-only">
                Search for a shop inside Oman Mall
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-shop-search"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => {
                      if (blurTimeout.current) window.clearTimeout(blurTimeout.current);
                      setFocused(true);
                    }}
                    onBlur={() => {
                      blurTimeout.current = window.setTimeout(() => setFocused(false), 180);
                    }}
                    placeholder="Search a shop name (e.g. Amouage, Zara, coffee)"
                    className="h-12 w-full rounded-lg border border-hairline bg-canvas pl-10 pr-9 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-muted hover:bg-stone hover:text-ink cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-ink/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 cursor-pointer"
                >
                  <span>Find Store</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Instant search dropdown */}
              {showDropdown && (
                <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-lg border border-hairline bg-surface shadow-lg">
                  {matches.length > 0 ? (
                    <ul className="max-h-72 divide-y divide-hairline overflow-y-auto" role="listbox">
                      {matches.slice(0, 6).map((shop) => (
                        <li key={shop.id}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setFocused(false);
                              setQuery(shop.name);
                              onSelectShopFromHero(shop);
                            }}
                            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-canvas transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-ink">
                                {shop.name}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-muted">
                                {shop.category} · {floorLabel(shop.floor)} · {shop.wing}
                              </p>
                            </div>
                            <span className="font-mono text-xs text-muted shrink-0 tabular-nums">
                              {shop.unit}
                            </span>
                          </button>
                        </li>
                      ))}
                      {matches.length > 6 && (
                        <li>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setFocused(false);
                              onJumpToSearch(query.trim());
                            }}
                            className="flex w-full items-center justify-center px-4 py-2.5 text-xs font-medium text-accent hover:bg-accent-soft/60 cursor-pointer"
                          >
                            View all {matches.length} matching shops
                          </button>
                        </li>
                      )}
                    </ul>
                  ) : (
                    <div className="px-4 py-5 text-center">
                      <p className="text-sm font-semibold text-ink">No results found</p>
                      <p className="mt-1 text-xs text-muted">
                        We couldn’t match “{query.trim()}” in the sample directory.
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs font-medium">
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => setQuery('')}
                          className="text-accent underline underline-offset-4 hover:text-accent-hover cursor-pointer"
                        >
                          Clear search
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            const current = query.trim();
                            setFocused(false);
                            onOpenAssistant(current);
                          }}
                          className="text-ink underline underline-offset-4 hover:text-accent cursor-pointer"
                        >
                          Ask Assistant instead
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </form>

            {/* Quick lookups rendered cleanly as unboxed links */}
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
              <span>Popular:</span>
              {POPULAR_LOOKUPS.map((name, index) => (
                <span key={name} className="inline-flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const found = searchShops(name)[0];
                      if (found) onSelectShopFromHero(found);
                    }}
                    className="font-medium text-ink underline decoration-hairline underline-offset-4 hover:border-accent hover:text-accent hover:decoration-accent transition-colors cursor-pointer"
                  >
                    {name}
                  </button>
                  {index < POPULAR_LOOKUPS.length - 1 && (
                    <span className="text-hairline" aria-hidden="true">·</span>
                  )}
                </span>
              ))}
            </div>

            {/* Quiet illustrative disclaimer */}
            <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span>
                Illustrative sample map and directory for demonstration — not official Oman Mall blueprints or real-time indoor positioning.
              </span>
            </p>
          </div>

          {/* Right column: Full-height sunlit atrium architectural image */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-xl border border-hairline bg-gradient-to-br from-stone via-canvas to-accent-soft sm:min-h-[360px] lg:min-h-[420px]">
              {!imgFailed ? (
                <img
                  src={ZONE_IMAGES.heroAtrium}
                  alt="Sunlit interior atrium of a modern shopping mall in Muscat with limestone arches and indoor palms"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
                  <MapPin className="h-10 w-10 text-accent" aria-hidden="true" />
                  <p className="mt-3 font-display text-xl font-semibold text-ink">
                    Oman Mall Atrium
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Two levels of retail, dining, and leisure in Muscat
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 sm:p-6">
                <p className="text-xs font-medium text-white/85">
                  Central Atrium · Ground Floor &amp; Level 1
                </p>
                <p className="mt-0.5 font-display text-lg font-medium text-white">
                  Interactive floorplan with step-by-step illustrative routes
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary strip below hero split */}
        <div className="mt-10 grid grid-cols-2 gap-6 border-t border-hairline pt-7 md:grid-cols-4">
          <div>
            <p className="font-mono text-2xl font-medium text-ink tabular-nums">{SHOPS.length}</p>
            <p className="mt-1 text-xs text-muted">Sample shops &amp; services</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium text-ink tabular-nums">2 Levels</p>
            <p className="mt-1 text-xs text-muted">Ground Floor &amp; Level 1</p>
          </div>
          <button
            type="button"
            onClick={() => onQuickCategory('Fragrance & Beauty')}
            className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
          >
            <p className="font-display text-lg font-semibold text-ink group-hover:text-accent transition-colors">
              Fragrance &amp; Oud
            </p>
            <p className="mt-1 text-xs text-muted">Browse West Gallery &amp; Promenade</p>
          </button>
          <button
            type="button"
            onClick={onOpenMap}
            className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
          >
            <p className="font-display text-lg font-semibold text-accent group-hover:text-accent-hover transition-colors">
              Open Route Map →
            </p>
            <p className="mt-1 text-xs text-muted">Pick a starting gate and destination</p>
          </button>
        </div>
      </div>
    </section>
  );
}
