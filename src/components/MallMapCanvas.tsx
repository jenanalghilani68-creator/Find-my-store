import { Compass, Minus, Plus, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { AMENITIES, LANDMARKS, SHOPS, floorLabel } from '../data/mallData';
import type { ComputedRoute, FloorId, Shop } from '../types/mall';
import { pointsToSvgPath } from '../utils/pathfinding';

interface MallMapCanvasProps {
  activeFloor: FloorId;
  onFloorChange: (floor: FloorId) => void;
  selectedShopId: string | null;
  onSelectShop: (shop: Shop) => void;
  route: ComputedRoute | null;
  highlightedShopIds: Set<string>;
}

const VIEW_W = 1000;
const VIEW_H = 580;

export function MallMapCanvas({
  activeFloor,
  onFloorChange,
  selectedShopId,
  onSelectShop,
  route,
  highlightedShopIds,
}: MallMapCanvasProps) {
  const [zoom, setZoom] = useState(1);
  const [hoveredShop, setHoveredShop] = useState<Shop | null>(null);

  const floorShops = SHOPS.filter((s) => s.floor === activeFloor);
  const floorLandmarks = LANDMARKS.filter((l) => l.floor === activeFloor);
  const floorAmenities = AMENITIES.filter((a) => a.floor === activeFloor);

  const floorSegments = route
    ? route.segments.filter((seg) => seg.floor === activeFloor && seg.points.length >= 1)
    : [];

  const routeShopIds = new Set(route ? route.shopsAlongRoute.map((s) => s.id) : []);

  const startPointOnFloor =
    route && route.start.floor === activeFloor
      ? route.segments.find((s) => s.floor === activeFloor)?.points[0] ?? null
      : null;

  const endPointOnFloor =
    route && route.destination.floor === activeFloor
      ? (() => {
          const matchingSegs = route.segments.filter((s) => s.floor === activeFloor);
          const lastSeg = matchingSegs[matchingSegs.length - 1];
          return lastSeg ? lastSeg.points[lastSeg.points.length - 1] : null;
        })()
      : null;

  // Connector marker when route crosses floors
  const connectorCoords =
    route && route.usesFloorChange
      ? route.connectorUsed?.toLowerCase().includes('lift')
        ? { x: 800, y: 290, label: 'East Lift' }
        : { x: 500, y: 290, label: 'Central Escalators' }
      : null;

  const handleZoomIn = () => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(2))));
  const handleReset = () => setZoom(1);

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-hairline bg-surface">
      {/* Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface px-4 py-3">
        {/* Floor Switcher (Interactive Segmented Tabs) */}
        <div
          className="inline-flex items-center gap-1 rounded-lg bg-stone p-1"
          role="tablist"
          aria-label="Select mall floor"
        >
          {(['G', 'L1'] as FloorId[]).map((floor) => {
            const isActive = activeFloor === floor;
            const hasRouteOnFloor = route?.segments.some((seg) => seg.floor === floor);
            return (
              <button
                key={floor}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onFloorChange(floor)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <span>{floorLabel(floor)}</span>
                {hasRouteOnFloor && route?.usesFloorChange && (
                  <span className="font-mono text-[10px] font-medium text-accent">
                    (route)
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            aria-label="Zoom out map"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-hairline text-ink hover:bg-stone disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-[46px] text-center font-mono text-xs text-muted tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 1.6}
            aria-label="Zoom in map"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-hairline text-ink hover:bg-stone disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset map zoom"
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-hairline px-2.5 text-xs font-medium text-ink hover:bg-stone transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable SVG Floorplan Viewport */}
      <div className="relative overflow-auto bg-[#F0F3F5]">
        <div
          className="origin-top-left transition-transform duration-200 ease-out"
          style={{
            width: `${zoom * 100}%`,
            minWidth: zoom === 1 ? '640px' : undefined,
          }}
        >
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="block h-auto w-full select-none"
            role="img"
            aria-label={`Illustrative Oman Mall ${floorLabel(activeFloor)} floorplan with clickable shops and highlighted route`}
          >
            <defs>
              <pattern
                id="subtle-grid"
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 28 0 L 0 0 0 28"
                  fill="none"
                  stroke="#E3E8EC"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>

            {/* Outer Drafting Grid */}
            <rect width={VIEW_W} height={VIEW_H} fill="#EEF1F4" />
            <rect width={VIEW_W} height={VIEW_H} fill="url(#subtle-grid)" />

            {/* Outer Mall Building Shell */}
            <rect
              x="40"
              y="40"
              width="920"
              height="500"
              rx="18"
              fill="#FAFBFB"
              stroke="#C9D2DA"
              strokeWidth="2.5"
            />

            {/* Main Walkthrough Corridors */}
            <g fill="#E7ECEF">
              {/* North Concourse */}
              <rect x="180" y="128" width="640" height="40" rx="8" />
              {/* Main East-West Promenade */}
              <rect x="64" y="256" width="872" height="68" rx="10" />
              {/* South Concourse */}
              <rect x="180" y="412" width="640" height="40" rx="8" />
              {/* West Vertical Corridor */}
              <rect x="180" y="128" width="40" height="324" rx="8" />
              {/* East Vertical Corridor */}
              <rect x="780" y="128" width="40" height="324" rx="8" />
              {/* Central Atrium Spine */}
              <rect x="476" y="128" width="48" height="324" rx="8" />
            </g>

            {/* Central Atrium Feature */}
            <circle
              cx="500"
              cy="290"
              r="32"
              fill={activeFloor === 'G' ? '#E2EFF0' : '#F4F6F8'}
              stroke="#9FB7BC"
              strokeWidth="1.5"
              strokeDasharray={activeFloor === 'L1' ? '4 3' : undefined}
            />
            <text
              x="500"
              y="286"
              textAnchor="middle"
              className="fill-[#4E646B] text-[9px] font-medium"
            >
              {activeFloor === 'G' ? 'ATRIUM' : 'MEZZANINE'}
            </text>
            <text
              x="500"
              y="298"
              textAnchor="middle"
              className="fill-[#5A6572] text-[8px]"
            >
              {activeFloor === 'G' ? 'Escalators' : 'Open Void'}
            </text>

            {/* Subtle Wing Labels */}
            <text x="500" y="51" textAnchor="middle" className="fill-[#74808D] text-[9.5px] font-medium tracking-wider">
              NORTH ATRIUM
            </text>
            <text x="500" y="534" textAnchor="middle" className="fill-[#74808D] text-[9.5px] font-medium tracking-wider">
              SOUTH TERRACE
            </text>
            <text
              x="49"
              y="290"
              textAnchor="middle"
              transform="rotate(-90 49 290)"
              className="fill-[#74808D] text-[8.5px] font-medium tracking-wider"
            >
              WEST
            </text>
            <text
              x="951"
              y="290"
              textAnchor="middle"
              transform="rotate(90 951 290)"
              className="fill-[#74808D] text-[8.5px] font-medium tracking-wider"
            >
              EAST
            </text>

            {/* Amenity Markers */}
            {floorAmenities.map((amenity) => (
              <g key={amenity.id} transform={`translate(${amenity.x}, ${amenity.y})`}>
                <rect
                  x="-36"
                  y="-14"
                  width="72"
                  height="28"
                  rx="6"
                  fill="#F0F2F4"
                  stroke="#D3DBE2"
                  strokeWidth="1"
                />
                <text
                  y="3.5"
                  textAnchor="middle"
                  className="fill-[#5A6572] text-[9px] font-medium"
                >
                  {amenity.label}
                </text>
              </g>
            ))}

            {/* Clickable Shop Units */}
            {floorShops.map((shop) => {
              const isSelected = selectedShopId === shop.id;
              const isDestination = route?.destination.id === shop.id;
              const isStartShop = route?.start.id === shop.id;
              const isAlongRoute = routeShopIds.has(shop.id);
              const isSearchHit = highlightedShopIds.has(shop.id);

              let fill = '#FFFFFF';
              let stroke = '#CBD4DC';
              let strokeWidth = 1.25;
              let titleColor = '#111820';
              let unitColor = '#5A6572';

              if (isDestination || isSelected) {
                fill = '#0F5C66';
                stroke = '#0A464E';
                strokeWidth = 2;
                titleColor = '#FFFFFF';
                unitColor = '#CFE5E8';
              } else if (isStartShop) {
                fill = '#F7EFE2';
                stroke = '#9A6B2F';
                strokeWidth = 2;
              } else if (isAlongRoute) {
                fill = '#E6F1F2';
                stroke = '#599199';
                strokeWidth = 1.5;
              } else if (isSearchHit) {
                fill = '#EDF4F5';
                stroke = '#0F5C66';
                strokeWidth = 1.5;
              }

              const cx = shop.rect.x + shop.rect.w / 2;
              const cy = shop.rect.y + shop.rect.h / 2;
              const displayLabel = shop.labelShort ?? shop.name;

              return (
                <g
                  key={shop.id}
                  onClick={() => onSelectShop(shop)}
                  onMouseEnter={() => setHoveredShop(shop)}
                  onMouseLeave={() => setHoveredShop(null)}
                  className="cursor-pointer transition-opacity focus:outline-none"
                  role="button"
                  tabIndex={0}
                  aria-label={`${shop.name}, unit ${shop.unit}, ${shop.category}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectShop(shop);
                    }
                  }}
                >
                  <rect
                    x={shop.rect.x}
                    y={shop.rect.y}
                    width={shop.rect.w}
                    height={shop.rect.h}
                    rx="7"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                  />
                  <text
                    x={cx}
                    y={cy - 4}
                    textAnchor="middle"
                    fill={titleColor}
                    className="text-[11px] font-semibold"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {displayLabel}
                  </text>
                  <text
                    x={cx}
                    y={cy + 12}
                    textAnchor="middle"
                    fill={unitColor}
                    className="text-[9.5px]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {shop.unit}
                  </text>
                </g>
              );
            })}

            {/* Highlighted Illustrative Route Lines */}
            {floorSegments.map((seg, idx) => {
              const d = pointsToSvgPath(seg.points);
              return (
                <g key={`${seg.floor}-${idx}`} pointerEvents="none">
                  {/* Soft halo behind path for instant legibility */}
                  <path
                    d={d}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.92"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke="#0F5C66"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.3"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke="#0F5C66"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="8 6"
                    className="animate-route-dash"
                  />
                </g>
              );
            })}

            {/* Entrance & Structural Landmark Markers */}
            {floorLandmarks.map((lm) => {
              const isStart = route?.start.id === lm.id;
              if (lm.kind === 'atrium' || lm.kind === 'escalator' || lm.kind === 'lift') {
                if (lm.id === 'central-atrium' || lm.id === 'l1-escalators') return null;
              }
              return (
                <g key={lm.id} transform={`translate(${lm.x}, ${lm.y})`} pointerEvents="none">
                  <rect
                    x="-34"
                    y="-12"
                    width="68"
                    height="24"
                    rx="12"
                    fill={isStart ? '#9A6B2F' : '#1E2933'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    y="3.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    className="text-[9.5px] font-semibold"
                  >
                    {lm.shortName}
                  </text>
                </g>
              );
            })}

            {/* Cross-Floor Transition Indicator */}
            {connectorCoords && route?.usesFloorChange && (
              <g
                transform={`translate(${connectorCoords.x}, ${connectorCoords.y - 34})`}
                pointerEvents="none"
              >
                <rect
                  x="-54"
                  y="-12"
                  width="108"
                  height="22"
                  rx="6"
                  fill="#0F5C66"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <text
                  y="3"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  className="text-[9px] font-semibold"
                >
                  {activeFloor === route.start.floor
                    ? `↑↓ To ${floorLabel(route.destination.floor)}`
                    : `From ${floorLabel(route.start.floor)}`}
                </text>
              </g>
            )}

            {/* Explicit START pin */}
            {startPointOnFloor && (
              <g
                transform={`translate(${startPointOnFloor.x}, ${startPointOnFloor.y})`}
                pointerEvents="none"
              >
                <circle r="10" fill="#9A6B2F" stroke="#FFFFFF" strokeWidth="2.5" />
                <circle r="3.5" fill="#FFFFFF" />
                <g transform="translate(0, -24)">
                  <rect
                    x="-22"
                    y="-9"
                    width="44"
                    height="17"
                    rx="4"
                    fill="#9A6B2F"
                  />
                  <text
                    y="2.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    className="text-[8.5px] font-semibold"
                  >
                    START
                  </text>
                </g>
              </g>
            )}

            {/* Explicit DESTINATION pin */}
            {endPointOnFloor && (
              <g
                transform={`translate(${endPointOnFloor.x}, ${endPointOnFloor.y})`}
                pointerEvents="none"
              >
                <circle r="11" fill="#0F5C66" stroke="#FFFFFF" strokeWidth="2.5" />
                <circle r="4" fill="#FFFFFF" />
                <g transform="translate(0, 24)">
                  <rect
                    x="-34"
                    y="-8"
                    width="68"
                    height="17"
                    rx="4"
                    fill="#0F5C66"
                  />
                  <text
                    y="3.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    className="text-[8.5px] font-semibold"
                  >
                    DESTINATION
                  </text>
                </g>
              </g>
            )}
          </svg>
        </div>

        {/* Hover preview card inside map corner */}
        {hoveredShop && (
          <div className="pointer-events-none absolute left-3 top-3 hidden max-w-xs rounded-lg border border-hairline bg-surface/95 px-3.5 py-2.5 shadow-md sm:block">
            <p className="text-sm font-semibold text-ink">{hoveredShop.name}</p>
            <p className="mt-0.5 text-xs text-muted">
              {hoveredShop.unit} · {hoveredShop.category} · {hoveredShop.wing}
            </p>
            <p className="mt-1 text-[11px] font-medium text-accent">
              Click to select on map
            </p>
          </div>
        )}
      </div>

      {/* Legend & Mandatory Illustrative Notice */}
      <div className="flex flex-col gap-3 border-t border-hairline bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-start" aria-hidden="true" />
            <span>Start point</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
            <span>Destination</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-accent" aria-hidden="true" />
            <span>Illustrative route</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm border border-[#599199] bg-accent-soft" aria-hidden="true" />
            <span>Along route</span>
          </span>
        </div>

        <p className="inline-flex items-center gap-1.5 text-[11px] text-muted">
          <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Illustrative sample map — not official or real-time</span>
        </p>
      </div>
    </div>
  );
}
