import {
  ArrowLeftRight,
  Clock,
  Footprints,
  MapPin,
  Navigation,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ALL_WAYPOINTS,
  LANDMARKS,
  SHOPS,
  floorLabel,
  getWaypointById,
} from '../data/mallData';
import type { ComputedRoute, FloorId, Shop } from '../types/mall';
import { searchShops } from '../utils/pathfinding';
import { MallMapCanvas } from './MallMapCanvas';

interface RouteExplorerProps {
  activeFloor: FloorId;
  onFloorChange: (floor: FloorId) => void;
  startId: string;
  destinationId: string;
  onStartChange: (id: string) => void;
  onDestinationChange: (id: string) => void;
  onSwapLocations: () => void;
  onResetRoute: () => void;
  selectedShop: Shop | null;
  onSelectShop: (shop: Shop) => void;
  route: ComputedRoute | null;
  onOpenAssistant: (prompt?: string) => void;
}

export function RouteExplorer({
  activeFloor,
  onFloorChange,
  startId,
  destinationId,
  onStartChange,
  onDestinationChange,
  onSwapLocations,
  onResetRoute,
  selectedShop,
  onSelectShop,
  route,
  onOpenAssistant,
}: RouteExplorerProps) {
  const [sidebarQuery, setSidebarQuery] = useState('');

  const matchingShops = useMemo(() => {
    if (!sidebarQuery.trim()) return [];
    return searchShops(sidebarQuery);
  }, [sidebarQuery]);

  const highlightedIds = useMemo(
    () => new Set(matchingShops.map((s) => s.id)),
    [matchingShops]
  );

  const startWaypoint = getWaypointById(startId);
  const destinationWaypoint = getWaypointById(destinationId);

  const isSamePlace = startId && destinationId && startId === destinationId;

  return (
    <section
      id="map-explorer"
      className="bg-canvas py-12 lg:py-16"
      aria-labelledby="map-explorer-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-accent">Interactive Route Finder</p>
            <h2
              id="map-explorer-heading"
              className="mt-1.5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
            >
              Plan an illustrative walk inside Oman Mall
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              setSidebarQuery('');
              onResetRoute();
            }}
            className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-hairline bg-surface px-4 text-xs font-semibold text-ink whitespace-nowrap shrink-0 hover:bg-stone transition-colors cursor-pointer sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset route</span>
          </button>
        </div>

        {/* Main 2-column Workspace */}
        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Panel: Controls + Search + Directions */}
          <aside className="flex flex-col gap-5 lg:col-span-4">
            {/* Route Selector Card */}
            <div className="rounded-xl border border-hairline bg-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-ink">
                  Choose your route
                </h3>
                <button
                  type="button"
                  onClick={onSwapLocations}
                  title="Swap start and destination"
                  aria-label="Swap starting point and destination"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-hairline px-2.5 text-xs font-medium text-muted hover:bg-stone hover:text-ink transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Swap</span>
                </button>
              </div>

              <div className="mt-4 space-y-3.5">
                {/* Starting Point */}
                <div>
                  <label
                    htmlFor="start-point-select"
                    className="flex items-center gap-1.5 text-xs font-medium text-muted"
                  >
                    <span className="inline-block h-2 w-2 rounded-full bg-start" aria-hidden="true" />
                    <span>Starting point</span>
                  </label>
                  <select
                    id="start-point-select"
                    value={startId}
                    onChange={(e) => onStartChange(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-hairline bg-canvas px-3 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 cursor-pointer"
                  >
                    <optgroup label="Entrances & Landmarks">
                      {LANDMARKS.map((lm) => (
                        <option key={lm.id} value={lm.id}>
                          {lm.name} ({floorLabel(lm.floor)})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Shops">
                      {SHOPS.map((shop) => (
                        <option key={shop.id} value={shop.id}>
                          {shop.name} — {shop.unit} ({floorLabel(shop.floor)})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {/* Destination Shop */}
                <div>
                  <label
                    htmlFor="destination-select"
                    className="flex items-center gap-1.5 text-xs font-medium text-muted"
                  >
                    <span className="inline-block h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                    <span>Destination shop</span>
                  </label>
                  <select
                    id="destination-select"
                    value={destinationId}
                    onChange={(e) => onDestinationChange(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-hairline bg-canvas px-3 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 cursor-pointer"
                  >
                    <optgroup label="Shops & Dining">
                      {SHOPS.map((shop) => (
                        <option key={shop.id} value={shop.id}>
                          {shop.name} — {shop.unit} ({floorLabel(shop.floor)})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Entrances & Landmarks">
                      {ALL_WAYPOINTS.filter((w) => w.kind === 'landmark').map((lm) => (
                        <option key={lm.id} value={lm.id}>
                          {lm.name} ({floorLabel(lm.floor)})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              </div>

              {/* Quick Filter / Jump inside Route Panel */}
              <div className="mt-4 border-t border-hairline pt-4">
                <label htmlFor="map-panel-search" className="text-xs font-medium text-muted">
                  Quick shop search
                </label>
                <div className="relative mt-1.5">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="map-panel-search"
                    type="text"
                    value={sidebarQuery}
                    onChange={(e) => setSidebarQuery(e.target.value)}
                    placeholder="Type a shop name to route..."
                    className="h-10 w-full rounded-lg border border-hairline bg-canvas pl-9 pr-8 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                  {sidebarQuery && (
                    <button
                      type="button"
                      onClick={() => setSidebarQuery('')}
                      aria-label="Clear quick search"
                      className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-muted hover:bg-stone hover:text-ink cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {sidebarQuery.trim() && (
                  <div className="mt-2 max-h-52 overflow-y-auto rounded-lg border border-hairline bg-canvas">
                    {matchingShops.length > 0 ? (
                      <ul className="divide-y divide-hairline">
                        {matchingShops.map((shop) => (
                          <li key={shop.id}>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectShop(shop);
                                onDestinationChange(shop.id);
                                setSidebarQuery('');
                              }}
                              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-surface transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-ink">
                                  {shop.name}
                                </p>
                                <p className="truncate text-xs text-muted">
                                  {floorLabel(shop.floor)} · {shop.wing}
                                </p>
                              </div>
                              <span className="font-mono text-xs text-muted shrink-0">
                                {shop.unit}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="px-3 py-4 text-center">
                        <p className="text-sm font-semibold text-ink">No results found</p>
                        <p className="mt-1 text-xs text-muted">
                          No sample shop matches “{sidebarQuery.trim()}”.
                        </p>
                        <div className="mt-2.5 flex items-center justify-center gap-3 text-xs font-medium">
                          <button
                            type="button"
                            onClick={() => setSidebarQuery('')}
                            className="text-accent underline underline-offset-4 cursor-pointer"
                          >
                            Search again
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenAssistant(sidebarQuery.trim())}
                            className="text-ink underline underline-offset-4 cursor-pointer"
                          >
                            Ask Assistant
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Active Route Summary & Directions */}
            <div className="rounded-xl border border-hairline bg-surface p-5">
              {route && startWaypoint && destinationWaypoint ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-accent">
                        Illustrative route summary
                      </p>
                      <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                        {route.destination.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted">
                        From {route.start.name}
                      </p>
                    </div>
                  </div>

                  {/* Distance / Time / Level row */}
                  <div className="mt-4 grid grid-cols-3 gap-3 border-y border-hairline py-3.5 text-center">
                    <div>
                      <p className="font-mono text-base font-medium text-ink tabular-nums">
                        {isSamePlace ? '0 m' : `~${route.totalMeters} m`}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">Est. walk</p>
                    </div>
                    <div className="border-x border-hairline px-2">
                      <p className="font-mono text-base font-medium text-ink tabular-nums">
                        {isSamePlace ? '<1 min' : `~${route.estimatedMinutes} min`}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">Duration</p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-medium text-ink">
                        {route.usesFloorChange ? '2 Floors' : 'Same Floor'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">Level change</p>
                    </div>
                  </div>

                  {/* Floor transition helper banner */}
                  {route.usesFloorChange && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-accent-soft px-3.5 py-2.5 text-xs text-ink">
                      <span>
                        Uses <strong className="font-semibold">{route.connectorUsed}</strong> between {floorLabel(route.start.floor)} and {floorLabel(route.destination.floor)}.
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onFloorChange(
                            activeFloor === route.start.floor
                              ? route.destination.floor
                              : route.start.floor
                          )
                        }
                        className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover cursor-pointer whitespace-nowrap"
                      >
                        View {floorLabel(activeFloor === route.start.floor ? route.destination.floor : route.start.floor)}
                      </button>
                    </div>
                  )}

                  {/* Step-by-step directions */}
                  <div className="mt-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Navigation className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span>Walking steps</span>
                    </h4>
                    <ol className="mt-3 space-y-3">
                      {route.steps.map((step, index) => (
                        <li key={step.id} className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-medium tabular-nums ${
                              step.isFloorChange
                                ? 'bg-accent text-white'
                                : 'bg-stone text-ink'
                            }`}
                          >
                            {index + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onFloorChange(step.floor)}
                              className="text-left text-sm font-medium text-ink hover:text-accent transition-colors cursor-pointer"
                            >
                              {step.instruction}
                            </button>
                            {step.detail && (
                              <p className="mt-0.5 text-xs text-muted">{step.detail}</p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </>
              ) : (
                <div className="py-6 text-center">
                  <Footprints className="mx-auto h-7 w-7 text-muted" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-ink">
                    Select a starting point and destination
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Choose any gate or shop above, or tap a unit directly on the map.
                  </p>
                </div>
              )}
            </div>
          </aside>

          {/* Right Panel: Interactive Map + Shops Along Route + Selected Detail */}
          <div className="flex flex-col gap-5 lg:col-span-8">
            <MallMapCanvas
              activeFloor={activeFloor}
              onFloorChange={onFloorChange}
              selectedShopId={selectedShop?.id ?? null}
              onSelectShop={(shop) => {
                onSelectShop(shop);
                onDestinationChange(shop.id);
              }}
              route={route}
              highlightedShopIds={highlightedIds}
            />

            {/* Bottom Row: Shops Along Route & Selected Store Detail */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Shops along your route */}
              <div className="rounded-xl border border-hairline bg-surface p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Shops along your route
                  </h3>
                  <span className="font-mono text-xs text-muted tabular-nums">
                    {route ? route.shopsAlongRoute.length : 0} nearby
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Sample retailers passed along the highlighted corridors.
                </p>

                {route && route.shopsAlongRoute.length > 0 ? (
                  <ul className="mt-4 max-h-60 divide-y divide-hairline overflow-y-auto pr-1">
                    {route.shopsAlongRoute.map((shop) => (
                      <li key={shop.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectShop(shop);
                            onFloorChange(shop.floor);
                          }}
                          className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:text-accent transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">
                              {shop.name}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-muted">
                              {shop.category} · {floorLabel(shop.floor)}
                            </p>
                          </div>
                          <span className="font-mono text-xs text-muted shrink-0 tabular-nums">
                            {shop.unit}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 rounded-lg bg-canvas px-4 py-5 text-center text-xs text-muted">
                    {isSamePlace
                      ? 'Your start and destination are at the same location.'
                      : 'This route goes directly between adjacent corridor points with no intermediate sample shops.'}
                  </p>
                )}
              </div>

              {/* Selected Shop Details Card */}
              <div className="rounded-xl border border-hairline bg-surface p-5">
                {selectedShop ? (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-muted">
                          {selectedShop.category} · {floorLabel(selectedShop.floor)}
                        </p>
                        <h3 className="mt-1 font-display text-lg font-semibold text-ink">
                          {selectedShop.name}
                        </h3>
                      </div>
                      <span className="font-mono text-xs font-medium text-accent shrink-0 tabular-nums">
                        {selectedShop.unit}
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      {selectedShop.description}
                    </p>

                    <div className="mt-4 space-y-2 border-t border-hairline pt-3.5 text-xs text-muted">
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                        <span>
                          {selectedShop.wing} · Near {selectedShop.nearLandmark}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                        <span>Sample hours: {selectedShop.hours}</span>
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDestinationChange(selectedShop.id);
                          onFloorChange(selectedShop.floor);
                        }}
                        className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-accent px-3.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-accent-hover transition-colors cursor-pointer"
                      >
                        Route here
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartChange(selectedShop.id)}
                        className="inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink whitespace-nowrap hover:bg-stone transition-colors cursor-pointer"
                      >
                        Set as start
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center py-6 text-center">
                    <MapPin className="h-7 w-7 text-muted" aria-hidden="true" />
                    <p className="mt-2 text-sm font-semibold text-ink">
                      Shop details
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Click any store on the floorplan or directory to view its unit code, hours, and nearby landmarks.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
