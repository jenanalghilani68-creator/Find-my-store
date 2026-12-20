import { MAP_EDGES, MAP_NODES, SHOPS, floorLabel } from '../data/mallData';
import type {
  ComputedRoute,
  FloorId,
  FloorRouteSegment,
  MapNode,
  RouteStep,
  Shop,
  WaypointLocation,
} from '../types/mall';

const nodeMap = new Map<string, MapNode>(MAP_NODES.map((n) => [n.id, n]));

interface AdjEntry {
  to: string;
  weight: number;
  isVertical?: boolean;
  connectorLabel?: string;
}

const adjacency = new Map<string, AdjEntry[]>();
for (const node of MAP_NODES) {
  adjacency.set(node.id, []);
}
for (const edge of MAP_EDGES) {
  adjacency.get(edge.from)?.push({
    to: edge.to,
    weight: edge.distanceMeters,
    isVertical: edge.isVertical,
    connectorLabel: edge.connectorLabel,
  });
  adjacency.get(edge.to)?.push({
    to: edge.from,
    weight: edge.distanceMeters,
    isVertical: edge.isVertical,
    connectorLabel: edge.connectorLabel,
  });
}

function findEdgeMeta(fromId: string, toId: string): AdjEntry | undefined {
  return adjacency.get(fromId)?.find((entry) => entry.to === toId);
}

function buildFloorSegments(nodeIds: string[]): FloorRouteSegment[] {
  const segments: FloorRouteSegment[] = [];
  for (const id of nodeIds) {
    const node = nodeMap.get(id);
    if (!node) continue;
    const last = segments[segments.length - 1];
    if (!last || last.floor !== node.floor) {
      segments.push({ floor: node.floor, points: [{ x: node.x, y: node.y }] });
    } else {
      last.points.push({ x: node.x, y: node.y });
    }
  }
  return segments;
}

function collectShopsAlongRoute(
  nodeIds: string[],
  startId: string,
  destinationId: string
): Shop[] {
  const orderMap = new Map<string, number>();
  nodeIds.forEach((id, idx) => {
    if (!orderMap.has(id)) {
      orderMap.set(id, idx);
    }
  });

  const matching = SHOPS.filter(
    (shop) =>
      shop.id !== startId &&
      shop.id !== destinationId &&
      orderMap.has(shop.nodeId)
  );

  // Order by traversal order along the route, then keep distinct readable order
  matching.sort((a, b) => {
    const idxA = orderMap.get(a.nodeId) ?? 999;
    const idxB = orderMap.get(b.nodeId) ?? 999;
    if (idxA !== idxB) return idxA - idxB;
    return a.name.localeCompare(b.name);
  });

  return matching;
}

function buildDirections(
  start: WaypointLocation,
  destination: WaypointLocation,
  nodeIds: string[],
  shopsAlongRoute: Shop[]
): { steps: RouteStep[]; usesFloorChange: boolean; connectorUsed?: string } {
  const steps: RouteStep[] = [];
  let usesFloorChange = false;
  let connectorUsed: string | undefined;

  if (nodeIds.length <= 1) {
    steps.push({
      id: 'step-same',
      floor: start.floor,
      instruction: `You are already beside ${destination.name}.`,
      detail: `${floorLabel(destination.floor)} · ${destination.wing}`,
    });
    return { steps, usesFloorChange: false };
  }

  steps.push({
    id: 'step-start',
    floor: start.floor,
    instruction: `Start at ${start.name}`,
    detail: `${floorLabel(start.floor)} · ${start.wing}`,
  });

  // Check if there is a vertical connector edge in the path
  let transitionIndex = -1;
  for (let i = 0; i < nodeIds.length - 1; i++) {
    const edge = findEdgeMeta(nodeIds[i], nodeIds[i + 1]);
    if (edge?.isVertical) {
      usesFloorChange = true;
      connectorUsed = edge.connectorLabel ?? 'Central Escalators';
      transitionIndex = i;
      break;
    }
  }

  if (usesFloorChange && transitionIndex >= 0) {
    const preShops = shopsAlongRoute
      .filter((s) => s.floor === start.floor)
      .slice(0, 3)
      .map((s) => s.name);

    steps.push({
      id: 'step-pre-connector',
      floor: start.floor,
      instruction: `Walk along the ${floorLabel(start.floor)} promenade toward ${connectorUsed}`,
      detail: preShops.length > 0 ? `Passing ${preShops.join(', ')}` : undefined,
    });

    const directionWord = destination.floor === 'L1' ? 'up' : 'down';
    steps.push({
      id: 'step-floor-change',
      floor: destination.floor,
      instruction: `Take the ${connectorUsed} ${directionWord} to ${floorLabel(destination.floor)}`,
      detail: `Floor transition · Illustrative connection`,
      isFloorChange: true,
    });

    const postShops = shopsAlongRoute
      .filter((s) => s.floor === destination.floor)
      .slice(0, 3)
      .map((s) => s.name);

    steps.push({
      id: 'step-post-connector',
      floor: destination.floor,
      instruction: `Continue toward ${destination.wing} to reach ${destination.name}`,
      detail: postShops.length > 0 ? `Passing ${postShops.join(', ')}` : undefined,
    });
  } else {
    const passNames = shopsAlongRoute.slice(0, 4).map((s) => s.name);
    steps.push({
      id: 'step-walk',
      floor: destination.floor,
      instruction: `Follow the highlighted ${floorLabel(destination.floor)} corridor toward ${destination.wing}`,
      detail: passNames.length > 0 ? `Passing ${passNames.join(', ')}` : 'Direct corridor path',
    });
  }

  steps.push({
    id: 'step-arrive',
    floor: destination.floor,
    instruction: `Arrive at ${destination.name}`,
    detail: destination.unit
      ? `${destination.unit} · ${floorLabel(destination.floor)} · ${destination.wing}`
      : `${floorLabel(destination.floor)} · ${destination.wing}`,
  });

  return { steps, usesFloorChange, connectorUsed };
}

export function computeRoute(
  start: WaypointLocation,
  destination: WaypointLocation
): ComputedRoute | null {
  if (!nodeMap.has(start.nodeId) || !nodeMap.has(destination.nodeId)) {
    return null;
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const unvisited = new Set<string>(MAP_NODES.map((n) => n.id));

  for (const node of MAP_NODES) {
    dist.set(node.id, Infinity);
    prev.set(node.id, null);
  }
  dist.set(start.nodeId, 0);

  while (unvisited.size > 0) {
    let currentId: string | null = null;
    let smallest = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < smallest) {
        smallest = d;
        currentId = id;
      }
    }

    if (currentId === null || smallest === Infinity) break;
    if (currentId === destination.nodeId) break;
    unvisited.delete(currentId);

    const neighbors = adjacency.get(currentId) ?? [];
    for (const neighbor of neighbors) {
      if (!unvisited.has(neighbor.to)) continue;
      const candidate = smallest + neighbor.weight;
      if (candidate < (dist.get(neighbor.to) ?? Infinity)) {
        dist.set(neighbor.to, candidate);
        prev.set(neighbor.to, currentId);
      }
    }
  }

  const totalMeters = dist.get(destination.nodeId) ?? Infinity;
  if (totalMeters === Infinity) return null;

  const nodeIds: string[] = [];
  let cursor: string | null = destination.nodeId;
  while (cursor) {
    nodeIds.unshift(cursor);
    cursor = prev.get(cursor) ?? null;
  }

  const segments = buildFloorSegments(nodeIds);
  const shopsAlongRoute = collectShopsAlongRoute(nodeIds, start.id, destination.id);
  const { steps, usesFloorChange, connectorUsed } = buildDirections(
    start,
    destination,
    nodeIds,
    shopsAlongRoute
  );

  // Average indoor walking speed ~75m/min
  const estimatedMinutes = Math.max(1, Math.round(totalMeters / 72));

  return {
    start,
    destination,
    nodeIds,
    segments,
    totalMeters: Math.round(totalMeters),
    estimatedMinutes,
    usesFloorChange,
    connectorUsed,
    shopsAlongRoute,
    steps,
  };
}

export function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function searchShops(
  query: string,
  options?: { category?: string; floor?: FloorId | 'ALL'; wing?: string }
): Shop[] {
  const normalized = normalizeText(query);
  const terms = normalized ? normalized.split(' ').filter(Boolean) : [];

  return SHOPS.filter((shop) => {
    if (options?.category && options.category !== 'All' && shop.category !== options.category) {
      return false;
    }
    if (options?.floor && options.floor !== 'ALL' && shop.floor !== options.floor) {
      return false;
    }
    if (options?.wing && options.wing !== 'All' && shop.wing !== options.wing) {
      return false;
    }
    if (terms.length === 0) return true;

    const haystack = normalizeText(
      [
        shop.name,
        shop.unit,
        shop.category,
        shop.wing,
        shop.description,
        shop.nearLandmark,
        floorLabel(shop.floor),
        ...shop.keywords,
      ].join(' ')
    );

    return terms.every((term) => haystack.includes(term));
  });
}

export function pointsToSvgPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  return points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
}
